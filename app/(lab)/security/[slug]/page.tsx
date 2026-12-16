import Link from "next/link"
import { notFound } from "next/navigation"

import { LabShell } from "@/components/lab-shell"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getLabRecord } from "@/lib/lab"
import type { ControlStatus, SecurityControl } from "@/lib/security-lab"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const record = await getLabRecord(slug).catch(() => null)
  return { title: record?.title ?? "Security snapshot" }
}

const tone: Record<
  ControlStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  configured: "secondary",
  observed: "default",
  tested: "default",
  passed: "default",
  failed: "destructive",
  untested: "outline",
}

export default async function SecurityRecordPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const record = await getLabRecord(slug)
  if (!record || record.kind !== "security") notFound()
  const payload = record.payload as {
    controls?: SecurityControl[]
    counts?: Record<string, number>
    capturedAt?: string
  }
  return (
    <LabShell active="security">
      <p className="mb-4 text-sm text-muted-foreground">
        <Link href="/security" className="underline-offset-4 hover:underline">
          Security
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="font-mono text-xs">{record.slug}</span>
      </p>
      <header className="mb-8 border-b pb-5">
        <h1 className="text-3xl font-medium tracking-tight text-balance">
          {record.title}
        </h1>
        <p className="mt-2 max-w-prose text-sm text-pretty text-muted-foreground">
          {record.summary}
        </p>
        {payload.capturedAt ? (
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            Captured {new Date(payload.capturedAt).toLocaleString()}
          </p>
        ) : null}
      </header>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Area</TableHead>
            <TableHead>Control</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Evidence</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(payload.controls ?? []).map((row) => (
            <TableRow key={row.id}>
              <TableCell className="align-top text-muted-foreground">
                {row.area}
              </TableCell>
              <TableCell className="align-top">
                <p className="font-medium">{row.title}</p>
                <p className="mt-1 text-sm text-pretty text-muted-foreground">
                  {row.detail}
                </p>
              </TableCell>
              <TableCell className="align-top">
                <Badge variant={tone[row.status]}>{row.status}</Badge>
              </TableCell>
              <TableCell className="align-top text-sm text-pretty">
                {row.evidence}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </LabShell>
  )
}
