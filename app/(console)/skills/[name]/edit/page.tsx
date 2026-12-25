import Link from "next/link"
import { notFound } from "next/navigation"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { LoadError } from "@/components/load-error"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { loadSkill } from "../../skill-load"
import { SkillForm } from "../../skill-form"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>
}) {
  const { name } = await params
  return { title: `Edit ${name}` }
}

export default async function EditSkillPage({
  params,
}: {
  params: Promise<{ name: string }>
}) {
  const { name } = await params
  const result = await loadSkill(decodeURIComponent(name))
  if ("error" in result) {
    if (result.status === 404) notFound()
    return (
      <div className="mx-auto w-full max-w-6xl">
        <LoadError title="Could not load skill" message={result.error} />
      </div>
    )
  }
  const skill = result.data
  const href = `/skills/${encodeURIComponent(skill.name)}`
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap whitespace-nowrap">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/skills" />}>
                Skills
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbLink
                className="truncate"
                render={<Link href={href} />}
              >
                {skill.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Edit</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight wrap-anywhere">
          Edit {skill.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Changes apply to tasks started after you save.
        </p>
      </header>
      <Separator />
      <SkillForm skill={skill} />
    </div>
  )
}
