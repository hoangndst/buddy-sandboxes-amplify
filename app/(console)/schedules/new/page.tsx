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
import { Separator } from "@/components/ui/separator"
import { ScheduleForm } from "../schedule-form"

export const metadata = { title: "Create schedule" }

export default async function NewSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ agent?: string }>
}) {
  const query = await searchParams
  const agentId = typeof query.agent === "string" ? query.agent : ""
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/schedules" />}>
                Schedules
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Create schedule</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight">Create schedule</h1>
        <p className="text-sm text-muted-foreground">
          Run an agent on a cron schedule. A thread can be pre-woken before the
          next run.
        </p>
      </header>
      <Separator />
      <ScheduleForm defaultAgentId={agentId} />
    </div>
  )
}
