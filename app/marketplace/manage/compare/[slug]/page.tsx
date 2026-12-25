import { MarketplaceDiff } from "@/components/marketplace-diff"
import { sourceChanges } from "@/lib/marketplace/comparison"
import {
  canManageMarketplaceNamespace,
  canPublishMarketplaceAgent,
} from "@/lib/marketplace/authorization"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { buddyParsed } from "@/lib/buddy"
import { namespaceHeader } from "@/lib/namespace"
import { agentSchema, whoamiSchema } from "@/lib/schemas"
import {
  getLatestMarketplaceVersionSnapshot,
  listMarketplaceVersions,
} from "@/lib/marketplace/admin"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

export const metadata = { title: "Compare marketplace source" }

type Change = { label: string; before: string; after: string }

export default async function CompareMarketplaceSourcePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const identity = await buddyParsed("auth/whoami", whoamiSchema)
  const subject = identity.user?.trim()
  if (!subject)
    redirect(
      `/login?next=${encodeURIComponent(`/marketplace/manage/compare/${slug}`)}`
    )
  const namespace = identity.activeNamespace || identity.namespace
  if (!namespace || !canManageMarketplaceNamespace(identity, namespace))
    notFound()
  const snapshot = await getLatestMarketplaceVersionSnapshot(slug, namespace)
  if (!snapshot?.sourceAgentId || snapshot.sourceNamespace !== namespace)
    notFound()
  let source
  try {
    source = await buddyParsed(
      `agents/${encodeURIComponent(snapshot.sourceAgentId)}`,
      agentSchema,
      {
        namespace: namespaceHeader(snapshot.sourceNamespace),
      }
    )
  } catch {
    source = null
  }
  if (source && !canPublishMarketplaceAgent(identity, source)) notFound()
  const versions = await listMarketplaceVersions(slug, namespace)
  const changes: Change[] = source
    ? sourceChanges(snapshot.sourceSnapshot, source)
    : []
  return (
    <main className="mx-auto grid w-full max-w-5xl min-w-0 content-start gap-6 wrap-anywhere">
      <BreadcrumbOverride>
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap whitespace-nowrap">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/marketplace" />}>
                Marketplace
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/marketplace/manage" />}>
                Manage listings
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Compare source</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="grid gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 text-3xl font-medium tracking-tight text-balance">
              {snapshot.name}
            </h1>
            {source && changes.length ? (
              <Badge variant="secondary">
                {changes.length} {changes.length === 1 ? "change" : "changes"}
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-pretty text-muted-foreground">
            Changes since v{snapshot.version} was published on{" "}
            {new Date(snapshot.publishedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {source ? (
            <Button
              nativeButton={false}
              render={
                <Link
                  href={`/marketplace/manage/new?sourceAgentId=${encodeURIComponent(snapshot.sourceAgentId)}&updateSlug=${encodeURIComponent(slug)}`}
                />
              }
              className="w-full sm:w-auto"
            >
              Prepare update
            </Button>
          ) : null}
        </div>
      </header>
      <section className="grid min-w-0 gap-4">
        {!source ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Source agent unavailable</EmptyTitle>
              <EmptyDescription>
                The source agent could not be loaded from its original
                namespace.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : changes.length ? (
          changes.map((change) => (
            <MarketplaceDiff key={change.label} {...change} />
          ))
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No source changes</EmptyTitle>
              <EmptyDescription>
                The current Buddy agent matches the published fields.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
      {versions.length ? (
        <section aria-labelledby="version-history" className="grid gap-3">
          <Card>
            <CardHeader>
              <CardTitle id="version-history">Version history</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="grid gap-4">
                {versions.map((version) => (
                  <li
                    key={version.version}
                    className="grid items-baseline gap-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <div className="grid min-w-0 gap-1">
                      <code className="font-mono text-xs">
                        v{version.version}
                      </code>
                      {version.release_notes ? (
                        <p className="whitespace-pre-wrap text-muted-foreground">
                          {version.release_notes}
                        </p>
                      ) : null}
                    </div>
                    <time
                      className="text-muted-foreground"
                      dateTime={version.published_at}
                    >
                      {new Date(version.published_at).toLocaleDateString(
                        "en-US",
                        {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        }
                      )}
                    </time>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </section>
      ) : null}
    </main>
  )
}
