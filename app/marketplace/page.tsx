import {
  MagnifyingGlassIcon,
  StorefrontIcon,
} from "@phosphor-icons/react/dist/ssr"
import { MarketplaceCompatibility } from "@/components/marketplace-compatibility"
import { MarketplaceListingAvatar } from "@/components/marketplace-listing-avatar"
import { canManageMarketplaceNamespace } from "@/lib/marketplace/authorization"
import Link from "next/link"

import { ToastOnMount } from "@/components/toast-on-mount"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Badge } from "@/components/ui/badge"
import { buddyParsed } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import {
  Card,
  CardContent,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  listMarketplaceAgents,
  listMarketplaceTags,
  type MarketplaceAgentListing,
} from "@/lib/marketplace/catalog"

export const metadata = { title: "Agent marketplace" }

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string; page?: string }>
}) {
  const params = await searchParams
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 100) : ""
  const selectedTag =
    typeof params.tag === "string"
      ? params.tag.trim().replace(/^#/, "").slice(0, 32).toLowerCase()
      : ""
  const page = Math.max(
    1,
    Math.min(10000, Number.parseInt(params.page ?? "1", 10) || 1)
  )
  let marketplaceAction = {
    label: "Sign in to publish",
    href: "/login?next=%2Fmarketplace%2Fmanage",
  }
  try {
    const identity = await buddyParsed("auth/whoami", whoamiSchema)
    if (
      canManageMarketplaceNamespace(
        identity,
        identity.activeNamespace || identity.namespace
      )
    ) {
      marketplaceAction = {
        label: "Manage listings",
        href: "/marketplace/manage",
      }
    } else {
      marketplaceAction = { label: "Your agents", href: "/agents" }
    }
  } catch {
    // Public browsing stays available while signed out.
  }
  let listings: MarketplaceAgentListing[]
  let tags: string[] = []
  let hasNext = false
  let unavailable = false
  try {
    const [rows, availableTags] = await Promise.all([
      listMarketplaceAgents({
        query,
        tag: selectedTag,
        limit: 49,
        offset: (page - 1) * 48,
      }),
      listMarketplaceTags(),
    ])
    tags = availableTags
    hasNext = rows.length > 48
    listings = rows.slice(0, 48)
  } catch {
    listings = []
    unavailable = true
  }

  const clearHref = selectedTag
    ? `/marketplace?tag=${encodeURIComponent(selectedTag)}`
    : "/marketplace"

  return (
    <main className="@container mx-auto grid w-full max-w-7xl min-w-0 gap-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-balance">
            Agent marketplace
          </h1>
          <p className="max-w-prose text-sm text-pretty text-muted-foreground">
            Find an agent to add to your workspace.
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href={marketplaceAction.href} />}
          variant="outline"
          className="w-full sm:w-auto"
        >
          {marketplaceAction.label}
        </Button>
      </header>
      <div className="grid gap-3">
        <form
          className="flex w-full max-w-2xl flex-col gap-2 sm:flex-row sm:items-center"
          action="/marketplace"
        >
          {selectedTag ? (
            <input type="hidden" name="tag" value={selectedTag} />
          ) : null}
          <label className="sr-only" htmlFor="marketplace-search">
            Search agent profiles
          </label>
          <InputGroup className="w-full min-w-0 sm:max-w-md">
            <InputGroupAddon>
              <MagnifyingGlassIcon aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              key={query}
              id="marketplace-search"
              name="q"
              type="search"
              defaultValue={query}
              placeholder="Search by name or summary"
              maxLength={100}
            />
          </InputGroup>
          {query ? (
            <Button
              nativeButton={false}
              render={<Link href={clearHref} />}
              variant="outline"
              className="w-full sm:w-auto"
            >
              Clear
            </Button>
          ) : (
            <Button type="submit" className="w-full sm:w-auto">
              Search
            </Button>
          )}
        </form>
        {tags.length ? (
          <nav className="flex flex-wrap gap-2" aria-label="Filter by tag">
            <Badge
              variant={selectedTag ? "outline" : "default"}
              render={
                <Link
                  href={
                    query
                      ? `/marketplace?q=${encodeURIComponent(query)}`
                      : "/marketplace"
                  }
                />
              }
            >
              All tags
            </Badge>
            {tags.map((tag) => {
              const next = new URLSearchParams()
              if (query) next.set("q", query)
              next.set("tag", tag)
              return (
                <Badge
                  key={tag}
                  variant={selectedTag === tag ? "default" : "outline"}
                  render={<Link href={`/marketplace?${next.toString()}`} />}
                  aria-current={selectedTag === tag ? "page" : undefined}
                >
                  #{tag}
                </Badge>
              )
            })}
          </nav>
        ) : null}
      </div>
      {unavailable ? (
        <>
          <ToastOnMount
            title="Marketplace is temporarily unavailable"
            description="Agent profiles could not be loaded. Your Buddy agents and workspace are unaffected. Try again in a moment."
          />
          <Empty className="min-h-56 border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <StorefrontIcon />
              </EmptyMedia>
              <EmptyTitle>Marketplace unavailable</EmptyTitle>
              <EmptyDescription>
                Agent profiles could not be loaded. Try again in a moment.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </>
      ) : listings.length ? (
        <section
          aria-label="Agent profiles"
          className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {listings.map((listing) => (
            <Card key={listing.slug} className="min-w-0 gap-3 wrap-anywhere">
              <CardHeader className="gap-x-3">
                <CardTitle className="flex min-w-0 items-center gap-3 text-base">
                  <MarketplaceListingAvatar
                    name={listing.name}
                    src={listing.avatarUrl}
                  />
                  <span className="grid min-w-0 gap-1">
                    <h2 className="min-w-0 wrap-anywhere">{listing.name}</h2>
                    <CardDescription>
                      By {listing.publisherName}
                    </CardDescription>
                  </span>
                </CardTitle>
                <CardAction className="max-w-24 text-muted-foreground tabular-nums">
                  <Badge variant="outline" className="font-mono">
                    v{listing.version}
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <p className="line-clamp-3 text-sm leading-relaxed text-pretty text-muted-foreground">
                  {listing.summary}
                </p>
                <div className="mt-auto flex flex-wrap gap-1.5">
                  {listing.tags.slice(0, 3).map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="max-w-full whitespace-normal"
                    >
                      #{tag}
                    </Badge>
                  ))}
                  {listing.tags.length > 3 ? (
                    <span className="text-muted-foreground">
                      +{listing.tags.length - 3}
                    </span>
                  ) : null}
                </div>
              </CardContent>
              <CardFooter className="flex-wrap justify-between gap-2 py-3">
                <MarketplaceCompatibility ids={listing.harnessIds} />
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      href={`/marketplace/${encodeURIComponent(listing.slug)}`}
                    />
                  }
                  variant="outline"
                  aria-label={`View profile for ${listing.name}`}
                >
                  View profile
                </Button>
              </CardFooter>
            </Card>
          ))}
        </section>
      ) : (
        <Empty className="min-h-56 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              {query ? <MagnifyingGlassIcon /> : <StorefrontIcon />}
            </EmptyMedia>
            <EmptyTitle>
              {query ? "No profiles found" : "No agent profiles yet"}
            </EmptyTitle>
            <EmptyDescription>
              {query
                ? "Try a different search."
                : "Published agent profiles will appear here."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {!unavailable && (page > 1 || hasNext) ? (
        <nav
          className="mb-4 flex flex-wrap items-center justify-between gap-2"
          aria-label="Marketplace pages"
        >
          <span className="text-sm text-muted-foreground">Page {page}</span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Button
                nativeButton={false}
                render={
                  <Link
                    href={`/marketplace?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(selectedTag ? { tag: selectedTag } : {}), page: String(page - 1) })}`}
                  />
                }
                variant="outline"
              >
                Previous
              </Button>
            ) : null}
            {hasNext ? (
              <Button
                nativeButton={false}
                render={
                  <Link
                    href={`/marketplace?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(selectedTag ? { tag: selectedTag } : {}), page: String(page + 1) })}`}
                  />
                }
                variant="outline"
              >
                Next
              </Button>
            ) : null}
          </div>
        </nav>
      ) : null}
    </main>
  )
}
