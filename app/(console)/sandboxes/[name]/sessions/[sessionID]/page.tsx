import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr"

import { BrowserTerminal } from "@/components/browser-terminal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId, sandboxName } from "@/lib/names"
import { sandboxSchema, sessionSchema } from "@/lib/schemas"
import { buddyOrigin } from "@/lib/session"
import { statusVariant } from "@/lib/status"

export default async function SandboxSessionPage({
  params,
}: {
  params: Promise<{ name: string; sessionID: string }>
}) {
  const { name, sessionID } = await params
  const parsedName = sandboxName.safeParse(name)
  const parsedSession = resourceId.safeParse(sessionID)
  if (!parsedName.success || !parsedSession.success) notFound()
  const sandboxPath = `sandboxes/${encodeURIComponent(parsedName.data)}`
  const [sandboxResult, sessionResult] = await Promise.all([
    load(() => buddyParsed(sandboxPath, sandboxSchema)),
    load(() =>
      buddyParsed(
        `${sandboxPath}/sessions/${encodeURIComponent(parsedSession.data)}`,
        sessionSchema
      )
    ),
  ])
  if ("error" in sandboxResult) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{sandboxResult.error}</AlertDescription>
      </Alert>
    )
  }
  if ("error" in sessionResult) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{sessionResult.error}</AlertDescription>
      </Alert>
    )
  }
  const sandbox = sandboxResult.data
  const session = sessionResult.data
  const running = sandbox.phase?.toLowerCase() === "running"

  return (
    <div className="flex min-h-[calc(100svh-9rem)] w-full flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="text-xl font-medium">Terminal</h1>
          <Badge variant={statusVariant(session.state)}>
            {session.state || "Unknown"}
          </Badge>
          <span className="truncate font-mono text-xs text-muted-foreground">
            {session.id}
          </span>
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
        sessionId={session.id}
      />
    </div>
  )
}
