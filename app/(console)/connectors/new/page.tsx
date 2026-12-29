import Link from "next/link"
import { redirect } from "next/navigation"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import { ConnectForm } from "./connect-form"

export const metadata = { title: "Create connector" }

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function NewConnectorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [identity, params] = await Promise.all([
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
    searchParams,
  ])
  const current = "data" in identity ? identity.data : null
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManage =
    current?.role === "admin" ||
    namespaceRole === "owner" ||
    namespaceRole === "admin"
  if (!canManage) redirect("/connectors")
  const catalog = single(params.catalog)
  const namespace = current?.activeNamespace || current?.namespace || ""
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/connectors" />}>
                Connectors
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>
                {catalog ? "Connect" : "Create connector"}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight">
          {catalog ? "Connect app" : "Create connector"}
        </h1>
      </header>
      <Separator />
      <ConnectForm
        key={`${namespace}:${catalog ?? ""}`}
        catalogSlug={catalog}
      />
    </div>
  )
}
