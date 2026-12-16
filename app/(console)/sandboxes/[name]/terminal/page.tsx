import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr"

import { BrowserTerminal } from "@/components/browser-terminal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { sandboxSchema } from "@/lib/schemas"
import { buddyOrigin } from "@/lib/session"
import { statusVariant } from "@/lib/status"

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
  const workingDir =
    sandbox.effectiveWorkspace?.mountPath ??
    sandbox.workspace?.mountPath ??
    "/workspace"

  return (
    <div className="flex min-h-[calc(100svh-9rem)] w-full flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-medium">Terminal</h1>
          <Badge variant={statusVariant(sandbox.phase)}>
            {sandbox.phase || "Unknown"}
          </Badge>
          <span className="text-sm text-muted-foreground">{sandbox.name}</span>
        </div>
        <Button
          nativeButton={false}
          variant="outline"
          size="sm"
          render={
            <Link href={`/sandboxes/${encodeURIComponent(sandbox.name)}`} />
          }
        >
          <ArrowLeftIcon data-icon="inline-start" />
          Back to sandbox
        </Button>
      </header>
      <BrowserTerminal
        name={sandbox.name}
        wsOrigin={new URL(buddyOrigin()).origin}
        enabled={running}
        hostClassName="min-h-0 flex-1"
        workingDir={workingDir}
      />
    </div>
  )
}
