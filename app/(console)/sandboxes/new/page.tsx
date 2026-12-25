import Link from "next/link"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { CreateSandboxForm } from "@/components/create-sandbox-form"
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
import { credentialListSchema, whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Create sandbox" }

export default async function NewSandboxPage() {
  const [listed, identity] = await Promise.all([
    load(() => buddyParsed("credentials", credentialListSchema)),
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
  ])
  const namespace =
    "data" in identity
      ? identity.data.activeNamespace || identity.data.namespace || ""
      : ""
  const credentials =
    "data" in listed
      ? (listed.data.items ?? []).flatMap((item) =>
          item.id
            ? [
                {
                  id: item.id,
                  service: item.service,
                  name: item.name,
                  scope: item.scope,
                  defaultModel: item.defaultModel ?? undefined,
                },
              ]
            : []
        )
      : []
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/sandboxes" />}>
                Sandboxes
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Create sandbox</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight">Create sandbox</h1>
      </header>
      <Separator />
      <CreateSandboxForm credentials={credentials} namespace={namespace} />
    </div>
  )
}
