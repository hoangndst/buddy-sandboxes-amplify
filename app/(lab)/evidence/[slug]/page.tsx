import Link from "next/link"
import { notFound } from "next/navigation"

import { LabShell } from "@/components/lab-shell"
import { MarkdownContent } from "@/components/markdown-content"
import { getLabRecord } from "@/lib/lab"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const record = await getLabRecord(slug).catch(() => null)
  return { title: record?.title ?? "Evidence" }
}

export default async function EvidenceRecordPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const record = await getLabRecord(slug)
  if (!record || record.kind !== "evidence") notFound()
  const payload = record.payload as {
    task?: {
      prompt?: string
      status?: string
      agentName?: string
      workspaceName?: string
      modelName?: string
      targetBranch?: string
      usedCostCents?: number
      usedInputTokens?: number
      usedOutputTokens?: number
      usedTurns?: number
      testOracle?: string[] | null
      createdAt?: string
      updatedAt?: string
      errorMessage?: string
    }
    latestAttempt?: {
      diffStat?: string
      verificationPassed?: boolean
      verificationOutput?: string
      response?: string
      sandboxName?: string
      startedAt?: string
      completedAt?: string
      exitCode?: number
      errorMessage?: string
    } | null
    recorded?: Record<string, boolean>
    missing?: string[]
  }
  const durationMs =
    payload.latestAttempt?.startedAt && payload.latestAttempt?.completedAt
      ? new Date(payload.latestAttempt.completedAt).getTime() -
        new Date(payload.latestAttempt.startedAt).getTime()
      : null
  return (
    <LabShell active="evidence">
      <p className="mb-4 text-sm text-muted-foreground">
        <Link href="/evidence" className="underline-offset-4 hover:underline">
          Evidence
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
      </header>

      <section className="mb-8" aria-labelledby="gaps">
        <h2 id="gaps" className="mb-3 text-base font-medium">
          What was not recorded
        </h2>
        {(payload.missing ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Every tracked field was present.
          </p>
        ) : (
          <ul className="list-inside list-disc text-sm">
            {(payload.missing ?? []).map((item) => (
              <li key={item} className="font-mono text-xs">
                {item}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-8" aria-labelledby="facts">
        <h2 id="facts" className="mb-3 text-base font-medium">
          Facts
        </h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Workspace</dt>
            <dd>{payload.task?.workspaceName || "-"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Branch</dt>
            <dd className="font-mono text-xs">
              {payload.task?.targetBranch || "-"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Sandbox</dt>
            <dd className="font-mono text-xs">
              {payload.latestAttempt?.sandboxName || "-"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Diff</dt>
            <dd className="font-mono text-xs">
              {payload.latestAttempt?.diffStat || "-"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Duration</dt>
            <dd>
              {durationMs === null
                ? "-"
                : `${Math.max(0, Math.round(durationMs / 1000))}s`}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Verification</dt>
            <dd>
              {payload.latestAttempt?.verificationPassed === undefined
                ? "-"
                : payload.latestAttempt.verificationPassed
                  ? "passed"
                  : "failed"}
            </dd>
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
            <dt className="text-muted-foreground">Exit code</dt>
            <dd>{payload.latestAttempt?.exitCode ?? "-"}</dd>
          </div>
        </dl>
      </section>

      {payload.task?.testOracle?.length ? (
        <section className="mb-8" aria-labelledby="tests">
          <h2 id="tests" className="mb-3 text-base font-medium">
            Test oracle
          </h2>
          <ul className="list-inside list-disc font-mono text-xs">
            {payload.task.testOracle.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {payload.latestAttempt?.verificationOutput ? (
        <section className="mb-8" aria-labelledby="verify-out">
          <h2 id="verify-out" className="mb-3 text-base font-medium">
            Verification output
          </h2>
          <pre className="overflow-x-auto border bg-muted/30 p-4 font-mono text-xs whitespace-pre-wrap">
            {payload.latestAttempt.verificationOutput}
          </pre>
        </section>
      ) : null}

      {payload.task?.prompt ? (
        <section className="mb-8" aria-labelledby="prompt">
          <h2 id="prompt" className="mb-3 text-base font-medium">
            Prompt
          </h2>
          <MarkdownContent content={payload.task.prompt} />
        </section>
      ) : null}

      {payload.latestAttempt?.response ? (
        <section aria-labelledby="response">
          <h2 id="response" className="mb-3 text-base font-medium">
            Response
          </h2>
          <MarkdownContent content={payload.latestAttempt.response} />
        </section>
      ) : null}
    </LabShell>
  )
}
