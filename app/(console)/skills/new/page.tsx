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
import { RetryLoadError } from "@/components/load-error-panel"
import { Separator } from "@/components/ui/separator"
import { loadSkill } from "../skill-load"
import { SkillForm } from "../skill-form"
import { starterSkills, type SkillDraft } from "../skill-types"

export const metadata = { title: "Create skill" }

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function NewSkillPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const template = single(params.template)
  const from = single(params.from)
  let initial: SkillDraft | undefined = starterSkills.find(
    (item) => item.name === template
  )
  if (from) {
    const source = await loadSkill(from)
    if ("error" in source) {
      return (
        <div className="mx-auto w-full max-w-6xl">
          <RetryLoadError title="Could not load skill" message={source.error} />
        </div>
      )
    }
    initial = {
      name: `${source.data.name}-copy`,
      description: source.data.description ?? "",
      content: source.data.content ?? "",
      enabled: source.data.enabled,
    }
  }
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/skills" />}>
                Skills
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Create skill</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight">
          {from ? "Duplicate skill" : "Create skill"}
        </h1>
      </header>
      <Separator />
      <SkillForm
        initial={initial}
        fromImport={single(params.source) === "import"}
      />
    </div>
  )
}
