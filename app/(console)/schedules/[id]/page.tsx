import Link from "next/link"
import { notFound } from "next/navigation"
import { FolderSimpleIcon, HashIcon } from "@phosphor-icons/react/ssr"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { DetailMeta } from "@/components/detail-meta"
import { failConsoleLoad } from "@/components/load-error"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { scheduleSchema } from "@/lib/schedule"
import { ScheduleHistory } from "./schedule-history"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) return { title: "Schedule" }
  const result = await load(() =>
    buddyParsed(`schedules/${encodeURIComponent(parsed.data)}`, scheduleSchema)
  )
  if ("data" in result && result.data.name) return { title: result.data.name }
  return { title: "Schedule" }
}

export default async function ScheduleHistoryPage({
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
  const editHref = `/schedules/${encodeURIComponent(schedule.id)}/edit`
  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6 pb-20 xl:pb-0">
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
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-3xl font-medium tracking-tight wrap-anywhere">
            {schedule.name}
          </h1>
          <DetailMeta
            items={[
              {
                icon: HashIcon,
                label: "Schedule",
                value: schedule.id,
                valueClassName: "wrap-anywhere",
              },
              ...(schedule.namespace
                ? [
                    {
                      icon: FolderSimpleIcon,
                      label: "Namespace",
                      value: schedule.namespace,
                    },
                  ]
                : []),
            ]}
          />
        </div>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={editHref} />}
        >
          Edit schedule
        </Button>
      </header>
      <Separator />
      <ScheduleHistory schedule={schedule} />
    </div>
  )
}
