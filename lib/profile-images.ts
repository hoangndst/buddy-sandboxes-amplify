import "server-only"

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import sharp from "sharp"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { unstable_cache } from "next/cache"
import { z } from "zod"

import { buddyParsed } from "@/lib/buddy"
import { adminClient } from "@/lib/amplify/admin"
import { canEditAgent } from "@/lib/agent-access"
import { namespaceHeader } from "@/lib/namespace"
import { resourceId } from "@/lib/names"
import {
  maxProfileImageBytes,
  type ProfileImageTarget,
} from "@/lib/profile-image-shared"
import { agentSchema, whoamiSchema } from "@/lib/schemas"

const uploadLifetimeSeconds = 300
const downloadLifetimeSeconds = 900

export type ProfileImageScope = {
  ownerSubject: string
  profileType: "user" | "agent"
  namespace: string
  resourceId: string
}

async function normalizeWebp(input: Buffer) {
  for (const dimension of [512, 448, 384, 320]) {
    for (const quality of [88, 84, 80, 76]) {
      const output = await sharp(input, {
        failOn: "error",
        limitInputPixels: 40_000_000,
      })
        .rotate()
        .resize(dimension, dimension, {
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true })
      if (
        output.info.format === "webp" &&
        output.data.byteLength <= maxProfileImageBytes
      ) {
        return output.data
      }
    }
  }
  throw new Error("The optimized image exceeds the 300 KB limit")
}

function storage() {
  const bucket = process.env.BUCKET_NAME
  const region = process.env.BUCKET_REGION
  if (!bucket || !region)
    throw new Error("Profile image storage is unavailable")
  return {
    bucket,
    client: new S3Client({ region }),
  }
}

export async function authorizeProfileImageTarget(
  target: ProfileImageTarget
): Promise<ProfileImageScope> {
  const identity = await buddyParsed("auth/whoami", whoamiSchema)
  if (target.type === "user") {
    return {
      ownerSubject: identity.user,
      profileType: "user",
      namespace: "",
      resourceId: identity.user,
    }
  }

  const agentId = resourceId.parse(target.agentId)
  const namespace = identity.activeNamespace || identity.namespace
  const agent = await buddyParsed(
    `agents/${encodeURIComponent(agentId)}`,
    agentSchema,
    namespace ? { namespace: namespaceHeader(namespace) } : undefined
  )
  if (
    !canEditAgent({
      platformRole: identity.role,
      namespaceRole: identity.activeNamespaceRole,
      activeNamespace: namespace,
      ownerKind: agent.ownerKind,
      ownerNamespace: agent.ownerNamespace,
    })
  ) {
    throw new Error("You cannot edit this agent")
  }
  const ownerNamespace = agent.ownerNamespace || "platform"
  return {
    ownerSubject: identity.user,
    profileType: "agent",
    namespace: ownerNamespace,
    resourceId: agent.id,
  }
}

export async function createProfileImageUpload(
  target: ProfileImageTarget,
  byteSize: number
) {
  const size = z
    .number()
    .int()
    .positive()
    .max(maxProfileImageBytes)
    .parse(byteSize)
  const scope = await authorizeProfileImageTarget(target)
  const { bucket, client } = storage()
  const key = `profile-images/pending/${crypto.randomUUID()}.webp`
  const expiresAt = new Date(Date.now() + uploadLifetimeSeconds * 1000)

  const { error } = await adminClient().from("profile_image_uploads").insert({
    owner_subject: scope.ownerSubject,
    profile_type: scope.profileType,
    namespace: scope.namespace,
    resource_id: scope.resourceId,
    object_key: key,
    byte_size: size,
    expires_at: expiresAt.toISOString(),
  })
  if (error) throw new Error("Could not prepare the image upload")

  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: "image/webp",
      ContentLength: size,
      CacheControl: "private, max-age=300",
    }),
    { expiresIn: uploadLifetimeSeconds }
  )
  return { key, uploadUrl }
}

export async function finishProfileImageUpload(
  target: ProfileImageTarget,
  uploadKey: string
) {
  const scope = await authorizeProfileImageTarget(target)
  const key = z
    .string()
    .regex(/^profile-images\/pending\/[0-9a-f-]{36}\.webp$/)
    .parse(uploadKey)
  const client = adminClient()
  const { data: pending, error: pendingError } = await client
    .from("profile_image_uploads")
    .select("object_key,byte_size,expires_at")
    .eq("owner_subject", scope.ownerSubject)
    .eq("profile_type", scope.profileType)
    .eq("namespace", scope.namespace)
    .eq("resource_id", scope.resourceId)
    .eq("object_key", key)
    .maybeSingle()
  if (
    pendingError ||
    !pending ||
    new Date(pending.expires_at).getTime() <= Date.now()
  ) {
    throw new Error("This image upload expired. Please try again.")
  }

  const { bucket, client: s3 } = storage()
  const head = await s3.send(
    new HeadObjectCommand({ Bucket: bucket, Key: key })
  )
  if (
    head.ContentType !== "image/webp" ||
    head.ContentLength !== pending.byte_size ||
    pending.byte_size > maxProfileImageBytes
  ) {
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
    await client.from("profile_image_uploads").delete().eq("object_key", key)
    throw new Error(
      "The uploaded image did not match the expected format or size"
    )
  }

  const source = await s3.send(
    new GetObjectCommand({ Bucket: bucket, Key: key })
  )
  if (!source.Body) throw new Error("The uploaded image could not be read")
  let optimized: Buffer
  try {
    optimized = await normalizeWebp(
      Buffer.from(await source.Body.transformToByteArray())
    )
  } catch {
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
    await client.from("profile_image_uploads").delete().eq("object_key", key)
    throw new Error("The image could not be processed. Choose another image.")
  }

  const nextKey = `profile-images/${scope.profileType}/${crypto.randomUUID()}.webp`
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: nextKey,
      Body: optimized,
      ContentType: "image/webp",
      ContentLength: optimized.byteLength,
      CacheControl: "private, max-age=300",
    })
  )

  const { data, error } = await Promise.resolve(
    client.rpc("profile_image_set", {
      p_owner_subject: scope.ownerSubject,
      p_profile_type: scope.profileType,
      p_namespace: scope.namespace,
      p_resource_id: scope.resourceId,
      p_object_key: nextKey,
      p_byte_size: optimized.byteLength,
    })
  ).catch(async () => {
    await s3
      .send(new DeleteObjectCommand({ Bucket: bucket, Key: nextKey }))
      .catch(() => undefined)
    throw new Error("Could not save the profile image")
  })
  if (error) {
    await s3
      .send(new DeleteObjectCommand({ Bucket: bucket, Key: nextKey }))
      .catch(() => undefined)
    throw new Error("Could not save the profile image")
  }

  const previousKey = data?.[0]?.previous_key
  await Promise.all([
    s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })),
    client.from("profile_image_uploads").delete().eq("object_key", key),
  ])
  if (previousKey && previousKey !== nextKey) {
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: previousKey }))
  }
  return await signProfileImageKey(nextKey)
}

export async function removeProfileImage(target: ProfileImageTarget) {
  const scope = await authorizeProfileImageTarget(target)
  const client = adminClient()
  let storedOwner = scope.ownerSubject
  if (scope.profileType === "agent") {
    const { data: current, error: lookupError } = await client
      .from("profile_images")
      .select("owner_subject")
      .eq("profile_type", scope.profileType)
      .eq("namespace", scope.namespace)
      .eq("resource_id", scope.resourceId)
      .maybeSingle()
    if (lookupError) throw new Error("Could not remove the profile image")
    if (!current) return
    storedOwner = current.owner_subject
  }
  const { data, error } = await client.rpc("profile_image_delete", {
    p_owner_subject: storedOwner,
    p_profile_type: scope.profileType,
    p_namespace: scope.namespace,
    p_resource_id: scope.resourceId,
  })
  if (error) throw new Error("Could not remove the profile image")
  const previousKey = data?.[0]?.previous_key
  if (previousKey) {
    const { bucket, client } = storage()
    await client.send(
      new DeleteObjectCommand({ Bucket: bucket, Key: previousKey })
    )
  }
}

export async function signProfileImageKey(key: string | null | undefined) {
  if (!key) return null
  const safeKey = z.string().startsWith("profile-images/").parse(key)
  const { bucket, client } = storage()
  return unstable_cache(
    () =>
      getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket: bucket,
          Key: safeKey,
          ResponseContentType: "image/webp",
          ResponseCacheControl: "private, max-age=300",
        }),
        { expiresIn: downloadLifetimeSeconds }
      ),
    ["profile-image-url", bucket, safeKey],
    { revalidate: 600 }
  )()
}

export async function getProfileImageUrl(
  profileType: "user" | "agent",
  namespace: string,
  resourceIdValue: string
) {
  const { data, error } = await adminClient()
    .from("profile_images")
    .select("object_key")
    .eq("profile_type", profileType)
    .eq("namespace", namespace)
    .eq("resource_id", resourceIdValue)
    .maybeSingle()
  if (error) throw new Error("Could not load the profile image")
  return signProfileImageKey(data?.object_key)
}

export async function getAgentProfileImageUrls(
  agents: { id: string; ownerNamespace?: string | null }[]
) {
  const ids = [...new Set(agents.map((agent) => agent.id))]
  if (!ids.length) return new Map<string, string>()
  const { data, error } = await adminClient()
    .from("profile_images")
    .select("namespace,resource_id,object_key")
    .eq("profile_type", "agent")
    .in("resource_id", ids)
  if (error) throw new Error("Could not load agent profile images")
  const images = new Map(
    (data ?? []).map((image) => [
      `${image.namespace}\u0000${image.resource_id}`,
      image.object_key,
    ])
  )
  const signed = await Promise.all(
    agents.map(async (agent) => {
      const key = images.get(
        `${agent.ownerNamespace || "platform"}\u0000${agent.id}`
      )
      return [agent.id, (await signProfileImageKey(key)) ?? ""] as const
    })
  )
  return new Map(signed.filter(([, url]) => url))
}
