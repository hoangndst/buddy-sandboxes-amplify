import Link from "next/link"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import { ConnectorDetail } from "./connector-detail"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return { title: slug }
}

export default async function ConnectorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const [{ slug }, identity] = await Promise.all([
    params,
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
  ])
  const current = "data" in identity ? identity.data : null
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    current?.role === "admin" ||
    namespaceRole === "owner" ||
    namespaceRole === "admin"
  const namespace = current?.activeNamespace || current?.namespace || ""
  return (
    <>
      <BreadcrumbOverride>
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap whitespace-nowrap">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/connectors" />}>
                Connectors
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate">{slug}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <ConnectorDetail
        key={`${namespace}:${slug}`}
        slug={slug}
        namespace={namespace}
        canManageNamespace={canManageNamespace}
      />
    </>
  )
}
