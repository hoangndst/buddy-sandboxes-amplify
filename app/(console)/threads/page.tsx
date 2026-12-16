import { ThreadsConsole } from "@/components/threads-console"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { threadListSchema } from "@/lib/schemas"
import { workspaceChoices } from "@/lib/workspace-choices"

export default async function ThreadsPage() {
  const [result, choices] = await Promise.all([
    load(() => buddyParsed("threads", threadListSchema)),
    workspaceChoices(),
  ])
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const agents = "error" in choices ? [] : choices.agents
  const sandboxes = "error" in choices ? [] : choices.sandboxes
  return (
    <ThreadsConsole
      threads={result.data.threads ?? []}
      agents={agents}
      sandboxes={sandboxes}
    />
  )
}
