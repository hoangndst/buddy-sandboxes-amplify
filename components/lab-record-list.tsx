import Link from "next/link"
import { FolderOpenIcon } from "@phosphor-icons/react/ssr"

import type { LabKind, LabRecord } from "@/lib/lab"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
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

const kindPath: Record<LabKind, string> = {
  report: "/explore",
  arena: "/arena",
  evidence: "/evidence",
  security: "/security",
}

function date(value?: string) {
  return value ? new Date(value).toLocaleString() : "-"
}

export function LabRecordList({
  records,
  emptyTitle,
  emptyDescription,
  actionHref = "/login",
  actionLabel = "Sign in to publish",
}: {
  records: LabRecord[]
  emptyTitle: string
  emptyDescription: string
  actionHref?: string
  actionLabel?: string
}) {
  if (records.length === 0) {
    return (
      <Empty className="border border-dashed py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FolderOpenIcon />
          </EmptyMedia>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          <EmptyDescription>{emptyDescription}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={actionHref} />}
          >
            {actionLabel}
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Kind</TableHead>
          <TableHead>Published</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {records.map((record) => (
          <TableRow key={record.id}>
            <TableCell>
              <Link
                href={`${kindPath[record.kind]}/${record.slug}`}
                className="font-medium hover:underline"
              >
                {record.title}
              </Link>
              {record.summary ? (
                <p className="mt-1 text-muted-foreground">{record.summary}</p>
              ) : null}
            </TableCell>
            <TableCell className="font-mono text-xs">{record.kind}</TableCell>
            <TableCell className="font-mono text-xs whitespace-nowrap">
              {date(record.published_at)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
