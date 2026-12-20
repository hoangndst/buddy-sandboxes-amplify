"use client"

import Link from "next/link"
import {
  ArrowSquareOutIcon,
  ArrowUpIcon,
  ChatCircleDotsIcon,
  CheckCircleIcon,
  CheckIcon,
  CopyIcon,
  InfoIcon,
  XCircleIcon,
} from "@phosphor-icons/react"
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"

import { replyToThread } from "@/app/actions/resources"
import { ExecutionActivity } from "@/components/execution-activity"
import { MarkdownContent } from "@/components/markdown-content"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Marker, MarkerContent } from "@/components/ui/marker"
import { Message, MessageContent, MessageFooter } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Trace, TraceLine, TraceTitle } from "@/components/ui/trace"
import { cn } from "cn"

const chatColumn = "mx-auto w-full max-w-3xl px-1 sm:px-0 lg:max-w-4xl"

export type ThreadTurn = {
  taskId: string
  executionId?: string | null
  prompt: string
  response?: string | null
  status: string
  createdAt?: string | null
  completedAt?: string | null
}

const emptySuggestions = [
  "Summarize what we have done so far",
  "What should I try next?",
  "Continue from the last failure",
  "List open risks in this thread",
]

function MessageAction({
  label,
  children,
  ...props
}: ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  )
}

function CopyMessageAction({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timeout = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timeout)
  }, [copied])

  return (
    <MessageAction
      label={copied ? "Copied" : "Copy"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
        } catch {
          toast.add({ title: "Could not copy", type: "error" })
        }
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </MessageAction>
  )
}

function ThreadComposer({
  threadId,
  draft,
  onDraftChange,
}: {
  threadId: string
  draft: string
  onDraftChange: (value: string) => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const wasPending = useRef(false)
  const [state, action, pending] = useActionState(replyToThread, null)
  const canSend = draft.trim().length > 0 && !pending

  useEffect(() => {
    if (pending) {
      wasPending.current = true
      return
    }
    if (!wasPending.current) return
    wasPending.current = false
    if (state?.error) {
      toast.add({ title: state.error, type: "error" })
      return
    }
    onDraftChange("")
  }, [pending, state, onDraftChange])

  return (
    <form ref={formRef} action={action} className="w-full" id="thread-composer">
      <input type="hidden" name="threadId" value={threadId} />
      <InputGroup>
        <InputGroupTextarea
          id="thread-prompt"
          name="prompt"
          required
          rows={1}
          maxLength={20000}
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          placeholder="Next message"
          disabled={pending}
          aria-label="Next message"
          className="min-h-12 p-3"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              if (canSend) formRef.current?.requestSubmit()
            }
          }}
        />
        <InputGroupAddon align="block-end" className="p-2">
          {state?.error ? (
            <Alert variant="destructive" className="mr-auto max-w-sm">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}
          <InputGroupButton
            type="submit"
            variant="default"
            size="icon-sm"
            disabled={!canSend}
            className="ml-auto"
            aria-label={pending ? "Sending" : "Send"}
          >
            {pending ? <Spinner /> : <ArrowUpIcon />}
            <span className="sr-only">{pending ? "Sending" : "Send"}</span>
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  )
}

function turnTraceStatus(status: string) {
  const normalized = status.toLowerCase()
  if (
    normalized === "running" ||
    normalized === "active" ||
    normalized === "pending" ||
    normalized === "queued" ||
    normalized === "starting"
  ) {
    return "running" as const
  }
  if (
    normalized === "failed" ||
    normalized === "error" ||
    normalized === "cancelled" ||
    normalized === "canceled"
  ) {
    return "error" as const
  }
  return undefined
}

function TurnTraceStatusIcon({ status }: { status: string }) {
  const line = turnTraceStatus(status)
  if (line === "running") return null
  if (line === "error") {
    return (
      <XCircleIcon
        className="size-3.5 shrink-0 text-destructive"
        aria-label="Failed"
      />
    )
  }
  const normalized = status.toLowerCase()
  if (
    normalized === "succeeded" ||
    normalized === "success" ||
    normalized === "completed"
  ) {
    return (
      <CheckCircleIcon
        className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
        aria-label="Succeeded"
      />
    )
  }
  return null
}

export function ThreadChat({
  threadId,
  agentName,
  archived,
  turns,
  details,
  header,
}: {
  threadId: string
  agentName?: string | null
  archived: boolean
  turns: ThreadTurn[]
  details: ReactNode
  header: ReactNode
}) {
  const [draft, setDraft] = useState("")
  const assistant = agentName?.trim() || "Assistant"
  const busyTurn = turns.find((turn) => {
    const status = turn.status.toLowerCase()
    return (
      !turn.response &&
      (status === "running" ||
        status === "pending" ||
        status === "queued" ||
        status === "starting")
    )
  })

  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="end">
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
        <div
          className={cn(
            chatColumn,
            "flex shrink-0 items-center justify-between gap-3 border-b pb-3"
          )}
        >
          <div className="min-w-0 flex-1">{header}</div>
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  aria-label="Thread details"
                />
              }
            >
              <InfoIcon data-icon="inline-start" aria-hidden="true" />
              Details
            </SheetTrigger>
            <SheetContent className="w-[min(24rem,calc(100vw-1rem))] max-w-none overflow-y-auto p-0 sm:max-w-none">
              <SheetHeader className="border-b">
                <SheetTitle>Thread details</SheetTitle>
                <SheetDescription>
                  Rename, metadata, and thread actions.
                </SheetDescription>
              </SheetHeader>
              <div className="p-4">{details}</div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {turns.length === 0 ? (
            <Empty className="h-full border-0">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ChatCircleDotsIcon />
                </EmptyMedia>
                <EmptyTitle>
                  {archived ? "No turns recorded" : "Start the thread"}
                </EmptyTitle>
                <EmptyDescription>
                  {archived
                    ? "This archived thread has no recorded messages."
                    : "Send a message, or pick a suggestion below."}
                </EmptyDescription>
              </EmptyHeader>
              {archived ? null : (
                <div
                  className={cn(
                    chatColumn,
                    "flex scroll-fade-x scrollbar-none gap-2 overflow-x-auto overscroll-x-contain"
                  )}
                >
                  {emptySuggestions.map((suggestion) => (
                    <Button
                      key={suggestion}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() => setDraft(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              )}
            </Empty>
          ) : (
            <MessageScroller className="h-full min-h-0">
              <MessageScrollerViewport className="h-full">
                <MessageScrollerContent
                  aria-busy={Boolean(busyTurn)}
                  className={cn(chatColumn, "gap-6 py-4")}
                >
                  {turns.map((turn, index) => (
                    <MessageScrollerItem
                      key={`${turn.taskId}-${index}`}
                      messageId={turn.taskId}
                      scrollAnchor={index === turns.length - 1}
                      className="flex flex-col gap-4"
                    >
                      {index > 0 ? (
                        <Marker variant="separator">
                          <MarkerContent>Turn {index + 1}</MarkerContent>
                        </Marker>
                      ) : null}

                      <Message align="end">
                        <MessageContent className="max-w-[min(100%,36rem)] gap-2">
                          <Bubble align="end" variant="muted">
                            <BubbleContent>
                              <MarkdownContent
                                content={turn.prompt}
                                className="mx-0 max-w-none"
                              />
                            </BubbleContent>
                          </Bubble>
                          <MessageFooter className="opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within/message:opacity-100 sm:group-hover/message:opacity-100">
                            <CopyMessageAction text={turn.prompt} />
                          </MessageFooter>
                        </MessageContent>
                      </Message>

                      <Message>
                        <MessageContent className="gap-3">
                          <Trace>
                            <TraceLine status={turnTraceStatus(turn.status)}>
                              <TraceTitle>
                                Turn {index + 1}
                                <span className="font-normal text-muted-foreground">
                                  {" "}
                                  {assistant}
                                </span>
                              </TraceTitle>
                              <TurnTraceStatusIcon status={turn.status} />
                            </TraceLine>
                            <TraceLine>
                              <Button
                                nativeButton={false}
                                variant="ghost"
                                size="xs"
                                className="h-auto px-0 text-muted-foreground hover:text-foreground"
                                render={
                                  <Link
                                    href={`/tasks/${encodeURIComponent(turn.taskId)}`}
                                  />
                                }
                              >
                                <ArrowSquareOutIcon data-icon="inline-start" />
                                Open task
                              </Button>
                            </TraceLine>
                          </Trace>

                          {turn.executionId ? (
                            <>
                              <ExecutionActivity
                                key={turn.executionId}
                                id={turn.executionId}
                                live={
                                  !turn.completedAt &&
                                  turnTraceStatus(turn.status) === "running"
                                }
                                fallbackResponse={turn.response}
                              />
                              {turn.response ? (
                                <MessageFooter className="px-0 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within/message:opacity-100 sm:group-hover/message:opacity-100">
                                  <CopyMessageAction text={turn.response} />
                                </MessageFooter>
                              ) : null}
                            </>
                          ) : turn.response ? (
                            <>
                              <MarkdownContent
                                content={turn.response}
                                className="mx-0 max-w-none"
                              />
                              <MessageFooter className="px-0 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within/message:opacity-100 sm:group-hover/message:opacity-100">
                                <CopyMessageAction text={turn.response} />
                              </MessageFooter>
                            </>
                          ) : (
                            <Marker role="status">
                              <MarkerContent className="inline-flex items-center gap-2">
                                {turnTraceStatus(turn.status) === "running" ? (
                                  <>
                                    <Spinner />
                                    {assistant} is working…
                                  </>
                                ) : (
                                  <>No response</>
                                )}
                              </MarkerContent>
                            </Marker>
                          )}
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  ))}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          )}
        </div>

        {archived ? null : (
          <div
            className={cn(
              chatColumn,
              "flex shrink-0 flex-col gap-2 border-t pt-4"
            )}
          >
            {turns.length > 0 ? (
              <div className="flex scroll-fade-x scrollbar-none gap-2 overflow-x-auto overscroll-x-contain">
                {emptySuggestions.slice(0, 3).map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => setDraft(suggestion)}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            ) : null}
            <ThreadComposer
              threadId={threadId}
              draft={draft}
              onDraftChange={setDraft}
            />
          </div>
        )}
      </div>
    </MessageScrollerProvider>
  )
}
