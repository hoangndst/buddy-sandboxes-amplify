"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowsClockwiseIcon } from "@phosphor-icons/react"

import { buddyClient, buddyClientError } from "@/lib/buddy-client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/components/ui/toast"
import { statusVariant } from "@/lib/status"

type ContainerDiagnostic = {
  name?: string
  kind?: string
  state?: string
  ready?: boolean
  restartCount?: number
  reason?: string
  message?: string
}

type EventDiagnostic = {
  type?: string
  reason?: string
  message?: string
  count?: number
}

export function SandboxLogs({
  name,
  active,
}: {
  name: string
  active: boolean
}) {
  const [containers, setContainers] = useState<ContainerDiagnostic[]>([])
  const [events, setEvents] = useState<EventDiagnostic[]>([])
  const [container, setContainer] = useState("agent")
  const [previous, setPrevious] = useState(false)
  const [logs, setLogs] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const selected = containers.find((item) => item.name === container)
  const canPrevious = (selected?.restartCount ?? 0) > 0

  const load = useCallback(async () => {
    setLoading(true)
    const encoded = encodeURIComponent(name)
    const diagnostics = await buddyClient(`sandboxes/${encoded}/diagnostics`)
    let reported: ContainerDiagnostic[] = []
    if (diagnostics.ok) {
      const body = (await diagnostics.json()) as {
        containers?: ContainerDiagnostic[]
        events?: EventDiagnostic[]
      }
      reported = body.containers ?? []
      setContainers(reported)
      setEvents(body.events ?? [])
      setContainer((current) =>
        reported.some((item) => item.name === current)
          ? current
          : (reported.find((item) => item.kind === "main")?.name ??
            reported[0]?.name ??
            "agent")
      )
    }
    const current = reported.find((item) => item.name === container)
    const usePrevious = previous && (current?.restartCount ?? 0) > 0
    if (previous && !usePrevious) setPrevious(false)
    const params = new URLSearchParams({
      container,
      tailLines: "200",
    })
    if (usePrevious) params.set("previous", "true")
    const response = await buddyClient(`sandboxes/${encoded}/logs?${params}`)
    if (!response.ok) {
      const message = await buddyClientError(response)
      const friendly = message.includes("No previous terminated logs")
        ? "This container has not restarted, so there is no previous log."
        : message
      setLogs("")
      setError(friendly)
      if (!message.includes("No previous terminated logs")) {
        toast.add({
          title: "Could not load logs",
          description: friendly,
          type: "error",
        })
      }
    } else {
      setError("")
      setLogs(await response.text())
    }
    setLoading(false)
  }, [container, name, previous])

  useEffect(() => {
    if (!active) return
    const timer = window.setTimeout(() => {
      void load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [active, load])

  const choices = (
    containers.length ? containers : [{ name: "agent" }]
  ).flatMap((item) =>
    item.name ? [{ value: item.name, label: item.name }] : []
  )

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Runtime</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              items={choices}
              value={container}
              onValueChange={(value) => {
                if (value) setContainer(value)
              }}
            >
              <SelectTrigger className="w-40" aria-label="Container">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  {choices.map((choice) => (
                    <SelectItem key={choice.value} value={choice.value}>
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button
              variant={previous && canPrevious ? "secondary" : "outline"}
              size="sm"
              disabled={!canPrevious}
              title={
                canPrevious
                  ? "Show logs from before the latest restart"
                  : "This container has not restarted"
              }
              onClick={() => setPrevious((value) => !value)}
            >
              Previous logs
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => void load()}
            >
              <ArrowsClockwiseIcon data-icon="inline-start" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Logs unavailable</EmptyTitle>
                <EmptyDescription>{error}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <pre className="max-h-96 overflow-auto font-mono text-xs whitespace-pre-wrap">
              {logs ||
                (loading
                  ? "Loading logs."
                  : selected?.state?.toLowerCase() === "running"
                    ? "This container is running and has not written any output."
                    : "No log lines.")}
            </pre>
          )}
        </CardContent>
      </Card>
      {containers.length > 0 ? (
        <Card className="overflow-x-auto py-0">
          <CardHeader>
            <CardTitle>Containers</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Restarts</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {containers.map((item) => (
                  <TableRow key={item.name}>
                    <TableCell className="font-mono">{item.name}</TableCell>
                    <TableCell>{item.kind || "Unknown"}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(item.state)}>
                        {item.state || "Unknown"}
                      </Badge>
                      {item.message ? (
                        <span className="mt-1 block text-muted-foreground">
                          {item.message}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {item.restartCount ?? 0}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
      {events.length > 0 ? (
        <Card className="overflow-x-auto py-0">
          <CardHeader>
            <CardTitle>Events</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event, index) => (
                  <TableRow key={`${event.reason}-${index}`}>
                    <TableCell>{event.type || "Unknown"}</TableCell>
                    <TableCell>{event.reason || "Unknown"}</TableCell>
                    <TableCell className="max-w-md whitespace-normal">
                      {event.message || "None"}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {event.count ?? 0}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
