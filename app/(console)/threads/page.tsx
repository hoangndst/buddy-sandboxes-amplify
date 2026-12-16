import Link from "next/link"
import { ChatsCircleIcon, PlusIcon } from "@phosphor-icons/react/ssr"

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
import { threadListSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

export default async function ThreadsPage() {
  const result = await load(() => buddyParsed("threads", threadListSchema))
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const threads = result.data.threads ?? []
  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Threads"
        description="Conversations between you and an agent, tied to a workspace sandbox."
        action={
          <Button nativeButton={false} render={<Link href="/threads/new" />}>
            <PlusIcon data-icon="inline-start" />
            New thread
          </Button>
        }
      />
      {threads.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChatsCircleIcon />
            </EmptyMedia>
            <EmptyTitle>No threads yet</EmptyTitle>
            <EmptyDescription>
              A thread keeps the turns between you and one agent.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Workspace</TableHead>
              <TableHead>Agent</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {threads.map((thread) => (
              <TableRow key={thread.id}>
                <TableCell>
                  <Link
                    className="font-medium underline-offset-4 hover:underline"
                    href={`/threads/${thread.id}`}
                  >
                    {thread.title}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(thread.status)}>
                    {thread.status || "Unknown"}
                  </Badge>
                </TableCell>
                <TableCell>{thread.workspaceName}</TableCell>
                <TableCell>{thread.agentName || "None"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
