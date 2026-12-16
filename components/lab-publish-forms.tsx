import {
  publishArenaFromTasks,
  publishEvidenceFromTask,
  publishSecuritySnapshot,
  publishTaskReport,
} from "@/app/actions/lab"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export function PublishTaskReportButton({ taskId }: { taskId: string }) {
  return (
    <form action={publishTaskReport.bind(null, taskId)}>
      <Button type="submit" variant="outline" size="sm">
        Publish to Explorer
      </Button>
    </form>
  )
}

export function ArenaPublishForm() {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Publish a comparison</CardTitle>
        <CardDescription>
          Paste at least two Buddy task ids that share a prompt. Fields come
          from the API. No ranking is invented.
        </CardDescription>
      </CardHeader>
      <form action={publishArenaFromTasks}>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="arena-title">Title</FieldLabel>
              <Input
                id="arena-title"
                name="title"
                placeholder="Arena · two agents on one prompt"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="arena-tasks">
                Task ids (comma or newline, ≥2)
              </FieldLabel>
              <Textarea
                id="arena-tasks"
                name="taskIds"
                required
                rows={4}
                placeholder={"task_abc\ntask_def"}
                className="font-mono"
              />
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="border-t">
          <Button type="submit">Publish arena</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

export function EvidencePublishForm() {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Build an evidence pack</CardTitle>
        <CardDescription>
          One task id. The pack lists what Buddy recorded and what was missing.
        </CardDescription>
      </CardHeader>
      <form action={publishEvidenceFromTask}>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="evidence-task">Task id</FieldLabel>
              <Input
                id="evidence-task"
                name="taskId"
                required
                className="font-mono"
                placeholder="task_..."
              />
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="border-t">
          <Button type="submit">Publish evidence pack</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

export function SecurityPublishForm() {
  return (
    <form action={publishSecuritySnapshot}>
      <Button type="submit" variant="outline" size="sm">
        Publish security snapshot
      </Button>
    </form>
  )
}
