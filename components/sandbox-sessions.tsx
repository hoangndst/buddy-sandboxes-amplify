"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"

import { buddyClient, buddyClientError } from "@/lib/buddy-client"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { statusVariant } from "@/lib/status"

type Session = {
  id: string
  command?: string[] | null
  workingDir?: string
  state?: string
  exitCode?: number
  createdAt?: string
}

const shells = [
  { value: "/bin/sh", label: "sh" },
  { value: "/bin/bash", label: "bash" },
  { value: "/bin/ash", label: "ash" },
  { value: "/bin/zsh", label: "zsh" },
  { value: "custom", label: "Other command" },
]

export function SandboxSessions({
  name,
  enabled,
  workingDir: defaultWorkingDir,
  active,
}: {
  name: string
  enabled: boolean
  workingDir: string
  active: boolean
}) {
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [error, setError] = useState("")
  const [shell, setShell] = useState("/bin/sh")
  const [command, setCommand] = useState("")
  const [args, setArgs] = useState("")
  const [workingDir, setWorkingDir] = useState(defaultWorkingDir)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [stopId, setStopId] = useState("")

  const refresh = useCallback(async () => {
    const response = await buddyClient(
      `sandboxes/${encodeURIComponent(name)}/sessions`
    )
    if (!response.ok) {
      const message = await buddyClientError(response)
      setSessions(null)
      setError(message)
      return
    }
    const body = (await response.json()) as { sessions?: Session[] | null }
    setError("")
    setSessions(body.sessions ?? [])
  }, [name])

  useEffect(() => {
    if (!active) return
    const timer = window.setTimeout(() => {
      void refresh()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [active, refresh])

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const executable = shell === "custom" ? command.trim() : shell
    if (!executable) return
    const argv = [
      executable,
      ...args
        .split("\n")
        .map((part) => part.trim())
        .filter(Boolean),
    ]
    setBusy(true)
    try {
      const response = await buddyClient(
        `sandboxes/${encodeURIComponent(name)}/sessions`,
        {
          method: "POST",
          body: JSON.stringify({ command: argv, workingDir, tty: true }),
        }
      )
      if (!response.ok) throw new Error(await buddyClientError(response))
      setOpen(false)
      setArgs("")
      toast.add({ title: "Process started", type: "success" })
      await refresh()
    } catch (cause) {
      toast.add({
        title: "Could not start process",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  async function stop(id: string) {
    setBusy(true)
    try {
      const response = await buddyClient(
        `sandboxes/${encodeURIComponent(name)}/sessions/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      )
      if (!response.ok) throw new Error(await buddyClientError(response))
      toast.add({ title: "Process stopped", type: "success" })
      await refresh()
    } catch (cause) {
      toast.add({
        title: "Could not stop process",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button disabled={!enabled} onClick={() => setOpen(true)}>
          Start process
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start a process</DialogTitle>
            <DialogDescription>
              Choose a shell or enter another executable.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={create}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="session-shell">Shell</FieldLabel>
                <Select
                  items={shells}
                  value={shell}
                  onValueChange={(value) => {
                    if (value) setShell(value)
                  }}
                >
                  <SelectTrigger id="session-shell" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {shells.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldDescription>
                  A terminal is enabled for interactive commands.
                </FieldDescription>
              </Field>
              {shell === "custom" ? (
                <Field>
                  <FieldLabel htmlFor="session-command">Executable</FieldLabel>
                  <Input
                    id="session-command"
                    value={command}
                    onChange={(event) => setCommand(event.target.value)}
                    placeholder="/usr/bin/python3"
                    required
                    disabled={!enabled}
                  />
                </Field>
              ) : null}
              <Field>
                <FieldLabel htmlFor="session-args">Arguments</FieldLabel>
                <Textarea
                  id="session-args"
                  value={args}
                  onChange={(event) => setArgs(event.target.value)}
                  placeholder="One argument per line"
                  rows={4}
                  disabled={!enabled}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="session-directory">
                  Working directory
                </FieldLabel>
                <Input
                  id="session-directory"
                  value={workingDir}
                  onChange={(event) => setWorkingDir(event.target.value)}
                  required
                  disabled={!enabled}
                />
              </Field>
              <Button
                type="submit"
                disabled={!enabled || busy}
                className="self-start"
              >
                {busy ? "Starting…" : "Start session"}
              </Button>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
      <Card>
        <CardHeader>
          <CardTitle>Process sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {!enabled ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Sandbox is not running</EmptyTitle>
                <EmptyDescription>
                  Start the sandbox before running a process.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : error ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Sessions unavailable</EmptyTitle>
                <EmptyDescription>{error}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : !sessions ? (
            <p className="text-sm text-muted-foreground">Loading sessions.</p>
          ) : sessions.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No process sessions</EmptyTitle>
                <EmptyDescription>
                  Start a command to see it here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Command</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell>
                      <span className="block max-w-96 truncate font-mono text-xs">
                        {(session.command ?? []).join(" ") || session.id}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {session.workingDir || "None"} ({session.id})
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusVariant(session.state)}>
                          {session.state || "Unknown"}
                        </Badge>
                        {session.exitCode !== undefined ? (
                          <span className="text-xs text-muted-foreground">
                            Exit {session.exitCode}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {session.createdAt
                        ? new Date(session.createdAt).toLocaleString()
                        : "Unknown"}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          nativeButton={false}
                          size="sm"
                          variant="outline"
                          render={
                            <Link
                              href={`/sandboxes/${encodeURIComponent(name)}/sessions/${encodeURIComponent(session.id)}`}
                            />
                          }
                        >
                          Open stream
                        </Button>
                        {session.state === "running" ||
                        session.state === "pending" ? (
                          <AlertDialog
                            open={stopId === session.id}
                            onOpenChange={(next) =>
                              setStopId(next ? session.id : "")
                            }
                          >
                            <AlertDialogTrigger
                              render={
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={busy}
                                />
                              }
                            >
                              Stop
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Stop this process?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This ends the session in {name}.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  variant="destructive"
                                  disabled={busy}
                                  onClick={() => {
                                    setStopId("")
                                    void stop(session.id)
                                  }}
                                >
                                  Stop process
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
