import Link from "next/link"
import { RobotIcon } from "@phosphor-icons/react/ssr"

import { CreateThreadForm } from "@/components/forms"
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

export default async function NewThreadPage() {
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
        title="New thread"
        description="Name the conversation, then choose the agent that answers it."
      />
      {choices.agents.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RobotIcon />
            </EmptyMedia>
            <EmptyTitle>No agents yet</EmptyTitle>
            <EmptyDescription>
              Create an agent in this namespace before starting a thread.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button nativeButton={false} render={<Link href="/agents/new" />}>
              New agent
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <CreateThreadForm
          agents={choices.agents}
          sandboxes={choices.sandboxes}
        />
      )}
    </div>
  )
}
