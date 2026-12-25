"use client"

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CaretDownIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
  FileIcon,
  FolderIcon,
  MagnifyingGlassIcon,
  SidebarSimpleIcon,
  XIcon,
} from "@phosphor-icons/react"

import { TextSkeleton } from "@/components/loading-content"
import { MarkdownContent } from "@/components/markdown-content"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockLine,
} from "@/components/ui/code-block"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useHighlightedCode } from "@/hooks/use-highlighted-code"
import { buddyClient, buddyClientError } from "@/lib/buddy-client"
import { cn } from "cn"

type FileEntry = {
  name: string
  path: string
  type: "file" | "dir" | "symlink"
  size: number
  mode: string
  modTime: string
  isSymlink?: boolean
}

type ListFilesResponse = {
  path: string
  entries: FileEntry[]
  truncated?: boolean
}
type DirectoryState = {
  entries: FileEntry[]
  truncated: boolean
  loading: boolean
  error?: string
}
type ReadFileResponse = {
  path: string
  size: number
  mimeType: string
  isBinary: boolean
  truncated?: boolean
  content?: string
}

const SLEEPING_STATES = new Set(["idle_cold", "suspended", "sleeping", "none"])

function isMarkdownFile(name: string) {
  return /\.(md|mdx|markdown)$/i.test(name.trim())
}

function codeLanguage(name: string) {
  const basename = name.split("/").pop()?.toLowerCase() ?? ""
  if (basename === "dockerfile") return "docker"
  const extension = basename.split(".").pop() ?? ""
  const languages: Record<string, string> = {
    bash: "bash",
    css: "css",
    go: "go",
    html: "html",
    js: "javascript",
    json: "json",
    md: "markdown",
    py: "python",
    rs: "rust",
    sh: "bash",
    sql: "sql",
    ts: "typescript",
    tsx: "tsx",
    yaml: "yaml",
    yml: "yaml",
  }
  return languages[extension] ?? "text"
}

function formatSize(size: number) {
  if (size < 1024) return `${size} B`
  const units = ["KB", "MB", "GB", "TB"]
  let value = size / 1024
  let unit = units[0]
  for (let index = 1; value >= 1024 && index < units.length; index += 1) {
    value /= 1024
    unit = units[index]
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${unit}`
}

export function WorkspaceExplorer({
  sandboxName,
  warmState,
  workspaceLabel = "workspace",
  rootPath,
  mobile = false,
  onClose,
}: {
  sandboxName?: string
  warmState?: string
  workspaceLabel?: string
  rootPath?: string
  mobile?: boolean
  onClose?: () => void
}) {
  const [directories, setDirectories] = useState<
    Record<string, DirectoryState>
  >({})
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(["."]))
  const [selected, setSelected] = useState<FileEntry | null>(null)
  const [previewState, setPreviewState] = useState<{
    key: string
    value?: ReadFileResponse
    error?: string
  } | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [rootExpanded, setRootExpanded] = useState(true)
  const [mobileView, setMobileView] = useState<"tree" | "viewer">("tree")
  const [searchOpen, setSearchOpen] = useState(false)
  const [filterText, setFilterText] = useState("")
  const [markdownMode, setMarkdownMode] = useState<"preview" | "raw">("preview")
  const searchInputRef = useRef<HTMLInputElement>(null)

  const resolvedSandbox = sandboxName?.trim() || ""
  const sandboxPath = resolvedSandbox
    ? `sandboxes/${encodeURIComponent(resolvedSandbox)}/files`
    : ""
  const normalizedWarmState = (warmState ?? "").trim().toLowerCase()
  const displayRoot = (rootPath ?? "/workspace").replace(/\/+$/, "") || "/"
  const sleeping = !resolvedSandbox || SLEEPING_STATES.has(normalizedWarmState)
  const root = directories["."]
  const loadingRoot = !sleeping && !root
  const previewKey = selected
    ? `${resolvedSandbox}:${selected.path}:${refreshKey}`
    : ""
  const currentPreview = previewState?.key === previewKey ? previewState : null
  const preview = currentPreview?.value ?? null
  const previewError = currentPreview?.error ?? ""
  const previewLoading =
    !sleeping && selected?.type === "file" && !currentPreview
  const isMarkdown = selected?.type === "file" && isMarkdownFile(selected.name)
  const highlightedLines = useHighlightedCode(
    preview?.content ?? "",
    codeLanguage(selected?.name ?? "")
  )
  const showingMobileViewer = mobile && mobileView === "viewer" && selected

  const loadDirectory = useCallback(
    async (path: string) => {
      if (!sandboxPath) return
      setDirectories((current) => ({
        ...current,
        [path]: {
          entries: current[path]?.entries ?? [],
          truncated: current[path]?.truncated ?? false,
          loading: true,
        },
      }))
      try {
        const params = new URLSearchParams({ path })
        const response = await buddyClient(`${sandboxPath}?${params}`, {
          cache: "no-store",
        })
        if (!response.ok) throw new Error(await buddyClientError(response))
        const result = (await response.json()) as ListFilesResponse
        setDirectories((current) => ({
          ...current,
          [path]: {
            entries: result.entries ?? [],
            truncated: Boolean(result.truncated),
            loading: false,
          },
        }))
      } catch (cause) {
        setDirectories((current) => ({
          ...current,
          [path]: {
            entries: [],
            truncated: false,
            loading: false,
            error:
              cause instanceof Error
                ? cause.message
                : "Could not load workspace files.",
          },
        }))
      }
    },
    [sandboxPath]
  )

  useEffect(() => {
    if (sleeping || !sandboxPath) return
    void loadDirectory(".")
  }, [loadDirectory, refreshKey, sandboxPath, sleeping])

  useEffect(() => {
    if (!selected || selected.type !== "file" || sleeping || !sandboxPath)
      return
    const controller = new AbortController()
    const params = new URLSearchParams({ path: selected.path })
    void buddyClient(`${sandboxPath}/content?${params}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(await buddyClientError(response))
        return response.json() as Promise<ReadFileResponse>
      })
      .then((value) => setPreviewState({ key: previewKey, value }))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setPreviewState({
            key: previewKey,
            error:
              cause instanceof Error
                ? cause.message
                : "Could not preview this file.",
          })
        }
      })
    return () => controller.abort()
  }, [previewKey, sandboxPath, selected, sleeping])

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  function reload() {
    setDirectories({})
    setSelected(null)
    setRefreshKey((key) => key + 1)
  }

  function openFile(entry: FileEntry) {
    setSelected(entry)
    if (mobile) setMobileView("viewer")
  }

  const pathSegments = selected?.path.split("/").filter(Boolean) ?? []
  const collapsedSegments =
    pathSegments.length > 3 ? pathSegments.slice(0, -2) : []
  const visibleSegments =
    pathSegments.length > 3 ? pathSegments.slice(-2) : pathSegments
  const normalizedFilter = filterText.trim().toLowerCase()

  const filteredEntries = useMemo(() => {
    const entries = root?.entries ?? []
    if (!normalizedFilter) return null
    const matches: FileEntry[] = []
    const visit = (path: string) => {
      for (const entry of directories[path]?.entries ?? []) {
        if (entry.name.toLowerCase().includes(normalizedFilter)) {
          matches.push(entry)
        }
        if (entry.type === "dir") visit(entry.path)
      }
    }
    visit(".")
    return matches.length ? matches : entries.filter(() => false)
  }, [directories, normalizedFilter, root])

  function renderTree(path: string) {
    const entries = directories[path]?.entries ?? []
    return (
      <ul className="flex flex-col">
        {entries.map((entry) => {
          const isDirectory = entry.type === "dir"
          const isExpanded = expanded.has(entry.path)
          const isSelected = selected?.path === entry.path
          if (!isDirectory) {
            return (
              <li key={entry.path}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={entry.type === "symlink"}
                  onClick={() => openFile(entry)}
                  className={cn(
                    "w-full min-w-0 justify-start gap-2 rounded-none pl-3 text-left",
                    isSelected && "bg-muted"
                  )}
                >
                  <span className="w-4 shrink-0" aria-hidden="true" />
                  <FileIcon
                    data-icon="inline-start"
                    aria-hidden="true"
                    className="text-muted-foreground"
                  />
                  <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {formatSize(entry.size)}
                  </span>
                </Button>
              </li>
            )
          }
          return (
            <li key={entry.path}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExpanded((current) => {
                    const next = new Set(current)
                    if (next.has(entry.path)) next.delete(entry.path)
                    else next.add(entry.path)
                    return next
                  })
                  if (!directories[entry.path]) void loadDirectory(entry.path)
                }}
                className={cn(
                  "w-full justify-start gap-2 rounded-none text-left",
                  isSelected && "bg-muted"
                )}
              >
                {isExpanded ? (
                  <CaretDownIcon aria-hidden="true" />
                ) : (
                  <CaretRightIcon aria-hidden="true" />
                )}
                <FolderIcon
                  data-icon="inline-start"
                  aria-hidden="true"
                  className="text-muted-foreground"
                />
                <span className="min-w-0 flex-1 truncate">{entry.name}</span>
              </Button>
              {isExpanded ? renderTree(entry.path) : null}
            </li>
          )
        })}
      </ul>
    )
  }

  function downloadSelected() {
    if (!selected) return
    const params = new URLSearchParams({
      path: selected.path,
      download: "true",
    })
    const anchor = document.createElement("a")
    anchor.href = `/api/buddy/${sandboxPath}/content?${params}`
    anchor.download = selected.name
    anchor.click()
  }

  const viewerPane = (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {selected?.type === "file" ? (
        <>
          <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="max-w-[min(50vw,24rem)] truncate font-medium text-foreground">
                {selected.name}
              </span>
              <span>{formatSize(preview?.size ?? selected.size)}</span>
              {preview?.truncated ? (
                <Badge variant="outline">Preview limited to 1 MiB</Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              {isMarkdown ? (
                <ToggleGroup
                  aria-label="Markdown view"
                  value={[markdownMode]}
                  onValueChange={(values) => {
                    const next = values[0]
                    if (next === "preview" || next === "raw") {
                      setMarkdownMode(next)
                    }
                  }}
                  variant="outline"
                  size="sm"
                  spacing={0}
                >
                  <ToggleGroupItem value="preview">Preview</ToggleGroupItem>
                  <ToggleGroupItem value="raw">Source</ToggleGroupItem>
                </ToggleGroup>
              ) : null}
              <Button
                variant="outline"
                size="icon-xs"
                aria-label="Download file"
                onClick={downloadSelected}
              >
                <DownloadSimpleIcon aria-hidden="true" />
              </Button>
            </div>
          </div>
          {previewError ? (
            <Empty className="min-h-40">
              <EmptyHeader>
                <EmptyTitle>Preview unavailable</EmptyTitle>
                <EmptyDescription>{previewError}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : previewLoading ? (
            <TextSkeleton label="Loading preview" />
          ) : preview?.isBinary ? (
            <Empty className="min-h-0 flex-1">
              <EmptyHeader>
                <EmptyTitle>Binary file</EmptyTitle>
                <EmptyDescription>{preview.mimeType}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : preview && isMarkdown && markdownMode === "preview" ? (
            <div className="min-h-0 flex-1 overflow-auto p-4">
              <MarkdownContent content={preview.content ?? ""} />
            </div>
          ) : preview ? (
            <div className="min-h-0 flex-1 overflow-auto">
              <CodeBlock
                size="sm"
                className="min-h-full border-0 bg-transparent"
              >
                <CodeBlockContent lineNumbers className="min-h-full px-0 py-2">
                  {highlightedLines.map((line, index) => (
                    <CodeBlockLine key={index}>{line}</CodeBlockLine>
                  ))}
                </CodeBlockContent>
              </CodeBlock>
            </div>
          ) : (
            <Empty className="h-full min-h-40 border-0">
              <EmptyHeader>
                <EmptyTitle>No file selected</EmptyTitle>
                <EmptyDescription>
                  Choose a file from the tree to inspect its contents.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </>
      ) : (
        <Empty className="min-h-0 flex-1 border-0">
          <EmptyHeader>
            <EmptyTitle>No file selected</EmptyTitle>
            <EmptyDescription>
              Choose a file from the tree to inspect its contents.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )

  const treePane = (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col bg-background",
        !mobile && "border-l"
      )}
    >
      <div className="flex h-9 shrink-0 items-center justify-between gap-1 border-b px-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setRootExpanded((open) => !open)}
          aria-expanded={rootExpanded}
          className="h-7 min-w-0 flex-1 justify-start gap-1.5 px-1 text-left"
        >
          {rootExpanded ? (
            <CaretDownIcon data-icon="inline-start" aria-hidden="true" />
          ) : (
            <CaretRightIcon data-icon="inline-start" aria-hidden="true" />
          )}
          <span className="truncate">
            {workspaceLabel === "workspace" ? "Workspace" : workspaceLabel}
          </span>
          {root?.truncated ? (
            <span className="shrink-0 font-normal text-muted-foreground tabular-nums">
              1,000+
            </span>
          ) : null}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Search files"
          onClick={() => setSearchOpen(true)}
        >
          <MagnifyingGlassIcon aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Refresh file tree"
          title="Refresh"
          onClick={reload}
        >
          <ArrowsClockwiseIcon aria-hidden="true" />
        </Button>
      </div>
      {searchOpen ? (
        <div className="flex shrink-0 items-center gap-1 border-b px-2 py-1.5">
          <Input
            ref={searchInputRef}
            type="search"
            value={filterText}
            onChange={(event) => setFilterText(event.target.value)}
            placeholder="Filter files…"
            aria-label="Filter workspace files"
            className="h-7 text-xs"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Close file search"
            onClick={() => {
              setFilterText("")
              setSearchOpen(false)
            }}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ) : null}
      {rootExpanded ? (
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          {root?.error ? (
            <div className="flex flex-col items-start gap-2 p-3 text-xs text-muted-foreground">
              <span>{root.error}</span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={reload}
              >
                Retry
              </Button>
            </div>
          ) : loadingRoot ? (
            <div className="p-3">
              <TextSkeleton label="Loading files" />
            </div>
          ) : filteredEntries ? (
            filteredEntries.length ? (
              <ul className="flex flex-col">
                {filteredEntries.map((entry) => (
                  <li key={entry.path}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start rounded-none"
                      onClick={() =>
                        entry.type === "dir"
                          ? void loadDirectory(entry.path)
                          : openFile(entry)
                      }
                    >
                      {entry.name}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-3 text-xs text-muted-foreground">
                No matching files.
              </p>
            )
          ) : (root?.entries.length ?? 0) > 0 ? (
            renderTree(".")
          ) : (
            <p className="p-3 text-xs text-muted-foreground">Empty folder.</p>
          )}
        </div>
      ) : null}
    </div>
  )

  return (
    <div
      className={cn(
        "flex h-full min-h-0 w-full min-w-0 flex-col bg-background",
        !mobile && "border-l"
      )}
      aria-label="Workspace file explorer"
    >
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b px-3">
        {showingMobileViewer ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Back to file tree"
            title="Back to files"
            className="shrink-0"
            onClick={() => setMobileView("tree")}
          >
            <ArrowLeftIcon aria-hidden="true" />
          </Button>
        ) : null}
        <Breadcrumb className="min-w-0 flex-1 overflow-hidden">
          <BreadcrumbList className="flex-nowrap overflow-hidden text-xs">
            <BreadcrumbItem className="min-w-0">
              {pathSegments.length ? (
                <BreadcrumbLink
                  render={
                    <button type="button" onClick={() => setSelected(null)} />
                  }
                  className="max-w-32 truncate font-mono"
                >
                  {workspaceLabel}
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage className="max-w-32 truncate font-mono">
                  {workspaceLabel}
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {collapsedSegments.length > 0 ? (
              <>
                <BreadcrumbSeparator className="shrink-0" />
                <BreadcrumbItem className="shrink-0">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label="Show parent folders"
                      className="flex items-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <BreadcrumbEllipsis className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuGroup>
                        {collapsedSegments.map((segment, index) => (
                          <DropdownMenuItem key={`${segment}-${index}`}>
                            <span className="font-mono text-xs">{segment}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </BreadcrumbItem>
              </>
            ) : null}
            {visibleSegments.map((segment, index) => {
              const absoluteIndex = collapsedSegments.length + index
              const current = absoluteIndex === pathSegments.length - 1
              return (
                <Fragment key={`${segment}-${absoluteIndex}`}>
                  <BreadcrumbSeparator className="shrink-0" />
                  <BreadcrumbItem className={current ? "shrink-0" : "min-w-0"}>
                    {current ? (
                      <BreadcrumbPage className="whitespace-nowrap">
                        {segment}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink className="max-w-32 truncate whitespace-nowrap">
                        {segment}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
        <span className="sr-only">{displayRoot}</span>
        {!mobile ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={sidebarOpen ? "Hide file tree" : "Show file tree"}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <SidebarSimpleIcon aria-hidden="true" />
          </Button>
        ) : null}
        {onClose ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Close workspace explorer"
            title="Close"
            onClick={onClose}
          >
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {sleeping ? (
        <Empty className="min-h-0 flex-1 border-0">
          <EmptyHeader>
            <EmptyTitle>Sandbox is sleeping</EmptyTitle>
            <EmptyDescription>
              Sandbox is sleeping. Send a message or wake it to browse files.
            </EmptyDescription>
          </EmptyHeader>
          {resolvedSandbox ? (
            <Button type="button" variant="outline" size="sm" onClick={reload}>
              Retry
            </Button>
          ) : null}
        </Empty>
      ) : mobile ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          {showingMobileViewer ? viewerPane : treePane}
        </div>
      ) : (
        <ResizablePanelGroup
          orientation="horizontal"
          className="min-h-0 flex-1"
        >
          <ResizablePanel
            defaultSize={sidebarOpen ? "66%" : "100%"}
            minSize="30%"
          >
            {viewerPane}
          </ResizablePanel>
          {sidebarOpen ? (
            <>
              <ResizableHandle />
              <ResizablePanel defaultSize="34%" minSize="18%" maxSize="60%">
                {treePane}
              </ResizablePanel>
            </>
          ) : null}
        </ResizablePanelGroup>
      )}
    </div>
  )
}
