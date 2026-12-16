import { MarketplaceCompatibility } from "@/components/marketplace-compatibility"
import Link from "next/link"
import { redirect } from "next/navigation"

import { ListingMenu } from "@/components/marketplace-listing-menu"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ToastOnMount } from "@/components/toast-on-mount"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  listNamespaceMarketplaceDrafts,
  type MarketplaceDraft,
} from "@/lib/marketplace/admin"
import { buddyParsed } from "@/lib/buddy"
import { agentListSchema, whoamiSchema } from "@/lib/schemas"
import { namespaceHeader } from "@/lib/namespace"
import { sourceChanges } from "@/lib/marketplace/comparison"
import {
  canPublishMarketplaceAgent,
  canManageMarketplaceNamespace,
} from "@/lib/marketplace/authorization"

export const metadata = { title: "Manage listings" }

function DraftCard({
  draft,
  staleCount = 0,
}: {
  draft: MarketplaceDraft & { liveVersion: string | null }
  staleCount?: number
}) {
  const editing = draft.status === "draft"
  const published = draft.status === "published"
  const compare = "/marketplace/manage/compare/" + draft.slug
  const edit =
    "/marketplace/manage/new?" +
    new URLSearchParams({
      sourceAgentId: draft.source_agent_id ?? "",
      updateSlug: draft.slug,
    })
  const primary = editing
    ? {
        href: "/marketplace/manage/preview/" + draft.slug,
        label: "Preview listing",
      }
    : published && staleCount
      ? {
          href: compare,
          label:
            staleCount === 1
              ? "Compare 1 change"
              : "Compare " + staleCount + " changes",
        }
      : { href: edit, label: published ? "Prepare update" : "Republish" }
  return (
    <Card className="@container min-w-0">
      <CardContent className="flex flex-col gap-4 @min-[44rem]:flex-row @min-[44rem]:items-center">
        <div className="grid min-w-0 flex-1 gap-2 wrap-anywhere">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-medium">
              {draft.liveVersion ? (
                <Link
                  href={"/marketplace/" + draft.slug}
                  className="underline-offset-4 hover:underline"
                >
                  {draft.name}
                </Link>
              ) : (
                draft.name
              )}
            </h2>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">
                {editing ? "Draft" : published ? "Published" : "Withdrawn"}
              </Badge>
              <code className="font-mono text-xs">v{draft.version}</code>
            </div>
            {editing && draft.liveVersion ? (
              <Badge variant="outline">Live v{draft.liveVersion}</Badge>
            ) : null}
          </div>
          <p className="line-clamp-2 max-w-prose text-sm text-muted-foreground">
            {draft.summary}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <MarketplaceCompatibility ids={draft.harness_ids} />
            {draft.tags.map((tag) => (
              <span key={tag} className="text-muted-foreground">
                #{tag}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button
            nativeButton={false}
            render={<Link href={primary.href} />}
            variant={staleCount || editing ? "default" : "outline"}
          >
            {primary.label}
          </Button>
          <ListingMenu
            name={draft.name}
            id={draft.id}
            revision={draft.revision}
            editing={editing}
            live={!!draft.liveVersion}
            links={[
              ...(editing || primary.href === compare
                ? [
                    {
                      href: edit,
                      label: editing ? "Edit draft" : "Prepare update",
                    },
                  ]
                : []),
              ...(draft.liveVersion
                ? [
                    {
                      href: "/marketplace/" + draft.slug,
                      label: "View listing",
                    },
                  ]
                : []),
              ...(draft.liveVersion && primary.href !== compare
                ? [{ href: compare, label: "Compare source" }]
                : []),
              ...(!draft.liveVersion && !editing
                ? [{ href: compare, label: "Version history" }]
                : []),
            ]}
          />
        </div>
      </CardContent>
    </Card>
  )
}

export default async function MarketplaceManagePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; created?: string; error?: string }>
}) {
  const identity = await buddyParsed("auth/whoami", whoamiSchema)
  const subject = identity.user.trim()
  if (!subject) redirect("/login?next=%2Fmarketplace%2Fmanage")
  const namespace = identity.activeNamespace || identity.namespace || ""
  if (!canManageMarketplaceNamespace(identity, namespace)) {
    return (
      <main className="mx-auto w-full max-w-7xl">
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Owner or admin access required</EmptyTitle>
            <EmptyDescription>
              Ask a namespace owner or admin to manage these listings.
            </EmptyDescription>
          </EmptyHeader>
          <Button
            nativeButton={false}
            render={<Link href="/marketplace" />}
            variant="outline"
          >
            Back to marketplace
          </Button>
        </Empty>
      </main>
    )
  }
  const drafts = await listNamespaceMarketplaceDrafts(namespace)
  const staleCounts = new Map<string, number>()
  if (drafts.some((d) => d.status === "published")) {
    const result = await buddyParsed("agents", agentListSchema, {
      namespace: namespaceHeader(namespace),
    }).catch(() => null)
    const agents = new Map(
      result?.agents
        ?.filter((agent) => canPublishMarketplaceAgent(identity, agent))
        .map((agent) => [agent.id, agent])
    )
    for (const draft of drafts) {
      const agent = agents.get(draft.source_agent_id ?? "")
      if (agent && draft.status === "published")
        staleCounts.set(
          draft.slug,
          sourceChanges(draft.source_snapshot, agent).length
        )
    }
  }
  const { status, created, error } = await searchParams
  const notice =
    created || status === "created"
      ? "Draft saved"
      : status === "published"
        ? "Listing published"
        : status === "withdrawn"
          ? "Listing withdrawn"
          : status === "discarded"
            ? "Draft discarded"
            : undefined

  return (
    <main className="mx-auto grid w-full max-w-7xl min-w-0 gap-6">
      {notice && !error ? <ToastOnMount title={notice} type="success" /> : null}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="grid min-w-0 gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-balance">
            Manage listings
          </h1>
          <p className="text-sm wrap-anywhere text-muted-foreground">
            Namespace {identity.activeNamespaceDisplayName || namespace}
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href="/marketplace/manage/new" />}
        >
          Publish an agent
        </Button>
      </header>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>
            {error === "withdraw"
              ? "Couldn’t withdraw the listing"
              : error === "publish"
                ? "Couldn’t publish the draft"
                : "Couldn’t update the listing"}
          </AlertTitle>
          <AlertDescription>
            Check the current version and status below before trying again.
          </AlertDescription>
        </Alert>
      ) : null}
      {drafts.length ? (
        <section className="grid min-w-0 gap-3" aria-label="Namespace listings">
          {drafts.map((draft) => (
            <DraftCard
              key={draft.id}
              draft={draft}
              staleCount={staleCounts.get(draft.slug)}
            />
          ))}
        </section>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No listings yet</EmptyTitle>
            <EmptyDescription>
              Choose an agent to save your first draft.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </main>
  )
}
