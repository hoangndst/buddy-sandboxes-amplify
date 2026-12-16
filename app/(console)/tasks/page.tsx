import { TasksConsole } from "@/components/tasks-console"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { taskListSchema } from "@/lib/schemas"
import { workspaceChoices } from "@/lib/workspace-choices"

export default async function TasksPage() {
  const [result, choices] = await Promise.all([
    load(() => buddyParsed("tasks", taskListSchema)),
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
    <TasksConsole
      tasks={result.data.tasks ?? []}
      agents={agents}
      sandboxes={sandboxes}
    />
  )
}
