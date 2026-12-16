import Link from "next/link"
import { PlusIcon, RobotIcon } from "@phosphor-icons/react/ssr"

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
import { agentListSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

export default async function AgentsPage() {
  const result = await load(() => buddyParsed("agents", agentListSchema))
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const agents = result.data.agents ?? []
  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Agents"
        description="Harness profiles: which model and credential a task uses."
        action={
          <Button nativeButton={false} render={<Link href="/agents/new" />}>
            <PlusIcon data-icon="inline-start" />
            New agent
          </Button>
        }
      />
      {agents.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RobotIcon />
            </EmptyMedia>
            <EmptyTitle>No agents yet</EmptyTitle>
            <EmptyDescription>
              An agent pairs a harness, a model, and a credential.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Harness</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>State</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agents.map((agent) => (
              <TableRow key={agent.id}>
                <TableCell className="font-medium">{agent.name}</TableCell>
                <TableCell>{agent.harnessId}</TableCell>
                <TableCell>{agent.modelName}</TableCell>
                <TableCell>
                  <Badge
                    variant={statusVariant(
                      agent.enabled ? "enabled" : "disabled"
                    )}
                  >
                    {agent.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
