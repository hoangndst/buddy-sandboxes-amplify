import { canManageMarketplaceNamespace } from "@/lib/marketplace/authorization"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { AgentForm } from "@/components/agent-form"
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { getMarketplaceAgent } from "@/lib/marketplace/catalog"
import { marketplaceHarnesses } from "@/lib/marketplace/compatibility"

import { buddyParsed, load } from "@/lib/buddy"
import { getSession, sessionIsCurrent } from "@/lib/session"
import { credentialListSchema, whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Add agent from marketplace" }

export default async function InstallMarketplaceAgentPage({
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
      <main className="mx-auto w-full max-w-3xl min-w-0 wrap-anywhere">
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

  const session = await getSession()
  const returnTo = `/marketplace/${encodeURIComponent(listing.slug)}/install`
  if (!sessionIsCurrent(session)) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`)
  }

  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  if ("error" in identity) {
    return (
      <main className="mx-auto w-full max-w-3xl min-w-0 wrap-anywhere">
        <ToastOnMount
          title="Could not verify your Buddy account"
          description={identity.error}
        />
        <Empty className="min-h-56 border">
          <EmptyHeader>
            <EmptyTitle>Agent install is unavailable</EmptyTitle>
            <EmptyDescription>
              Return to the profile and try again after signing in.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </main>
    )
  }

  const canManage = identity.data.role === "admin"
  const namespace =
    identity.data.activeNamespace || identity.data.namespace || ""
  const namespaceLabel = identity.data.activeNamespaceDisplayName || namespace
  const canInstall = canManageMarketplaceNamespace(identity.data, namespace)
  const profileHref = `/marketplace/${encodeURIComponent(listing.slug)}`
  if (!canInstall) {
    return (
      <main className="mx-auto w-full max-w-3xl min-w-0 wrap-anywhere">
        <ToastOnMount
          title="Namespace permission required"
          description="Only a namespace owner or admin can add a marketplace agent."
        />
        <Empty className="min-h-56 border">
          <EmptyHeader>
            <EmptyTitle>You cannot add agents to this namespace</EmptyTitle>
            <EmptyDescription>
              Ask a namespace owner or admin to change your role, or switch to a
              namespace where you can manage agents.
            </EmptyDescription>
          </EmptyHeader>
          <Button
            nativeButton={false}
            render={<Link href={profileHref} />}
            variant="outline"
          >
            Back to profile
          </Button>
        </Empty>
      </main>
    )
  }
  const harnesses = await marketplaceHarnesses()
  const supported = harnesses.filter((harness) =>
    listing.harnessIds.includes(harness.id)
  )
  if (supported.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl min-w-0 wrap-anywhere">
        <header className="mb-8 grid gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-balance">
            This profile is not available for your workspace
          </h1>
          <p className="max-w-prose text-sm text-pretty text-muted-foreground">
            It does not list a runtime that is enabled for your Buddy account.
          </p>
        </header>
        <Button
          nativeButton={false}
          render={<Link href={profileHref} />}
          variant="outline"
        >
          Back to profile
        </Button>
      </main>
    )
  }

  const credentialsResult = await load(() =>
    buddyParsed("credentials", credentialListSchema)
  )
  const credentials =
    "data" in credentialsResult
      ? (credentialsResult.data.items ?? []).flatMap((item) =>
          item.id
            ? [
                {
                  id: item.id,
                  service: item.service,
                  name: item.name ?? undefined,
                  scope: item.scope,
                  defaultModel: item.defaultModel ?? undefined,
                },
              ]
            : []
        )
      : []

  return (
    <main className="mx-auto w-full max-w-6xl min-w-0 wrap-anywhere">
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
              <BreadcrumbLink render={<Link href={profileHref} />}>
                <span className="truncate">{listing.name}</span>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Add</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-balance">
            Review and add agent
          </h1>
          <p className="max-w-prose text-sm text-pretty text-muted-foreground">
            Add {listing.name} to {namespaceLabel}. Choose your own credentials
            and model.
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href={profileHref} />}
          variant="outline"
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
      </header>
      <AgentForm
        marketplaceInstall
        cancelHref={profileHref}
        initialValues={{
          name: listing.name,
          description: listing.description,
          harnessId: supported[0]?.id,
          systemPrompt: listing.systemPrompt,
          maxSteps: listing.maxSteps,
          timeoutSeconds: listing.timeoutSeconds,
        }}
        harnesses={supported}
        credentials={credentials}
        canManage={canManage}
        namespace={namespace}
      />
    </main>
  )
}
