import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr"

import { BrowserTerminal } from "@/components/browser-terminal"
import { StatusBadge } from "@/components/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { sandboxSchema } from "@/lib/schemas"
import { buddyOrigin } from "@/lib/session"

export default async function SandboxTerminalPage({
  params,
}: {
  params: Promise<{ name: string }>
}) {
  const { name } = await params
  const parsed = sandboxName.safeParse(name)
  if (!parsed.success) notFound()
  const result = await load(() =>
    buddyParsed(`sandboxes/${encodeURIComponent(parsed.data)}`, sandboxSchema)
  )
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const sandbox = result.data
  const running = sandbox.phase?.toLowerCase() === "running"

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-2">
      <header className="mb-2 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="text-xl font-medium">Terminal</h1>
          <StatusBadge status={sandbox.phase} />
          <span className="min-w-0 truncate font-mono text-xs text-muted-foreground">
            {sandbox.name}
          </span>
        </div>
        <Button
          nativeButton={false}
          variant="outline"
          size="sm"
          render={<Link href={`/sandboxes/${encodeURIComponent(name)}`} />}
        >
          <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
          Back to sandbox
        </Button>
      </header>
      <BrowserTerminal
        name={sandbox.name}
        wsOrigin={new URL(buddyOrigin()).origin}
        enabled={running}
        hostClassName="min-h-0 flex-1"
        workingDir={
          sandbox.effectiveWorkspace?.mountPath ??
          sandbox.workspace?.mountPath ??
          "/workspace"
        }
      />
    </div>
  )
}
