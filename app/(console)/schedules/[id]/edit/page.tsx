import Link from "next/link"
import { notFound } from "next/navigation"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { failConsoleLoad } from "@/components/load-error"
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
import { resourceId } from "@/lib/names"
import { scheduleSchema } from "@/lib/schedule"
import { ScheduleForm } from "../../schedule-form"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) return { title: "Edit schedule" }
  const result = await load(() =>
    buddyParsed(`schedules/${encodeURIComponent(parsed.data)}`, scheduleSchema)
  )
  if ("data" in result && result.data.name)
    return { title: `Edit ${result.data.name}` }
  return { title: "Edit schedule" }
}

export default async function EditSchedulePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) notFound()
  const result = await load(() =>
    buddyParsed(`schedules/${encodeURIComponent(parsed.data)}`, scheduleSchema)
  )
  if ("error" in result) failConsoleLoad(result)
  const schedule = result.data
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap whitespace-nowrap">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/schedules" />}>
                Schedules
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate">
                {schedule.name}
              </BreadcrumbPage>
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
          Edit schedule
        </h1>
        <p className="font-mono text-xs wrap-anywhere text-muted-foreground">
          {schedule.id}
        </p>
      </header>
      <Separator />
      <ScheduleForm schedule={schedule} />
    </div>
  )
}
