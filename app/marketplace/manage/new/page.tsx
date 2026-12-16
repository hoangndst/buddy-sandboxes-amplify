import { refreshedText } from "@/lib/marketplace/content"
import { marketplaceHarnesses } from "@/lib/marketplace/compatibility"
import { MarketplaceCompatibility } from "@/components/marketplace-compatibility"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { ToastOnMount } from "@/components/toast-on-mount"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { MarketplaceDraftEditor } from "@/components/marketplace-draft-editor"
import {
  canManageMarketplaceNamespace,
  canPublishMarketplaceAgent,
} from "@/lib/marketplace/authorization"

import { buddyParsed } from "@/lib/buddy"
import { agentListSchema, agentSchema, whoamiSchema } from "@/lib/schemas"
import { getMarketplaceDraft } from "@/lib/marketplace/admin"
import { z } from "zod"

export const metadata = { title: "Publish an agent" }

function nextPatchVersion(version: string) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version)
  if (!match) return `${version}.1`
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}`
}

export default async function MarketplaceNewListingPage({
  searchParams,
}: {
  searchParams: Promise<{
    sourceAgentId?: string
    updateSlug?: string
    error?: string
  }>
}) {
  const identity = await buddyParsed("auth/whoami", whoamiSchema)
  const namespace = identity.activeNamespace || identity.namespace
  const canPublish = canManageMarketplaceNamespace(identity, namespace)
  if (!namespace) redirect("/marketplace/manage")
  const { sourceAgentId, updateSlug, error } = await searchParams

  let agents: z.infer<typeof agentSchema>[] = []
  if (canPublish && !sourceAgentId) {
    const result = await buddyParsed("agents", agentListSchema)
    agents = (result.agents ?? []).filter((agent) =>
      canPublishMarketplaceAgent(identity, agent)
    )
  }
  if (!canPublish) {
    return (
      <main className="mx-auto w-full max-w-7xl">
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Owner or admin access required</EmptyTitle>
            <EmptyDescription>
              Ask a namespace owner or admin to publish an agent.
            </EmptyDescription>
          </EmptyHeader>
          <Button
            nativeButton={false}
            render={<Link href="/marketplace/manage" />}
            variant="outline"
          >
            Back to listings
          </Button>
        </Empty>
      </main>
    )
  }

  if (!sourceAgentId) {
    return (
      <main className="mx-auto grid w-full max-w-7xl gap-6">
        {error ? (
          <ToastOnMount
            title={
              error === "summary"
                ? "Summary is too long"
                : "Draft could not be saved"
            }
            description={
              error === "summary"
                ? "Keep the summary to 240 characters or fewer."
                : "Check the profile details and try again."
            }
          />
        ) : null}
        <header className="grid gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-balance">
            Publish an agent
          </h1>
          <p className="max-w-prose text-sm text-pretty text-muted-foreground">
            Choose an agent in{" "}
            {identity.activeNamespaceDisplayName || namespace}, then review its
            public profile before publishing.
          </p>
        </header>
        {agents.length ? (
          <section
            className="grid gap-4 md:grid-cols-2"
            aria-label="Agents you can publish"
          >
            {agents.map((agent) => (
              <Card key={agent.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <MarketplaceCompatibility ids={[agent.harnessId]} />
                    <span className="text-sm text-muted-foreground">
                      {agent.enabled ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                  <CardTitle className="wrap-anywhere">{agent.name}</CardTitle>
                  <CardDescription className="line-clamp-3">
                    {agent.description || "No description"}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="mt-auto">
                  <Button
                    nativeButton={false}
                    render={
                      <Link
                        href={`/marketplace/manage/new?sourceAgentId=${encodeURIComponent(agent.id)}`}
                      />
                    }
                  >
                    Review for publishing
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </section>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No agents available</EmptyTitle>
              <EmptyDescription>
                Create or select an agent in this namespace before publishing.
              </EmptyDescription>
            </EmptyHeader>
            <Button
              nativeButton={false}
              render={<Link href="/agents" />}
              variant="outline"
            >
              View agents
            </Button>
          </Empty>
        )}
      </main>
    )
  }

  const agent = await buddyParsed(
    `agents/${encodeURIComponent(sourceAgentId)}`,
    agentSchema
  )
  if (
    agent.id !== sourceAgentId ||
    !canPublishMarketplaceAgent(identity, agent)
  )
    notFound()
  const draft = await getMarketplaceDraft(
    agent.id,
    namespace,
    "source_agent_id"
  )
  if (updateSlug && draft?.slug !== updateSlug) notFound()
  const editing = draft?.status === "draft"
  const version = draft
    ? editing
      ? draft.version
      : nextPatchVersion(draft.version)
    : "1.0.0"
  const initial = draft
    ? {
        name: editing
          ? draft.name
          : refreshedText(draft.name, draft.source_snapshot.name, agent.name),
        summary: draft.summary,
        description: editing
          ? draft.description
          : refreshedText(
              draft.description,
              draft.source_snapshot.description,
              agent.description ?? ""
            ),
        systemPrompt: editing
          ? draft.system_prompt
          : refreshedText(
              draft.system_prompt,
              draft.source_snapshot.systemPrompt,
              agent.systemPrompt ?? ""
            ),
        releaseNotes: editing ? draft.release_notes : "",
        tags: draft.tags,
        harnessIds: draft.harness_ids,
      }
    : undefined

  return (
    <main className="mx-auto w-full max-w-7xl">
      <div className="mx-auto grid w-full max-w-4xl gap-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="grid gap-2">
            <h1 className="text-3xl font-medium tracking-tight text-balance">
              Review public profile
            </h1>
            <p className="max-w-prose text-sm text-pretty text-muted-foreground">
              Review what people will see. Saving a draft leaves {agent.name}{" "}
              unchanged.
            </p>
          </div>
          <Button
            nativeButton={false}
            render={<Link href="/marketplace/manage/new" />}
            variant="outline"
          >
            Choose another agent
          </Button>
        </header>
        <MarketplaceDraftEditor
          harnesses={await marketplaceHarnesses(agent.harnessId)}
          agent={{
            harnessId: agent.harnessId,
            id: agent.id,
            name: agent.name,
            description: agent.description ?? "",
            systemPrompt: agent.systemPrompt ?? "",
          }}
          key={agent.id}
          updateSlug={draft?.slug}
          initial={initial}
          revision={draft?.revision}
          version={version}
        />
      </div>
    </main>
  )
}
