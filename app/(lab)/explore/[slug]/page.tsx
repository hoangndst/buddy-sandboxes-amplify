import Link from "next/link"
import { notFound } from "next/navigation"

import { LabShell } from "@/components/lab-shell"
import { MarkdownContent } from "@/components/markdown-content"
import { StatusBadge } from "@/components/status-badge"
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
  return { title: record?.title ?? "Explorer record" }
}

export default async function ExploreRecordPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const record = await getLabRecord(slug)
  if (!record) notFound()
  const payload = record.payload as {
    task?: {
      prompt?: string
      status?: string
      agentName?: string
      modelName?: string
      usedCostCents?: number
      usedInputTokens?: number
      usedOutputTokens?: number
      errorMessage?: string
    }
    attempts?: Array<{
      id?: string
      status?: string
      attemptNumber?: number
      diffStat?: string
      verificationPassed?: boolean
      response?: string
      usedCostCents?: number
    }>
  }
  return (
    <LabShell active="explore">
      <p className="mb-4 text-sm text-muted-foreground">
        <Link href="/explore" className="underline-offset-4 hover:underline">
          Explorer
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="font-mono text-xs">{record.slug}</span>
      </p>
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <h1 className="text-3xl font-medium tracking-tight text-balance">
            {record.title}
          </h1>
          {record.summary ? (
            <p className="mt-2 max-w-prose text-sm text-pretty text-muted-foreground">
              {record.summary}
            </p>
          ) : null}
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            {new Date(record.published_at).toLocaleString()}
            {record.publisher_label ? ` · ${record.publisher_label}` : ""}
          </p>
        </div>
        {payload.task?.status ? (
          <StatusBadge status={payload.task.status} />
        ) : null}
      </header>

      {payload.task?.prompt ? (
        <section className="mb-8" aria-labelledby="prompt">
          <h2 id="prompt" className="mb-3 text-base font-medium">
            Prompt
          </h2>
          <MarkdownContent content={payload.task.prompt} />
        </section>
      ) : null}

      <section className="mb-8" aria-labelledby="meta">
        <h2 id="meta" className="mb-3 text-base font-medium">
          Recorded fields
        </h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Agent</dt>
            <dd>{payload.task?.agentName || "-"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Model</dt>
            <dd>{payload.task?.modelName || "-"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Cost</dt>
            <dd>
              $
              {(((payload.task?.usedCostCents as number) ?? 0) / 100).toFixed(
                4
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Tokens</dt>
            <dd>
              {(
                (payload.task?.usedInputTokens ?? 0) +
                (payload.task?.usedOutputTokens ?? 0)
              ).toLocaleString()}
            </dd>
          </div>
        </dl>
        {payload.task?.errorMessage ? (
          <p className="mt-4 text-sm text-destructive">
            {payload.task.errorMessage}
          </p>
        ) : null}
      </section>

      {payload.attempts && payload.attempts.length > 0 ? (
        <section aria-labelledby="attempts">
          <h2 id="attempts" className="mb-3 text-base font-medium">
            Attempts
          </h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Diff</TableHead>
                <TableHead>Verify</TableHead>
                <TableHead>Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payload.attempts.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.attemptNumber ?? "-"}</TableCell>
                  <TableCell>{row.status ?? "-"}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {row.diffStat || "-"}
                  </TableCell>
                  <TableCell>
                    {row.verificationPassed === undefined
                      ? "-"
                      : row.verificationPassed
                        ? "passed"
                        : "failed"}
                  </TableCell>
                  <TableCell>
                    ${(((row.usedCostCents as number) ?? 0) / 100).toFixed(4)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {payload.attempts
            .filter((row) => row.response?.trim())
            .slice(-1)
            .map((row) => (
              <div key={`${row.id}-response`} className="mt-6">
                <h3 className="mb-3 text-sm font-medium">Latest response</h3>
                <MarkdownContent content={row.response ?? ""} />
              </div>
            ))}
        </section>
      ) : null}
    </LabShell>
  )
}
