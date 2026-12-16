"use client"

import { Fragment, useEffect, useRef, useState } from "react"
import {
  ArchiveIcon,
  ArrowClockwiseIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
  FileIcon,
  FolderIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react"

import { TextSkeleton } from "@/components/loading-content"
import { buddyClient, buddyClientError } from "@/lib/buddy-client"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockLine,
} from "@/components/ui/code-block"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { toast } from "@/components/ui/toast"
import { useHighlightedCode } from "@/hooks/use-highlighted-code"
import { cn } from "cn"

type FileEntry = {
  name: string
  path: string
  type: string
  size?: number
}

type DirectoryState = {
  entries: FileEntry[]
  truncated: boolean
  loading: boolean
  error?: string
}

type FilePreview = {
  path: string
  size?: number
  mimeType?: string
  isBinary?: boolean
  truncated?: boolean
  content?: string
}

function formatSize(size = 0) {
  if (size < 1024) return `${size} B`
  const units = ["KB", "MB", "GB"]
  let value = size / 1024
  let unit = units[0]
  for (let index = 1; value >= 1024 && index < units.length; index += 1) {
    value /= 1024
    unit = units[index]
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${unit}`
}

function codeLanguage(name: string) {
  const basename = name.split("/").pop()?.toLowerCase() ?? ""
  if (basename === "dockerfile") return "docker"
  const extension = basename.split(".").pop() ?? ""
  const languages: Record<string, string> = {
    bash: "bash",
    c: "c",
    cc: "cpp",
    cpp: "cpp",
    css: "css",
    diff: "diff",
    go: "go",
    h: "c",
    hpp: "cpp",
    html: "html",
    ini: "ini",
    js: "javascript",
    jsx: "jsx",
    json: "json",
    md: "markdown",
    mjs: "javascript",
    py: "python",
    rs: "rust",
    sh: "bash",
    sql: "sql",
    toml: "toml",
    ts: "typescript",
    tsx: "tsx",
    yml: "yaml",
    yaml: "yaml",
  }
  return languages[extension] ?? "text"
}

export function SandboxFiles({
  name,
  rootPath,
  enabled,
  readOnly,
  active,
}: {
  name: string
  rootPath: string
  enabled: boolean
  readOnly: boolean
  active: boolean
}) {
  const [directories, setDirectories] = useState<
    Record<string, DirectoryState>
  >({})
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(["."]))
  const [activeDirectory, setActiveDirectory] = useState(".")
  const [selected, setSelected] = useState<FileEntry | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const [previewState, setPreviewState] = useState<{
    key: string
    value?: FilePreview
    error?: string
  } | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [uploading, setUploading] = useState<"file" | "archive" | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const archiveInput = useRef<HTMLInputElement>(null)
  const displayRoot = rootPath.replace(/\/+$/, "") || "/"
  const currentWorkspacePath =
    activeDirectory === "."
      ? displayRoot
      : `${displayRoot === "/" ? "" : displayRoot}/${activeDirectory}`
  const root = directories["."]
  const loading = active && enabled && !root
  const segments = activeDirectory === "." ? [] : activeDirectory.split("/")
  const previewKey = selected ? `${selected.path}:${refreshKey}` : ""
  const currentPreview = previewState?.key === previewKey ? previewState : null
  const preview = currentPreview?.value ?? null
  const previewError = currentPreview?.error ?? ""
  const previewLoading =
    active && enabled && selected?.type === "file" && !currentPreview
  const highlightedLines = useHighlightedCode(
    preview?.content ?? "",
    codeLanguage(selected?.name ?? "")
  )

  useEffect(() => {
    if (!active || !enabled || root) return
    const controller = new AbortController()
    void loadDirectory(name, ".", controller.signal)
      .then((result) => {
        setDirectories((current) => ({ ...current, ".": result }))
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        const message =
          cause instanceof Error ? cause.message : "Could not load files."
        setDirectories((current) => ({
          ...current,
          ".": {
            entries: [],
            truncated: false,
            loading: false,
            error: message,
          },
        }))
        toast.add({
          title: "Could not load workspace files",
          description: message,
          type: "error",
        })
      })
    return () => controller.abort()
  }, [active, enabled, name, root])

  useEffect(() => {
    if (!active || !enabled || !selected || selected.type !== "file") return
    const controller = new AbortController()
    const params = new URLSearchParams({ path: selected.path })
    void buddyClient(
      `sandboxes/${encodeURIComponent(name)}/files/content?${params}`,
      { signal: controller.signal }
    )
      .then(async (response) => {
        if (!response.ok) throw new Error(await buddyClientError(response))
        return response.json() as Promise<FilePreview>
      })
      .then((value) => setPreviewState({ key: previewKey, value }))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        const message =
          cause instanceof Error
            ? cause.message
            : "Could not preview this file."
        setPreviewState({ key: previewKey, error: message })
        toast.add({
          title: "Could not preview this file",
          description: message,
          type: "error",
        })
      })
    return () => controller.abort()
  }, [active, enabled, name, previewKey, selected])

  function fetchDirectory(path: string, force = false) {
    if (!force && ((directories[path] && !directories[path].error) || !path)) {
      return
    }
    setDirectories((current) => ({
      ...current,
      [path]: {
        entries: current[path]?.entries ?? [],
        truncated: current[path]?.truncated ?? false,
        loading: true,
      },
    }))
    void loadDirectory(name, path)
      .then((result) => {
        setDirectories((current) => ({ ...current, [path]: result }))
      })
      .catch((cause: unknown) => {
        const message =
          cause instanceof Error ? cause.message : "Could not load this folder."
        setDirectories((current) => ({
          ...current,
          [path]: {
            entries: current[path]?.entries ?? [],
            truncated: current[path]?.truncated ?? false,
            loading: false,
            error: message,
          },
        }))
        toast.add({
          title: "Could not load folder",
          description: message,
          type: "error",
        })
      })
  }

  function openFolder(path: string, open: boolean) {
    setExpanded((current) => {
      const next = new Set(current)
      if (open) next.add(path)
      else next.delete(path)
      return next
    })
    if (!open) return
    setActiveDirectory(path)
    setSelected(null)
    if (!directories[path] || directories[path].error) fetchDirectory(path)
  }

  function refresh() {
    setDirectories({})
    for (const path of expanded) {
      if (path !== ".") fetchDirectory(path, true)
    }
    setRefreshKey((key) => key + 1)
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ""
    if (!file) return
    await uploadWorkspaceFile(file, activeDirectory)
  }

  async function uploadWorkspaceFile(file: File, directory: string) {
    if (readOnly || uploading) return
    const path = directory === "." ? file.name : `${directory}/${file.name}`
    const destination =
      directory === "."
        ? displayRoot
        : `${displayRoot === "/" ? "" : displayRoot}/${directory}`
    const params = new URLSearchParams({ path })
    setUploading("file")
    try {
      const request = buddyClient(
        `sandboxes/${encodeURIComponent(name)}/files/content?${params}`,
        {
          method: "PUT",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        }
      ).then(async (response) => {
        if (!response.ok) throw new Error(await buddyClientError(response))
      })
      await toast.promise(request, {
        loading: {
          title: file.name,
          description: `Uploading to ${destination}`,
          type: "loading",
          timeout: 0,
          data: { attachment: true },
        },
        success: {
          title: file.name,
          description: `Uploaded to ${destination}`,
          type: "success",
          data: { attachment: true },
        },
        error: (cause) => ({
          title: file.name,
          description:
            cause instanceof Error ? cause.message : "Upload failed.",
          type: "error",
          data: { attachment: true },
        }),
      })
      fetchDirectory(directory, true)
      setRefreshKey((key) => key + 1)
    } catch {
      // toast.promise displays the upload error.
    } finally {
      setUploading(null)
    }
  }

  function handleFileDragOver(
    event: React.DragEvent<HTMLElement>,
    directory: string
  ) {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return
    event.preventDefault()
    event.stopPropagation()
    if (!readOnly && !uploading) setDropTarget(directory)
  }

  function handleFileDragLeave(
    event: React.DragEvent<HTMLElement>,
    directory: string
  ) {
    event.stopPropagation()
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDropTarget((current) => (current === directory ? null : current))
    }
  }

  function handleFileDrop(
    event: React.DragEvent<HTMLElement>,
    directory: string
  ) {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return
    event.preventDefault()
    event.stopPropagation()
    setDropTarget(null)
    if (readOnly) {
      toast.add({ title: "Workspace is read-only", type: "error" })
      return
    }
    if (uploading) return
    const files = Array.from(event.dataTransfer.files)
    if (files.length !== 1) {
      toast.add({ title: "Drop one file at a time", type: "warning" })
      return
    }
    void uploadWorkspaceFile(files[0], directory)
  }

  async function uploadArchive(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const archive = input.files?.[0]
    if (!archive || readOnly || uploading) {
      input.value = ""
      return
    }
    const params = new URLSearchParams({ path: currentWorkspacePath })
    setUploading("archive")
    try {
      const request = fetch(
        `/api/buddy/sandboxes/${encodeURIComponent(name)}/upload?${params}`,
        {
          method: "POST",
          headers: { "content-type": "application/x-tar" },
          body: archive,
        }
      ).then(async (response) => {
        if (!response.ok) throw new Error(await buddyClientError(response))
      })
      await toast.promise(request, {
        loading: {
          title: archive.name,
          description: `Uploading to ${currentWorkspacePath}`,
          type: "loading",
          timeout: 0,
          data: { attachment: true },
        },
        success: {
          title: archive.name,
          description: `Uploaded to ${currentWorkspacePath}`,
          type: "success",
          data: { attachment: true },
        },
        error: (cause) => ({
          title: archive.name,
          description:
            cause instanceof Error ? cause.message : "Archive upload failed.",
          type: "error",
          data: { attachment: true },
        }),
      })
      const destination = activeDirectory
      const isDestinationDescendant = (path: string) =>
        destination === "." ? path !== "." : path.startsWith(`${destination}/`)
      setDirectories((current) => {
        const next = { ...current }
        for (const path of Object.keys(current)) {
          if (path === destination || isDestinationDescendant(path)) {
            delete next[path]
          }
        }
        return next
      })
      const expandedDestinationPaths = [...expanded].filter(
        (path) => path === destination || isDestinationDescendant(path)
      )
      if (!expandedDestinationPaths.includes(destination)) {
        expandedDestinationPaths.push(destination)
      }
      for (const path of expandedDestinationPaths) fetchDirectory(path, true)
      setRefreshKey((key) => key + 1)
    } catch {
      // toast.promise displays the upload error.
    } finally {
      setUploading(null)
      input.value = ""
    }
  }

  function downloadWorkspace() {
    const anchor = document.createElement("a")
    const params = new URLSearchParams({ workspaceRoot: "true" })
    anchor.href = `/api/buddy/sandboxes/${encodeURIComponent(name)}/download?${params}`
    anchor.download = `${name}-workspace.tar`
    anchor.click()
  }

  function downloadSelected() {
    if (!selected) return
    const params = new URLSearchParams({
      path: selected.path,
      download: "true",
    })
    const anchor = document.createElement("a")
    anchor.href = `/api/buddy/sandboxes/${encodeURIComponent(name)}/files/content?${params}`
    anchor.download = selected.name
    anchor.click()
  }

  function openDirectory(path: string) {
    setActiveDirectory(path)
    setSelected(null)
  }

  if (!enabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
        </CardHeader>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Sandbox is not running</EmptyTitle>
              <EmptyDescription>
                Start the sandbox to browse its workspace files.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b">
        <div className="flex items-center gap-2">
          <CardTitle>Workspace</CardTitle>
          {readOnly ? <Badge variant="outline">Read only</Badge> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInput}
            className="sr-only"
            type="file"
            aria-label="Choose a file to upload"
            onChange={upload}
          />
          <input
            ref={archiveInput}
            className="sr-only"
            type="file"
            accept=".tar,application/x-tar"
            aria-label="Choose a tar archive to upload"
            onChange={uploadArchive}
          />
          <Button
            variant="outline"
            size="xs"
            disabled={loading || Boolean(uploading) || readOnly}
            onClick={() => fileInput.current?.click()}
          >
            <UploadSimpleIcon data-icon="inline-start" />
            {uploading === "file" ? "Uploading…" : "Upload file"}
          </Button>
          <Button
            variant="outline"
            size="xs"
            disabled={loading || Boolean(uploading) || readOnly}
            onClick={() => archiveInput.current?.click()}
          >
            <ArchiveIcon data-icon="inline-start" />
            {uploading === "archive" ? "Uploading…" : "Upload archive"}
          </Button>
          <Button variant="outline" size="xs" onClick={downloadWorkspace}>
            <DownloadSimpleIcon data-icon="inline-start" />
            Download
          </Button>
          <Button
            variant="outline"
            size="xs"
            disabled={loading || Boolean(uploading)}
            onClick={refresh}
          >
            <ArrowClockwiseIcon data-icon="inline-start" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid min-w-0 gap-4 md:grid-cols-[minmax(15rem,0.85fr)_minmax(0,1.4fr)]">
        <section aria-label="Workspace file tree" className="min-w-0">
          <div
            className={cn(
              "flex h-[min(60vh,34rem)] min-h-40 flex-col overflow-hidden border",
              dropTarget === activeDirectory && "ring-1 ring-primary"
            )}
            onDragOver={(event) => handleFileDragOver(event, activeDirectory)}
            onDragLeave={(event) => handleFileDragLeave(event, activeDirectory)}
            onDrop={(event) => handleFileDrop(event, activeDirectory)}
          >
            <div className="flex h-10 shrink-0 items-center overflow-hidden border-b px-3">
              <Breadcrumb className="min-w-0 overflow-hidden">
                <BreadcrumbList className="flex-nowrap overflow-x-auto">
                  <BreadcrumbItem>
                    {segments.length ? (
                      <BreadcrumbLink
                        render={
                          <button
                            type="button"
                            onClick={() => openDirectory(".")}
                          />
                        }
                        className="max-w-40 truncate"
                      >
                        {displayRoot}
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage className="max-w-40 truncate">
                        {displayRoot}
                      </BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                  {segments.map((segment, index) => {
                    const path = segments.slice(0, index + 1).join("/")
                    const current = index === segments.length - 1
                    return (
                      <Fragment key={path}>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                          {current ? (
                            <BreadcrumbPage>{segment}</BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink
                              render={
                                <button
                                  type="button"
                                  onClick={() => openDirectory(path)}
                                />
                              }
                            >
                              {segment}
                            </BreadcrumbLink>
                          )}
                        </BreadcrumbItem>
                      </Fragment>
                    )
                  })}
                </BreadcrumbList>
              </Breadcrumb>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {root?.error ? (
                <Empty className="min-h-40">
                  <EmptyHeader>
                    <EmptyTitle>Workspace unavailable</EmptyTitle>
                    <EmptyDescription>{root.error}</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : !root ? (
                <TextSkeleton label="Loading files" />
              ) : root.entries.length === 0 ? (
                <Empty className="min-h-40">
                  <EmptyHeader>
                    <EmptyTitle>This workspace is empty</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              ) : (
                <FileTree
                  path="."
                  directories={directories}
                  expanded={expanded}
                  selected={selected?.path}
                  activeDirectory={activeDirectory}
                  dropTarget={dropTarget}
                  onOpen={openFolder}
                  onSelect={(entry, directory) => {
                    setSelected(entry)
                    setActiveDirectory(directory)
                  }}
                  onDragOver={handleFileDragOver}
                  onDragLeave={handleFileDragLeave}
                  onDrop={handleFileDrop}
                />
              )}
            </div>
            {directories[activeDirectory]?.truncated ? (
              <p className="border-t px-3 py-2 text-xs text-muted-foreground">
                First 1,000 entries shown.
              </p>
            ) : null}
          </div>
        </section>
        <section aria-label="File preview" className="min-w-0">
          <div className="flex h-[min(60vh,34rem)] min-h-40 flex-col overflow-hidden border bg-background">
            {selected?.type === "file" ? (
              <div className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-2 border-b bg-card px-3 py-2 text-xs text-muted-foreground">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="max-w-[min(50vw,24rem)] truncate font-medium text-foreground">
                    {selected.name}
                  </span>
                  <span>{formatSize(preview?.size ?? selected.size)}</span>
                  {preview?.truncated ? (
                    <Badge variant="outline">Preview limited to 1 MiB</Badge>
                  ) : null}
                </div>
                <Button
                  variant="outline"
                  size="icon-xs"
                  aria-label="Download file"
                  title="Download file"
                  onClick={downloadSelected}
                >
                  <DownloadSimpleIcon />
                </Button>
              </div>
            ) : null}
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
                  <EmptyDescription>
                    {preview.mimeType || "No preview."}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : preview ? (
              <div className="min-h-0 flex-1 overflow-auto">
                <CodeBlock
                  size="sm"
                  className="min-h-full border-0 bg-transparent"
                >
                  <CodeBlockContent
                    lineNumbers
                    className="min-h-full px-0 py-2"
                  >
                    {highlightedLines.map((line, index) => (
                      <CodeBlockLine key={index}>{line}</CodeBlockLine>
                    ))}
                  </CodeBlockContent>
                </CodeBlock>
              </div>
            ) : (
              <Empty className="h-full min-h-40">
                <EmptyHeader>
                  <EmptyTitle>Select a file</EmptyTitle>
                </EmptyHeader>
              </Empty>
            )}
          </div>
        </section>
      </CardContent>
    </Card>
  )
}

function FileTree({
  path,
  directories,
  expanded,
  selected,
  activeDirectory,
  dropTarget,
  onOpen,
  onSelect,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  path: string
  directories: Record<string, DirectoryState>
  expanded: Set<string>
  selected?: string
  activeDirectory: string
  dropTarget: string | null
  onOpen: (path: string, open: boolean) => void
  onSelect: (entry: FileEntry, directory: string) => void
  onDragOver: (event: React.DragEvent<HTMLElement>, directory: string) => void
  onDragLeave: (event: React.DragEvent<HTMLElement>, directory: string) => void
  onDrop: (event: React.DragEvent<HTMLElement>, directory: string) => void
}) {
  const entries = directories[path]?.entries ?? []
  return (
    <ul className="flex flex-col">
      {entries.map((entry) => {
        const directory = entry.type === "dir" || entry.type === "directory"
        const isUnavailable = entry.type === "symlink"
        const isOpen = expanded.has(entry.path)
        const current =
          selected === entry.path ||
          (directory && activeDirectory === entry.path)
        if (!directory) {
          return (
            <li key={entry.path}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isUnavailable}
                title={
                  isUnavailable ? "Symbolic links cannot be opened" : undefined
                }
                aria-current={selected === entry.path ? "true" : undefined}
                className={cn(
                  "w-full min-w-0 justify-start gap-2 rounded-none pl-3 text-left",
                  current && "bg-muted"
                )}
                onClick={() => onSelect(entry, path)}
              >
                <span className="w-4 shrink-0" aria-hidden="true" />
                <FileIcon className="text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                {isUnavailable ? (
                  <Badge variant="outline">Link</Badge>
                ) : (
                  <span className="shrink-0 text-muted-foreground">
                    {formatSize(entry.size)}
                  </span>
                )}
              </Button>
            </li>
          )
        }
        return (
          <li
            key={entry.path}
            onDragOver={(event) => onDragOver(event, entry.path)}
            onDragLeave={(event) => onDragLeave(event, entry.path)}
            onDrop={(event) => onDrop(event, entry.path)}
          >
            <Collapsible
              open={isOpen}
              onOpenChange={(open) => onOpen(entry.path, open)}
            >
              <CollapsibleTrigger
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "w-full justify-start gap-2 rounded-none text-left",
                      current && "bg-muted",
                      dropTarget === entry.path && "ring-1 ring-primary"
                    )}
                  />
                }
                aria-current={current ? "true" : undefined}
                className="w-full"
              >
                <CaretRightIcon
                  className={cn(
                    "shrink-0 transition-transform",
                    isOpen && "rotate-90"
                  )}
                />
                <FolderIcon className="text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                {dropTarget === entry.path ? (
                  <span className="text-[10px] text-primary">Drop here</span>
                ) : null}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="ml-4 border-l pl-2">
                  {directories[entry.path]?.error ? null : directories[
                      entry.path
                    ]?.loading && !directories[entry.path]?.entries.length ? (
                    <TextSkeleton label="Loading folder" />
                  ) : directories[entry.path]?.entries.length ? (
                    <FileTree
                      path={entry.path}
                      directories={directories}
                      expanded={expanded}
                      selected={selected}
                      activeDirectory={activeDirectory}
                      dropTarget={dropTarget}
                      onOpen={onOpen}
                      onSelect={onSelect}
                      onDragOver={onDragOver}
                      onDragLeave={onDragLeave}
                      onDrop={onDrop}
                    />
                  ) : directories[entry.path] ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      This folder is empty.
                    </p>
                  ) : null}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </li>
        )
      })}
    </ul>
  )
}

async function loadDirectory(name: string, path: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ path })
  const response = await buddyClient(
    `sandboxes/${encodeURIComponent(name)}/files?${params}`,
    { signal }
  )
  if (!response.ok) throw new Error(await buddyClientError(response))
  const body = (await response.json()) as {
    entries?: FileEntry[] | null
    truncated?: boolean
  }
  return {
    entries: body.entries ?? [],
    truncated: Boolean(body.truncated),
    loading: false,
  }
}
