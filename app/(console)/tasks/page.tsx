import Link from "next/link"
import { ListChecksIcon, PlusIcon } from "@phosphor-icons/react/ssr"

import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { taskListSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

export default async function TasksPage() {
  const result = await load(() => buddyParsed("tasks", taskListSchema))
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const tasks = result.data.tasks ?? []
  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Tasks"
        description="Submit agent work, follow its execution attempts, and cancel work that is no longer needed."
        action={
          <Button nativeButton={false} render={<Link href="/tasks/new" />}>
            <PlusIcon data-icon="inline-start" />
            New task
          </Button>
        }
      />
      {tasks.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListChecksIcon />
            </EmptyMedia>
            <EmptyTitle>No tasks yet</EmptyTitle>
            <EmptyDescription>
              A task is the prompt an agent runs inside a sandbox.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Prompt</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Agent</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((task) => (
              <TableRow key={task.id}>
                <TableCell className="max-w-md truncate">
                  <Link
                    className="font-medium underline-offset-4 hover:underline"
                    href={`/tasks/${task.id}`}
                  >
                    {task.prompt}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(task.status)}>
                    {task.status || "Unknown"}
                  </Badge>
                </TableCell>
                <TableCell>
                  {task.agentName || task.agentId || "None"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
