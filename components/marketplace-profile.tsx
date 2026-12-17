import type { ReactNode } from "react"
import Link from "next/link"
import { MarkdownContent } from "@/components/markdown-content"
import { MarketplaceCompatibility } from "@/components/marketplace-compatibility"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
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
  return (
    <main className="@container mx-auto grid w-full max-w-6xl min-w-0 gap-8 wrap-anywhere">
      <header className="grid min-w-0 gap-5">
        <div className="grid min-w-0 items-start gap-5 @min-[48rem]:grid-cols-[minmax(0,1fr)_auto] @min-[48rem]:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar size="lg" className="size-14 shrink-0 @min-[48rem]:size-16">
              <AvatarImage src={listing.avatarUrl ?? undefined} alt="" />
              <AvatarFallback>
                {listing.name.trim().slice(0, 1).toUpperCase() || "?"}
              </AvatarFallback>
            </Avatar>
            <div className="grid min-w-0 gap-3">
              <h1 className="min-w-0 text-3xl font-medium tracking-tight text-balance @min-[48rem]:text-4xl">
                {listing.name}
              </h1>
              <MarkdownContent
                allowImages={false}
                content={listing.summary}
                className="mx-0 max-w-3xl text-muted-foreground"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          {listing.tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              render={
                <Link href={"/marketplace?tag=" + encodeURIComponent(tag)} />
              }
            >
              #{tag}
            </Badge>
          ))}
        </div>
      </header>
      <Separator />
      <div className="grid min-w-0 items-start gap-10 @min-[64rem]:grid-cols-[minmax(0,1fr)_17rem] @min-[64rem]:gap-14">
        <aside className="order-first grid min-w-0 gap-6 @min-[64rem]:sticky @min-[64rem]:top-6 @min-[64rem]:order-last">
          <section className="grid min-w-0 gap-3">
            <h2 className="text-sm font-medium">Compatibility</h2>
            <MarketplaceCompatibility ids={listing.harnessIds} />
          </section>
          <dl className="grid gap-2 text-xs">
            {[
              ["Publisher", listing.publisherName],
              ["Version", listing.version],
              [
                "Published",
                listing.publishedAt
                  ? new Date(listing.publishedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Draft",
              ],
            ].map(([key, value]) => (
              <div className="flex justify-between gap-3" key={key}>
                <dt className="text-muted-foreground">{key}</dt>
                <dd className="min-w-0 text-right">{value}</dd>
              </div>
            ))}
          </dl>
          {ownerAction}
        </aside>
        <article className="order-last grid min-w-0 gap-10 @min-[64rem]:order-first">
          {showDescription ? (
            <MarkdownContent
              allowImages={false}
              className="mx-0 max-w-none"
              content={listing.description}
            />
          ) : null}
          <section className="grid min-w-0 gap-3">
            <h2 className="text-lg font-medium">System instructions</h2>
            <MarkdownContent
              allowImages={false}
              className="mx-0 max-w-none [&_h1]:text-lg [&_h2]:text-base [&_h3]:text-sm"
              content={listing.systemPrompt}
            />
          </section>
          {listing.releaseNotes ? (
            <section className="grid min-w-0 gap-3 border-t pt-5">
              <h2 className="text-base font-medium">Release notes</h2>
              <MarkdownContent
                allowImages={false}
                className="mx-0 max-w-none"
                content={listing.releaseNotes}
              />
            </section>
          ) : null}
        </article>
      </div>
    </main>
  )
}
