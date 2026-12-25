"use client"

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { FolderOpenIcon } from "@phosphor-icons/react"

import { ThreadChat, type ThreadTurn } from "@/components/thread-chat"
import { Button } from "@/components/ui/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { WorkspaceExplorer } from "@/components/workspace-explorer"
import { isActiveStatus } from "@/lib/status"

function subscribeDesktopMedia(callback: () => void) {
  const media = window.matchMedia("(min-width: 1024px)")
  media.addEventListener("change", callback)
  return () => media.removeEventListener("change", callback)
}

function getDesktopSnapshot() {
  return window.matchMedia("(min-width: 1024px)").matches
}

function getServerDesktopSnapshot() {
  return true
}

export function ThreadTranscript({
  threadId,
  agentName,
  archived,
  turns,
  header,
  details,
  sandboxName,
  warmState,
  workspaceLabel,
}: {
  threadId: string
  agentName?: string | null
  archived: boolean
  turns: ThreadTurn[]
  header: ReactNode
  details: ReactNode
  sandboxName?: string
  warmState?: string | null
  workspaceLabel: string
}) {
  const router = useRouter()
  const [filesOpen, setFilesOpen] = useState(false)
  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    getServerDesktopSnapshot
  )
  const running = turns.some(
    (turn) =>
      !turn.completedAt && isActiveStatus(turn.executionStatus || turn.status)
  )
  const warmActive =
    !archived &&
    ["waking", "running_turn", "idle_warm", "suspending"].includes(
      (warmState ?? "").toLowerCase()
    )

  useEffect(() => {
    if (!running && !warmActive) return
    const timer = setInterval(() => router.refresh(), running ? 3000 : 30000)
    return () => clearInterval(timer)
  }, [running, warmActive, router])

  const chat = (
    <ThreadChat
      threadId={threadId}
      agentName={agentName}
      archived={archived}
      turns={turns}
      header={header}
      details={details}
      headerActions={
        <Button
          type="button"
          variant={filesOpen ? "secondary" : "outline"}
          size="sm"
          className="shrink-0"
          aria-label="Workspace files"
          aria-pressed={filesOpen}
          onClick={() => setFilesOpen((open) => !open)}
        >
          <FolderOpenIcon data-icon="inline-start" aria-hidden="true" />
          <span className="hidden sm:inline">Files</span>
        </Button>
      }
    />
  )

  return (
    <>
      <ResizablePanelGroup
        orientation="horizontal"
        className="h-full min-h-0 flex-1"
      >
        <ResizablePanel id="thread-chat" minSize="35%">
          <div
            className={
              filesOpen && isDesktop
                ? "h-full min-h-0 min-w-0 pr-4"
                : "h-full min-h-0 min-w-0"
            }
          >
            {chat}
          </div>
        </ResizablePanel>
        {filesOpen && isDesktop ? (
          <>
            <ResizableHandle />
            <ResizablePanel
              id="workspace-explorer"
              defaultSize="42%"
              minSize="22%"
            >
              <WorkspaceExplorer
                key={`${threadId}:${sandboxName ?? ""}`}
                sandboxName={sandboxName}
                warmState={warmState ?? undefined}
                workspaceLabel={workspaceLabel}
                onClose={() => setFilesOpen(false)}
              />
            </ResizablePanel>
          </>
        ) : null}
      </ResizablePanelGroup>
      {!isDesktop ? (
        <Sheet open={filesOpen} onOpenChange={setFilesOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="inset-0 w-full max-w-none rounded-none border-0 p-0 data-[side=bottom]:inset-0 data-[side=bottom]:h-dvh data-[side=bottom]:border-t-0 sm:max-w-none"
          >
            <SheetTitle className="sr-only">Workspace files</SheetTitle>
            <WorkspaceExplorer
              key={`${threadId}:${sandboxName ?? ""}:mobile`}
              sandboxName={sandboxName}
              warmState={warmState ?? undefined}
              workspaceLabel={workspaceLabel}
              mobile
              onClose={() => setFilesOpen(false)}
            />
          </SheetContent>
        </Sheet>
      ) : null}
    </>
  )
}
