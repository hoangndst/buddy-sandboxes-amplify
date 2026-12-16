import Link from "next/link"
import { RobotIcon } from "@phosphor-icons/react/ssr"

import { CreateTaskForm } from "@/components/forms"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { workspaceChoices } from "@/lib/workspace-choices"

export default async function NewTaskPage() {
  const choices = await workspaceChoices()
  if ("error" in choices) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{choices.error}</AlertDescription>
      </Alert>
    )
  }
  return (
    <div className="flex w-full max-w-lg flex-col gap-8">
      <PageIntro
        title="New task"
        description="Write the prompt, then choose the agent that runs it."
      />
      {choices.agents.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RobotIcon />
            </EmptyMedia>
            <EmptyTitle>No agents yet</EmptyTitle>
            <EmptyDescription>
              Create an agent in this namespace before submitting a task.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button nativeButton={false} render={<Link href="/agents/new" />}>
              New agent
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <CreateTaskForm agents={choices.agents} sandboxes={choices.sandboxes} />
      )}
    </div>
  )
}
