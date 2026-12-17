import { MarketplaceProfile } from "@/components/marketplace-profile"
import { Alert, AlertDescription } from "@/components/ui/alert"
import Link from "next/link"
import { notFound } from "next/navigation"
import { publishMarketplaceDraftAction } from "@/app/actions/marketplace"

import { SubmitButton } from "@/components/submit-button"

import { Button } from "@/components/ui/button"
import { buddyParsed } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import { canManageMarketplaceNamespace } from "@/lib/marketplace/authorization"
import { getMarketplaceDraft } from "@/lib/marketplace/admin"
import { getProfileImageUrl } from "@/lib/profile-images"

export default async function Preview({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const actor = await buddyParsed("auth/whoami", whoamiSchema)
  const namespace = actor.activeNamespace || actor.namespace
  if (
    !namespace ||
    !actor.user.trim() ||
    !canManageMarketplaceNamespace(actor, namespace)
  )
    notFound()
  const draft = await getMarketplaceDraft(
    (await params).slug,
    namespace,
    "slug"
  )
  if (!draft?.source_agent_id || draft.status !== "draft") notFound()
  return (
    <MarketplaceProfile
      listing={{
        name: draft.name,
        summary: draft.summary,
        description: draft.description,
        tags: draft.tags,
        version: draft.version,
        publisherName: draft.publisher_name,
        harnessIds: draft.harness_ids,
        systemPrompt: draft.system_prompt,
        releaseNotes: draft.release_notes,
        avatarUrl: await getProfileImageUrl(
          "agent",
          namespace,
          draft.source_agent_id
        ).catch(() => null),
      }}
      ownerAction={
        <Alert>
          <AlertDescription>
            Publishing makes this profile and its instructions public.
          </AlertDescription>
        </Alert>
      }
      actions={
        <>
          {" "}
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <Link
                href={
                  "/marketplace/manage/new?" +
                  new URLSearchParams({
                    updateSlug: draft.slug,
                    sourceAgentId: draft.source_agent_id,
                  })
                }
              />
            }
          >
            Edit draft
          </Button>
          <form action={publishMarketplaceDraftAction}>
            <input type="hidden" name="id" value={draft.id} />
            <input type="hidden" name="revision" value={draft.revision} />
            <SubmitButton pendingLabel="Publishing…">
              Publish listing
            </SubmitButton>
          </form>
        </>
      }
    />
  )
}
