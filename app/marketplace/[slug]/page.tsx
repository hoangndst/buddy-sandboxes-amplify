import { MarketplaceProfile } from "@/components/marketplace-profile"
import { sourceChanges } from "@/lib/marketplace/comparison"
import {
  canManageMarketplaceNamespace,
  canPublishMarketplaceAgent,
} from "@/lib/marketplace/authorization"
import Link from "next/link"
import { notFound } from "next/navigation"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { ToastOnMount } from "@/components/toast-on-mount"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { getMarketplaceAgent } from "@/lib/marketplace/catalog"
import { getLatestMarketplaceVersionSnapshot } from "@/lib/marketplace/admin"
import { buddyParsed } from "@/lib/buddy"
import { agentSchema, whoamiSchema } from "@/lib/schemas"
import { namespaceHeader } from "@/lib/namespace"

export default async function MarketplaceAgentPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  let listing
  try {
    listing = await getMarketplaceAgent(slug)
  } catch {
    return (
      <main className="mx-auto w-full max-w-4xl min-w-0 wrap-anywhere">
        <ToastOnMount
          title="Marketplace is temporarily unavailable"
          description="Agent details could not be loaded. Try again in a moment."
        />
        <Empty className="min-h-56 border">
          <EmptyHeader>
            <EmptyTitle>Agent details unavailable</EmptyTitle>
            <EmptyDescription>Try again in a moment.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </main>
    )
  }
  if (!listing) notFound()

  let staleCount = 0
  let updateSourceAgentId: string | undefined
  try {
    const identity = await buddyParsed("auth/whoami", whoamiSchema)
    const activeNamespace = identity.activeNamespace || identity.namespace
    const snapshot =
      activeNamespace &&
      canManageMarketplaceNamespace(identity, activeNamespace)
        ? await getLatestMarketplaceVersionSnapshot(
            listing.slug,
            activeNamespace
          )
        : null
    const sourceNamespace = snapshot?.sourceNamespace
    if (
      snapshot?.sourceAgentId &&
      sourceNamespace &&
      activeNamespace === sourceNamespace
    ) {
      const source = await buddyParsed(
        `agents/${encodeURIComponent(snapshot.sourceAgentId)}`,
        agentSchema,
        { namespace: namespaceHeader(sourceNamespace) }
      )
      if (canPublishMarketplaceAgent(identity, source)) {
        staleCount = sourceChanges(snapshot.sourceSnapshot, source).length
        updateSourceAgentId = snapshot.sourceAgentId
      }
    }
  } catch {
    /* Public profile remains available if owner metadata cannot be checked. */
  }

  return (
    <>
      <BreadcrumbOverride>
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap whitespace-nowrap">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/marketplace" />}>
                Marketplace
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate">
                {listing.name}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <MarketplaceProfile
        listing={listing}
        actions={
          <>
            {updateSourceAgentId ? (
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <Link href={"/marketplace/manage/compare/" + listing.slug} />
                }
              >
                {staleCount === 1
                  ? "Compare 1 change"
                  : staleCount
                    ? `Compare ${staleCount} changes`
                    : "Compare source"}
              </Button>
            ) : null}
            <Button
              nativeButton={false}
              render={
                <Link
                  href={`/marketplace/${encodeURIComponent(listing.slug)}/install`}
                />
              }
            >
              Add
            </Button>
          </>
        }
      />
    </>
  )
}
