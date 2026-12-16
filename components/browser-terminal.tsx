"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  ArrowClockwiseIcon,
  ArrowsInIcon,
  ArrowsOutIcon,
  MinusIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  TerminalWindowIcon,
} from "@phosphor-icons/react"
import { FitAddon } from "@xterm/addon-fit"
import { Terminal } from "@xterm/xterm"
import "@xterm/xterm/css/xterm.css"

import { buddyClient, buddyClientError } from "@/lib/buddy-client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "@/components/ui/toast"
import { cn } from "cn"

type TerminalStatus =
  "connecting" | "connected" | "disconnected" | "exited" | "unavailable"

const shells = [
  { value: "/bin/sh", label: "sh" },
  { value: "/bin/bash", label: "bash" },
  { value: "/bin/ash", label: "ash" },
  { value: "/bin/zsh", label: "zsh" },
]

const terminalFonts = {
  system: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  cascadia: '"Cascadia Code PL", "Cascadia Code", ui-monospace, monospace',
  menlo: "Menlo, Monaco, monospace",
  courier: '"Courier New", monospace',
} as const

const terminalFontLabels = {
  system: "System Monospace",
  cascadia: "Cascadia Code PL",
  menlo: "Menlo",
  courier: "Courier New",
} as const

type TerminalFont = keyof typeof terminalFonts

const fontItems = (Object.keys(terminalFonts) as TerminalFont[]).map(
  (value) => ({ value, label: terminalFontLabels[value] })
)

function isTerminalFont(value: string | null): value is TerminalFont {
  return fontItems.some((item) => item.value === value)
}

function cssColor(element: HTMLElement, name: string) {
  return getComputedStyle(element).getPropertyValue(name).trim()
}

function fitTerminal(fit: FitAddon) {
  try {
    fit.fit()
  } catch {
    // Host has no layout size yet.
  }
}

function sessionSocketUrl(
  origin: string,
  name: string,
  sessionId: string,
  ticket: string
) {
  const route = `/api/v1/sandboxes/${encodeURIComponent(name)}/sessions/${encodeURIComponent(sessionId)}/stream`
  const url = new URL(route, origin)
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
  url.searchParams.set("take_lease", "true")
  url.searchParams.set("ticket", ticket)
  return url
}

function statusVariantFor(status: TerminalStatus) {
  if (status === "connected") return "secondary" as const
  if (status === "disconnected") return "destructive" as const
  return "outline" as const
}

function statusLabel(status: TerminalStatus) {
  if (status === "disconnected") return "Connection lost"
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export function BrowserTerminal({
  name,
  wsOrigin,
  enabled,
  hostClassName = "h-96",
  sessionId,
  workingDir = "/workspace",
}: {
  name: string
  wsOrigin: string
  enabled: boolean
  hostClassName?: string
  sessionId?: string
  workingDir?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const socket = useRef<WebSocket | null>(null)
  const terminalRef = useRef<Terminal | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const fontOptions = useRef<{ size: number; family: string }>({
    size: 12,
    family: terminalFonts.system,
  })
  const { resolvedTheme } = useTheme()
  const router = useRouter()
  const [status, setStatus] = useState<TerminalStatus>("connecting")
  const [attempt, setAttempt] = useState(0)
  const [command, setCommand] = useState("/bin/sh")
  const [starting, setStarting] = useState(false)
  const [fontSize, setFontSize] = useState(12)
  const [font, setFont] = useState<TerminalFont>("system")
  const [fullscreen, setFullscreen] = useState(false)
  const connect = useCallback(() => setAttempt((value) => value + 1), [])

  async function startSession() {
    setStarting(true)
    try {
      const response = await buddyClient(
        `sandboxes/${encodeURIComponent(name)}/sessions`,
        {
          method: "POST",
          body: JSON.stringify({
            command: [command],
            workingDir,
            tty: true,
          }),
        }
      )
      if (!response.ok) throw new Error(await buddyClientError(response))
      const session = (await response.json()) as { id?: string }
      if (!session.id) {
        throw new Error("The API did not return a terminal session ID")
      }
      router.replace(
        `/sandboxes/${encodeURIComponent(name)}/sessions/${encodeURIComponent(session.id)}`
      )
    } catch (error) {
      toast.add({
        title: "Could not start terminal",
        description: error instanceof Error ? error.message : undefined,
        type: "error",
      })
      setStarting(false)
    }
  }

  useEffect(() => {
    if (!enabled || !sessionId || !host.current) return
    const activeSessionId = sessionId
    const element = host.current

    let disposed = false
    const background = cssColor(element, "--background")
    const foreground = cssColor(element, "--foreground")
    const terminal = new Terminal({
      convertEol: true,
      cursorBlink: false,
      fontFamily: fontOptions.current.family,
      fontSize: fontOptions.current.size,
      letterSpacing: 0,
      lineHeight: 1.15,
      theme: { background, foreground, cursor: foreground },
    })
    terminalRef.current = terminal
    const fit = new FitAddon()
    fitRef.current = fit
    terminal.loadAddon(fit)
    terminal.open(element)
    terminal.element
      ?.querySelector<HTMLElement>(".xterm-viewport")
      ?.style.setProperty("background-color", background, "important")
    terminal.element?.style.setProperty("padding", "8px 8px 20px")
    fitTerminal(fit)
    setStatus("connecting")

    const sendResize = () => {
      const ws = socket.current
      if (ws?.readyState !== WebSocket.OPEN) return
      const data = new TextEncoder().encode(
        JSON.stringify({ cols: terminal.cols, rows: terminal.rows })
      )
      const frame = new Uint8Array(data.length + 1)
      frame[0] = 4
      frame.set(data, 1)
      ws.send(frame)
    }
    const resizeObserver = new ResizeObserver(() => {
      fitTerminal(fit)
      sendResize()
    })
    resizeObserver.observe(element)
    const input = terminal.onData((data) => {
      const ws = socket.current
      if (ws?.readyState !== WebSocket.OPEN) return
      const bytes = new TextEncoder().encode(data)
      const frame = new Uint8Array(bytes.length + 1)
      frame[0] = 0
      frame.set(bytes, 1)
      ws.send(frame)
    })
    const resized = terminal.onResize(sendResize)

    async function start() {
      try {
        const response = await buddyClient("ws-tickets", {
          method: "POST",
          body: JSON.stringify({
            purpose: "session-stream",
            targetId: `${name}/${activeSessionId}|lease=1|mode=rw|follow=1`,
          }),
        })
        if (!response.ok) throw new Error(await buddyClientError(response))
        const payload = (await response.json()) as { ticket?: string }
        if (!payload.ticket) {
          throw new Error("The API did not return a terminal ticket")
        }
        if (disposed) return

        const ws = new WebSocket(
          sessionSocketUrl(wsOrigin, name, activeSessionId, payload.ticket)
        )
        socket.current = ws
        ws.binaryType = "arraybuffer"
        ws.onopen = () => {
          setStatus("connected")
          terminal.focus()
          fitTerminal(fit)
          sendResize()
        }
        ws.onmessage = (event: MessageEvent<ArrayBuffer>) => {
          if (!(event.data instanceof ArrayBuffer)) return
          const bytes = new Uint8Array(event.data)
          if (bytes.length < 1) return
          if (bytes[0] === 1 || bytes[0] === 2)
            terminal.write(bytes.subarray(1))
          if (bytes[0] === 3) {
            try {
              const exit = JSON.parse(
                new TextDecoder().decode(bytes.subarray(1))
              ) as { exitCode?: number }
              toast.add({
                title: `Shell exited with code ${exit.exitCode ?? "unknown"}`,
                type: "info",
              })
            } catch {
              toast.add({ title: "Shell exited", type: "info" })
            }
            setStatus("exited")
          }
        }
        ws.onerror = () =>
          toast.add({
            title: "Terminal connection failed",
            description: "Check the API's allowed origins and try again.",
            type: "error",
          })
        ws.onclose = () => {
          if (!disposed) {
            setStatus((current) =>
              current === "exited" ? current : "disconnected"
            )
          }
        }
      } catch (error) {
        if (!disposed) {
          setStatus("disconnected")
          toast.add({
            title: "Could not connect to the terminal",
            description: error instanceof Error ? error.message : undefined,
            type: "error",
          })
        }
      }
    }
    void start()

    return () => {
      disposed = true
      resizeObserver.disconnect()
      input.dispose()
      resized.dispose()
      socket.current?.close()
      socket.current = null
      terminalRef.current = null
      fitRef.current = null
      terminal.dispose()
    }
  }, [attempt, enabled, name, sessionId, wsOrigin])

  useEffect(() => {
    fontOptions.current = { size: fontSize, family: terminalFonts[font] }
    const terminal = terminalRef.current
    if (!terminal) return
    terminal.options.fontSize = fontSize
    terminal.options.fontFamily = terminalFonts[font]
    if (fitRef.current) fitTerminal(fitRef.current)
  }, [font, fontSize])

  useEffect(() => {
    const updateFullscreen = () =>
      setFullscreen(document.fullscreenElement === frame.current)
    document.addEventListener("fullscreenchange", updateFullscreen)
    return () =>
      document.removeEventListener("fullscreenchange", updateFullscreen)
  }, [])

  async function toggleFullscreen() {
    const element = frame.current
    if (!element) return
    try {
      if (document.fullscreenElement === element)
        await document.exitFullscreen()
      else await element.requestFullscreen()
    } catch {
      toast.add({ title: "Could not change full-screen mode", type: "error" })
    }
  }

  useEffect(() => {
    const element = host.current
    const terminal = terminalRef.current
    if (!element || !terminal) return
    const background = cssColor(element, "--background")
    const foreground = cssColor(element, "--foreground")
    terminal.options.theme = { background, foreground, cursor: foreground }
    terminal.element
      ?.querySelector<HTMLElement>(".xterm-viewport")
      ?.style.setProperty("background-color", background, "important")
  }, [resolvedTheme])

  if (!enabled) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Sandbox is not running</EmptyTitle>
          <EmptyDescription>
            Resume it before opening a terminal.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (!sessionId) {
    return (
      <div className="flex min-h-0 flex-1 items-start justify-center pt-8">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Start terminal</CardTitle>
            <CardDescription>
              Choose a shell available in this sandbox image.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Field>
              <FieldLabel htmlFor="terminal-shell">Shell</FieldLabel>
              <Select
                items={shells}
                value={command}
                onValueChange={(value) => {
                  if (value) setCommand(value)
                }}
              >
                <SelectTrigger id="terminal-shell" className="w-full">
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
                The selected shell must be installed in the container image.
              </FieldDescription>
            </Field>
          </CardContent>
          <CardFooter>
            <Button disabled={starting} onClick={() => void startSession()}>
              {starting ? "Starting…" : "Connect"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div
      ref={frame}
      className={cn(
        "flex min-h-0 flex-1 flex-col",
        fullscreen && "bg-background p-3"
      )}
    >
      <Card className="flex min-h-0 flex-1 flex-col">
        <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge variant={statusVariantFor(status)}>
                {statusLabel(status)}
              </Badge>
              <span className="font-mono text-xs text-muted-foreground">
                {sessionId}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      size="icon-xs"
                      variant="outline"
                      aria-label="Terminal settings"
                      title="Terminal settings"
                    />
                  }
                >
                  <SlidersHorizontalIcon aria-hidden="true" />
                </PopoverTrigger>
                <PopoverContent align="end" className="w-60">
                  <Field>
                    <FieldLabel htmlFor="terminal-font">Font family</FieldLabel>
                    <Select
                      items={fontItems}
                      value={font}
                      onValueChange={(value) => {
                        if (isTerminalFont(value)) setFont(value)
                      }}
                    >
                      <SelectTrigger
                        id="terminal-font"
                        size="sm"
                        className="w-full"
                      >
                        <SelectValue
                          style={{ fontFamily: terminalFonts[font] }}
                        >
                          {terminalFontLabels[font]}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {fontItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            <span
                              style={{ fontFamily: terminalFonts[item.value] }}
                            >
                              {item.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium">Font size</span>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon-xs"
                        variant="outline"
                        aria-label="Decrease terminal font size"
                        disabled={fontSize <= 10}
                        onClick={() =>
                          setFontSize((size) => Math.max(10, size - 2))
                        }
                      >
                        <MinusIcon aria-hidden="true" />
                      </Button>
                      <span
                        aria-live="polite"
                        className="min-w-8 text-center tabular-nums"
                      >
                        {fontSize}px
                      </span>
                      <Button
                        size="icon-xs"
                        variant="outline"
                        aria-label="Increase terminal font size"
                        disabled={fontSize >= 24}
                        onClick={() =>
                          setFontSize((size) => Math.min(24, size + 2))
                        }
                      >
                        <PlusIcon aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
              <Button
                size="icon-xs"
                variant="outline"
                aria-label="Change shell"
                title="Change shell"
                onClick={() =>
                  router.push(`/sandboxes/${encodeURIComponent(name)}/terminal`)
                }
              >
                <TerminalWindowIcon aria-hidden="true" />
              </Button>
              <Button
                size="icon-xs"
                variant="outline"
                aria-label="Reconnect"
                title="Reconnect"
                onClick={connect}
                disabled={status === "connecting"}
              >
                <ArrowClockwiseIcon aria-hidden="true" />
              </Button>
              <Button
                size="icon-xs"
                variant="outline"
                aria-label={
                  fullscreen ? "Exit full screen" : "Enter full screen"
                }
                title={fullscreen ? "Exit full screen" : "Enter full screen"}
                onClick={() => void toggleFullscreen()}
              >
                {fullscreen ? (
                  <ArrowsInIcon aria-hidden="true" />
                ) : (
                  <ArrowsOutIcon aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
          <div
            ref={host}
            aria-label={`Terminal for ${name}`}
            className={cn(
              hostClassName,
              "w-full min-w-0 overflow-hidden bg-background font-mono"
            )}
          />
        </CardContent>
      </Card>
    </div>
  )
}
