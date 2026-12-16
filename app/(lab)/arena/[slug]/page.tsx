import Link from "next/link"
import { notFound } from "next/navigation"

import { LabShell } from "@/components/lab-shell"
import { MarkdownContent } from "@/components/markdown-content"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getLabRecord } from "@/lib/lab"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const record = await getLabRecord(slug).catch(() => null)
  return { title: record?.title ?? "Arena" }
}

export default async function ArenaRecordPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const record = await getLabRecord(slug)
  if (!record || record.kind !== "arena") notFound()
  const payload = record.payload as {
    prompt?: string
    note?: string
    runs?: Array<{
      taskId?: string
      agentName?: string
      modelName?: string
      status?: string
      usedCostCents?: number
      usedInputTokens?: number
      usedOutputTokens?: number
      usedTurns?: number
      attemptCount?: number
      latestAttempt?: {
        diffStat?: string
        verificationPassed?: boolean
        response?: string
        startedAt?: string
        completedAt?: string
        errorMessage?: string
      } | null
    }>
  }
  return (
    <LabShell active="arena">
      <p className="mb-4 text-sm text-muted-foreground">
        <Link href="/arena" className="underline-offset-4 hover:underline">
          Arena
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
        {payload.note ? (
          <p className="mt-3 text-sm text-muted-foreground">{payload.note}</p>
        ) : null}
      </header>
      {payload.prompt ? (
        <section className="mb-8" aria-labelledby="prompt">
          <h2 id="prompt" className="mb-3 text-base font-medium">
            Shared prompt
          </h2>
          <MarkdownContent content={payload.prompt} />
        </section>
      ) : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Agent</TableHead>
            <TableHead>Model</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Diff</TableHead>
            <TableHead>Verify</TableHead>
            <TableHead>Tokens</TableHead>
            <TableHead>Cost</TableHead>
            <TableHead>Turns</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(payload.runs ?? []).map((run) => (
            <TableRow key={run.taskId}>
              <TableCell>{run.agentName || "-"}</TableCell>
              <TableCell className="font-mono text-xs">
                {run.modelName || "-"}
              </TableCell>
              <TableCell>{run.status || "-"}</TableCell>
              <TableCell className="font-mono text-xs">
                {run.latestAttempt?.diffStat || "-"}
              </TableCell>
              <TableCell>
                {run.latestAttempt?.verificationPassed === undefined
                  ? "-"
                  : run.latestAttempt.verificationPassed
                    ? "passed"
                    : "failed"}
              </TableCell>
              <TableCell>
                {(
                  (run.usedInputTokens ?? 0) + (run.usedOutputTokens ?? 0)
                ).toLocaleString()}
              </TableCell>
              <TableCell>
                ${(((run.usedCostCents as number) ?? 0) / 100).toFixed(4)}
              </TableCell>
              <TableCell>{run.usedTurns ?? "-"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-10 grid gap-8">
        {(payload.runs ?? [])
          .filter((run) => run.latestAttempt?.response?.trim())
          .map((run) => (
            <section key={`${run.taskId}-response`}>
              <h2 className="mb-3 text-base font-medium">
                Response · {run.agentName || run.taskId}
              </h2>
              <MarkdownContent content={run.latestAttempt?.response ?? ""} />
            </section>
          ))}
      </div>
    </LabShell>
  )
}
