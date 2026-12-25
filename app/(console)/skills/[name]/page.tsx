import Link from "next/link"
import { notFound } from "next/navigation"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { LoadError } from "@/components/load-error"
import { StatusBadge } from "@/components/status-badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { loadSkill } from "../skill-load"
import {
  SkillContentView,
  SkillDetailsCard,
  SkillHeaderActions,
} from "./skill-detail"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>
}) {
  const { name } = await params
  return { title: name }
}

export default async function SkillDetailPage({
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
  return (
    <article className="mx-auto flex w-full max-w-6xl flex-col gap-6">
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
              <BreadcrumbPage className="truncate">{skill.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <div>
            <StatusBadge
              status={skill.enabled ? "enabled" : "disabled"}
              label={skill.enabled ? "Enabled" : "Disabled"}
            />
          </div>
          <h1 className="font-mono text-3xl font-medium tracking-tight wrap-anywhere">
            {skill.name}
          </h1>
          {skill.description ? (
            <p className="text-sm text-muted-foreground">{skill.description}</p>
          ) : null}
        </div>
        <SkillHeaderActions skill={skill} />
      </header>
      <Separator />
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <SkillContentView skill={skill} />
        <aside
          className="min-w-0 xl:sticky xl:top-4"
          aria-label="Skill details"
        >
          <SkillDetailsCard skill={skill} />
        </aside>
      </div>
    </article>
  )
}
