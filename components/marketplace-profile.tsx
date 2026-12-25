import type { ReactNode } from "react"
import Link from "next/link"
import { MarkdownContent } from "@/components/markdown-content"
import { MarketplaceCompatibility } from "@/components/marketplace-compatibility"
import { MarketplaceListingAvatar } from "@/components/marketplace-listing-avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { MarketplaceAgentListing } from "@/lib/marketplace/catalog"
import { normalizeText } from "@/lib/marketplace/content"

type Profile = Pick<
  MarketplaceAgentListing,
  | "name"
  | "summary"
  | "description"
  | "tags"
  | "version"
  | "publisherName"
  | "systemPrompt"
  | "harnessIds"
  | "releaseNotes"
> & { publishedAt?: string; avatarUrl?: string | null }

export function MarketplaceProfile({
  listing,
  actions,
  ownerAction,
}: {
  listing: Profile
  actions: ReactNode
  ownerAction?: ReactNode
}) {
  const showDescription =
    listing.description.trim() &&
    normalizeText(listing.description) !== normalizeText(listing.summary)
  const published = listing.publishedAt
    ? new Date(listing.publishedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Draft"

  return (
    <main className="@container mx-auto grid w-full max-w-6xl min-w-0 gap-6 wrap-anywhere">
      {ownerAction}
      <header className="grid min-w-0 gap-4 border-b pb-6">
        <div className="grid min-w-0 items-start gap-4 @min-[48rem]:grid-cols-[minmax(0,1fr)_auto] @min-[48rem]:items-start">
          <div className="flex min-w-0 items-start gap-4">
            <MarketplaceListingAvatar
              name={listing.name}
              src={listing.avatarUrl}
              className="size-12 shrink-0"
            />
            <div className="grid min-w-0 gap-2">
              <h1 className="min-w-0 text-3xl font-medium tracking-tight text-balance">
                {listing.name}
              </h1>
              <p className="max-w-3xl text-sm text-pretty text-muted-foreground">
                {listing.summary}
              </p>
              {listing.tags.length ? (
                <div className="flex flex-wrap gap-2">
                  {listing.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      render={
                        <Link
                          href={"/marketplace?tag=" + encodeURIComponent(tag)}
                        />
                      }
                    >
                      #{tag}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </div>
      </header>
      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10">
        <article className="order-last grid min-w-0 gap-8 lg:order-first">
          {showDescription ? (
            <section className="grid min-w-0 gap-3">
              <h2 className="text-base font-medium">About this profile</h2>
              <MarkdownContent
                allowImages={false}
                className="mx-0 max-w-none text-muted-foreground"
                content={listing.description}
              />
            </section>
          ) : null}
          <section className="grid min-w-0 gap-3">
            <h2 className="text-base font-medium">System instructions</h2>
            <div className="max-w-full min-w-0 overflow-x-auto border bg-muted/20 p-4">
              <MarkdownContent
                allowImages={false}
                className="mx-0 max-w-none font-mono text-xs leading-relaxed [&_h1]:text-sm [&_h2]:text-sm [&_h3]:text-xs [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:whitespace-pre-wrap"
                content={listing.systemPrompt}
              />
            </div>
          </section>
          {listing.releaseNotes ? (
            <section className="grid min-w-0 gap-3">
              <h2 className="text-base font-medium">Release notes</h2>
              <Card size="sm">
                <CardHeader className="flex-row items-baseline justify-between gap-3">
                  <CardTitle className="font-mono text-xs">
                    v{listing.version}
                  </CardTitle>
                  <span className="text-xs text-muted-foreground">
                    {published}
                  </span>
                </CardHeader>
                <CardContent>
                  <MarkdownContent
                    allowImages={false}
                    className="mx-0 max-w-none text-muted-foreground"
                    content={listing.releaseNotes}
                  />
                </CardContent>
              </Card>
            </section>
          ) : null}
        </article>
        <aside className="order-first grid min-w-0 gap-4 lg:sticky lg:top-6 lg:order-last">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Profile details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="grid gap-2">
                <h2 className="text-xs font-medium text-muted-foreground">
                  Compatibility
                </h2>
                <MarketplaceCompatibility ids={listing.harnessIds} />
              </div>
              <dl className="grid gap-2 text-xs">
                {[
                  ["Publisher", listing.publisherName],
                  ["Version", listing.version],
                  ["Published", published],
                ].map(([key, value]) => (
                  <div className="flex justify-between gap-3" key={key}>
                    <dt className="text-muted-foreground">{key}</dt>
                    <dd className="min-w-0 text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  )
}
