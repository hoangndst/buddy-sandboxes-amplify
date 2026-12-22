"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createParser } from "eventsource-parser"
import { BrainIcon, WrenchIcon } from "@phosphor-icons/react"

import { MarkdownContent } from "@/components/markdown-content"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CodeBlock, CodeBlockContent } from "@/components/ui/code-block"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace"
import {
  eventText,
  foldEvent,
  parseFrame,
  type EventData,
  type Frame,
} from "@/lib/execution-events"
import { coerceElicitationAnswers, elicitationFields } from "@/lib/elicitation"
import { Suggestion } from "@/components/ai-elements/suggestion"
import { StatusBadge } from "@/components/status-badge"

function useExecutionEvents(id: string, live: boolean) {
  const router = useRouter()
  const [rows, setRows] = useState<[string, Frame][]>([])
  const [status, setStatus] = useState("Loading activity…")
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let cursor = 0
    let failures = 0
    let timer: number | undefined
    let paint: number | undefined
    const entries = new Map<string, Frame>()

    async function read() {
      let ended = false
      try {
        const response = await fetch(
          `/api/buddy/executions/${encodeURIComponent(id)}/events?follow=${live}`,
          {
            signal: controller.signal,
            cache: "no-store",
            headers: {
              Accept: "text/event-stream",
              ...(cursor ? { "Last-Event-ID": String(cursor) } : {}),
            },
          }
        )
        if (!response.ok || !response.body) {
          if (response.status >= 500 || response.status === 429) {
            throw new Error("Activity unavailable")
          }
          setStatus("Activity unavailable")
          return
        }
        setStatus("")
        const parser = createParser({
          onEvent(event) {
            if (event.event === "end") {
              ended = true
              return
            }
            const frame = parseFrame(event.data)
            if (!frame || frame.seq <= cursor) return
            cursor = frame.seq
            failures = 0
            foldEvent(entries, frame)
            if (paint === undefined) {
              paint = requestAnimationFrame(() => {
                paint = undefined
                setRows([...entries])
              })
            }
          },
        })
        const reader = response.body
          .pipeThrough(new TextDecoderStream())
          .getReader()
        try {
          while (!ended) {
            const chunk = await reader.read()
            if (chunk.done) break
            parser.feed(chunk.value)
          }
        } finally {
          await reader.cancel().catch(() => undefined)
        }
        if (controller.signal.aborted) return
        if (ended || !live) {
          setStatus(entries.size ? "" : "No recorded activity")
          if (live) router.refresh()
          return
        }
      } catch {
        if (controller.signal.aborted) return
      }
      if (++failures > 5) {
        setStatus("Activity unavailable")
        return
      }
      setStatus("Reconnecting…")
      timer = window.setTimeout(
        () => void read(),
        Math.min(1000 * 2 ** failures, 15000)
      )
    }

    void read()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      if (paint !== undefined) cancelAnimationFrame(paint)
    }
  }, [id, live, router, attempt])

  return { rows, status, retry: () => setAttempt((value) => value + 1) }
}

function codeValue(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2)
}

function ApprovalRequest({
  executionId,
  request,
  onResolved,
}: {
  executionId: string
  request: EventData
  onResolved: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const fields = elicitationFields(request)
  const hasRequestId = Boolean(request.request_id?.trim())
  const approval = [
    "approval",
    "permission",
    "command",
    "command_execution",
    "file",
    "file_change",
  ].includes(request.kind ?? "")

  async function submit(decision?: "approve" | "deny") {
    if (!hasRequestId || busy) return
    const coerced = decision
      ? undefined
      : coerceElicitationAnswers(fields, answers)
    if (coerced?.error) {
      setError(coerced.error)
      return
    }
    setBusy(true)
    setError("")
    try {
      const response = await fetch(
        `/api/buddy/executions/${encodeURIComponent(executionId)}/input`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            request_id: request.request_id,
            ...(decision ? { decision } : { answers: coerced?.answers }),
            ...(message ? { message } : {}),
          }),
        }
      )
      if (response.status === 409) {
        setError("This request was already resolved or has expired.")
        return
      }
      if (response.status !== 202) throw new Error("Could not submit decision")
      onResolved()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not submit decision"
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-none border p-3">
      <p className="text-sm font-medium">
        {approval ? "Permission required" : "Input required"}
      </p>
      {typeof request.prompt === "string" ? (
        <p className="text-sm whitespace-pre-wrap text-muted-foreground">
          {request.prompt}
        </p>
      ) : null}
      {!approval && request.input !== undefined ? (
        <CodeBlock size="sm">
          <CodeBlockContent wrap>{codeValue(request.input)}</CodeBlockContent>
        </CodeBlock>
      ) : null}
      {!approval ? (
        <FieldGroup>
          {fields.map((field) => {
            const fieldId = `${request.request_id}-${field.key}`
            return (
              <Field key={field.key}>
                <FieldLabel htmlFor={fieldId}>
                  {field.label}
                  {field.required ? " *" : ""}
                </FieldLabel>
                {field.options.length ? (
                  <Select
                    value={answers[field.key] ?? ""}
                    onValueChange={(value) =>
                      setAnswers((current) => ({
                        ...current,
                        [field.key]: value ?? "",
                      }))
                    }
                    items={field.options.map(({ value, label }) => ({
                      value,
                      label,
                    }))}
                  >
                    <SelectTrigger id={fieldId} aria-label={field.label}>
                      <SelectValue placeholder="Choose an answer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {field.options.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                ) : field.type === "number" || field.type === "integer" ? (
                  <Input
                    id={fieldId}
                    type="number"
                    step={field.type === "integer" ? "1" : "any"}
                    value={answers[field.key] ?? ""}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                  />
                ) : (
                  <Textarea
                    id={fieldId}
                    value={answers[field.key] ?? ""}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                  />
                )}
                {field.description ? (
                  <p className="text-xs text-muted-foreground">
                    {field.description}
                  </p>
                ) : null}
              </Field>
            )
          })}
          <Field>
            <FieldLabel htmlFor={`${request.request_id}-message`}>
              Note (optional)
            </FieldLabel>
            <Input
              id={`${request.request_id}-message`}
              value={message}
              maxLength={1000}
              onChange={(event) => setMessage(event.target.value)}
            />
          </Field>
        </FieldGroup>
      ) : null}
      {approval ? (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !hasRequestId}
            onClick={() => void submit("deny")}
          >
            Deny
          </Button>
          <Button
            size="sm"
            disabled={busy || !hasRequestId}
            onClick={() => void submit("approve")}
          >
            Approve
          </Button>
        </div>
      ) : (
        <Button
          size="sm"
          disabled={busy || !hasRequestId}
          onClick={() => void submit()}
        >
          Submit
        </Button>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ExecutionActivity({
  id,
  live,
  inline = false,
  initialStatus,
  fallbackResponse,
  onSuggestion,
}: {
  id: string
  live: boolean
  inline?: boolean
  initialStatus?: string
  fallbackResponse?: string | null
  onSuggestion?: (text: string) => void
}) {
  const [resuming, setResuming] = useState(false)
  const { rows, status, retry } = useExecutionEvents(id, live || resuming)
  const hasMessages = rows.some(([, frame]) => frame.type === "message")
  const answered = new Set(
    rows
      .filter(([, frame]) => frame.type === "input_response")
      .map(([, frame]) => frame.data.request_id)
  )

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {!rows.length && initialStatus && !inline ? (
        <StatusBadge status={initialStatus} />
      ) : null}
      {inline && live && !rows.length ? (
        <TraceLine status="running">
          <TraceTitle>
            {initialStatus === "waking"
              ? "Waking sandbox…"
              : initialStatus === "starting"
                ? "Starting session…"
                : initialStatus === "verifying"
                  ? "Verifying…"
                  : "Thinking…"}
          </TraceTitle>
        </TraceLine>
      ) : null}
      {rows.map(([key, frame]) => {
        const { data, type } = frame
        if (type === "status") {
          const phase = data.phase ?? data.status
          if (
            inline &&
            ["running", "starting", "waking"].includes(String(phase))
          ) {
            return null
          }
          return <StatusBadge key={key} status={String(phase ?? "Unknown")} />
        }
        if (type === "suggestion" && data.text?.trim()) {
          return (
            <Suggestion
              key={key}
              className="self-start"
              onClick={() => onSuggestion?.(data.text!.trim())}
            >
              {data.text.trim()}
            </Suggestion>
          )
        }
        if (type === "message") {
          return (
            <MarkdownContent
              key={key}
              content={data.text ?? ""}
              className="mx-0 max-w-none"
            />
          )
        }
        if (type === "reasoning") {
          return (
            <Trace key={key}>
              <TraceCollapsible defaultOpen={live && !data.done}>
                <TraceCollapsibleTrigger>
                  <TraceLine
                    status={live && !data.done ? "running" : undefined}
                  >
                    <TraceIcon>
                      <BrainIcon />
                    </TraceIcon>
                    <TraceTitle>
                      {live && !data.done ? "Thinking…" : "Reasoning"}
                    </TraceTitle>
                  </TraceLine>
                </TraceCollapsibleTrigger>
                <TraceCollapsibleContent className="text-xs whitespace-pre-wrap text-muted-foreground">
                  {data.text ?? ""}
                </TraceCollapsibleContent>
              </TraceCollapsible>
            </Trace>
          )
        }
        if (type === "tool_call") {
          const toolStatus =
            data.is_error || data.error ? "Failed" : (data.status ?? "Running")
          return (
            <Trace key={key}>
              <TraceCollapsible defaultOpen={toolStatus === "running"}>
                <TraceCollapsibleTrigger>
                  <TraceLine
                    status={
                      toolStatus === "running"
                        ? "running"
                        : data.is_error
                          ? "error"
                          : undefined
                    }
                  >
                    <TraceIcon>
                      <WrenchIcon />
                    </TraceIcon>
                    <TraceTitle>{data.name ?? "Tool call"}</TraceTitle>
                    <span className="text-xs font-normal text-muted-foreground">
                      {toolStatus}
                    </span>
                  </TraceLine>
                </TraceCollapsibleTrigger>
                <TraceCollapsibleContent className="flex flex-col gap-2">
                  {data.input !== undefined ? (
                    <CodeBlock size="sm">
                      <CodeBlockContent wrap className="max-h-64">
                        {codeValue(data.input)}
                      </CodeBlockContent>
                    </CodeBlock>
                  ) : null}
                  {data.output !== undefined ? (
                    <CodeBlock size="sm">
                      <CodeBlockContent wrap className="max-h-64">
                        {eventText(data.output)}
                      </CodeBlockContent>
                    </CodeBlock>
                  ) : null}
                  {data.error ? (
                    <Alert variant="destructive">
                      <AlertTitle>{eventText(data.error)}</AlertTitle>
                    </Alert>
                  ) : null}
                </TraceCollapsibleContent>
              </TraceCollapsible>
            </Trace>
          )
        }
        if (type === "input_required") {
          if (answered.has(data.request_id)) return null
          return (
            <ApprovalRequest
              key={key}
              executionId={id}
              request={data}
              onResolved={() => setResuming(true)}
            />
          )
        }
        if (type === "plan" && data.entries?.length) {
          return (
            <ul
              key={key}
              className="space-y-1 border-l pl-3 text-sm text-muted-foreground"
            >
              {data.entries.map((entry, index) => (
                <li key={`${entry.content}-${index}`} className="flex gap-2">
                  <span aria-hidden="true">
                    {entry.status === "completed" ? "✓" : "·"}
                  </span>
                  {entry.content}
                </li>
              ))}
            </ul>
          )
        }
        if (type === "file_change") {
          const path = String(data.path ?? "Changed file")
          return (
            <Trace key={key}>
              <TraceCollapsible>
                <TraceCollapsibleTrigger>
                  <TraceLine>
                    <TraceTitle>{path}</TraceTitle>
                  </TraceLine>
                </TraceCollapsibleTrigger>
                {typeof data.diff === "string" ? (
                  <TraceCollapsibleContent>
                    <CodeBlock size="sm">
                      <CodeBlockContent wrap className="max-h-64">
                        {data.diff}
                      </CodeBlockContent>
                    </CodeBlock>
                  </TraceCollapsibleContent>
                ) : null}
              </TraceCollapsible>
            </Trace>
          )
        }
        if (type === "stack_trace") {
          return (
            <Trace key={key}>
              <TraceCollapsible defaultOpen>
                <TraceCollapsibleTrigger>
                  <TraceLine>
                    <TraceTitle>Stack trace</TraceTitle>
                  </TraceLine>
                </TraceCollapsibleTrigger>
                <TraceCollapsibleContent>
                  <CodeBlock size="sm">
                    <CodeBlockContent wrap className="max-h-64">
                      {eventText(data.text ?? data.stack ?? data.error ?? "")}
                    </CodeBlockContent>
                  </CodeBlock>
                </TraceCollapsibleContent>
              </TraceCollapsible>
            </Trace>
          )
        }
        if (type === "error" || type === "warning") {
          return (
            <Alert
              key={key}
              variant={type === "error" ? "destructive" : "default"}
            >
              <AlertTitle>
                {eventText(data.message ?? data.error ?? data.text ?? type)}
              </AlertTitle>
            </Alert>
          )
        }
        return null
      })}
      {!hasMessages && fallbackResponse ? (
        <MarkdownContent
          content={fallbackResponse}
          className="mx-0 max-w-none"
        />
      ) : null}
      {status ? (
        <div
          className="flex items-center gap-2 text-xs text-muted-foreground"
          role="status"
        >
          <span>{status}</span>
          {status === "Activity unavailable" ? (
            <Button variant="ghost" size="xs" onClick={retry}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
