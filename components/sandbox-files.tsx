"use client"

import { Fragment, useEffect, useRef, useState } from "react"
import {
  ArrowClockwiseIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
  FileIcon,
  FolderIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react"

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
  const [preview, setPreview] = useState<FilePreview | null>(null)
  const [previewError, setPreviewError] = useState("")
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const displayRoot = rootPath.replace(/\/+$/, "") || "/"
  const root = directories["."]
  const segments = activeDirectory === "." ? [] : activeDirectory.split("/")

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
    if (!active || !enabled || selected?.type !== "file") return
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
      .then((value) => {
        setPreview(value)
        setPreviewError("")
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        const message =
          cause instanceof Error
            ? cause.message
            : "Could not preview this file."
        setPreview(null)
        setPreviewError(message)
      })
    return () => controller.abort()
  }, [active, enabled, name, selected])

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
    if (directories[path] && !directories[path].error) return
    setDirectories((current) => ({
      ...current,
      [path]: {
        entries: current[path]?.entries ?? [],
        truncated: false,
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
            entries: [],
            truncated: false,
            loading: false,
            error: message,
          },
        }))
      })
  }

  function refresh() {
    setDirectories({})
    setPreview(null)
    setSelected(null)
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ""
    if (!file || readOnly) return
    const path =
      activeDirectory === "." ? file.name : `${activeDirectory}/${file.name}`
    const params = new URLSearchParams({ path })
    setUploading(true)
    try {
      const response = await buddyClient(
        `sandboxes/${encodeURIComponent(name)}/files/content?${params}`,
        {
          method: "PUT",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        }
      )
      if (!response.ok) throw new Error(await buddyClientError(response))
      toast.add({
        title: "File uploaded",
        description: file.name,
        type: "success",
      })
      const result = await loadDirectory(name, activeDirectory)
      setDirectories((current) => ({ ...current, [activeDirectory]: result }))
    } catch (cause) {
      toast.add({
        title: "Could not upload file",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setUploading(false)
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
          <Button
            variant="outline"
            size="xs"
            disabled={uploading || readOnly}
            onClick={() => fileInput.current?.click()}
          >
            <UploadSimpleIcon data-icon="inline-start" />
            {uploading ? "Uploading…" : "Upload file"}
          </Button>
          <Button variant="outline" size="xs" onClick={downloadWorkspace}>
            <DownloadSimpleIcon data-icon="inline-start" />
            Download
          </Button>
          <Button
            variant="outline"
            size="xs"
            disabled={uploading}
            onClick={refresh}
          >
            <ArrowClockwiseIcon data-icon="inline-start" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid min-w-0 gap-4 md:grid-cols-[minmax(15rem,0.85fr)_minmax(0,1.4fr)]">
        <section aria-label="Workspace file tree" className="min-w-0 border">
          <div className="flex h-10 items-center border-b px-3">
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem>
                  {segments.length ? (
                    <BreadcrumbLink
                      render={
                        <button
                          type="button"
                          onClick={() => setActiveDirectory(".")}
                        />
                      }
                    >
                      {displayRoot}
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage>{displayRoot}</BreadcrumbPage>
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
                                onClick={() => setActiveDirectory(path)}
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
          <div className="h-[min(60vh,34rem)] overflow-auto">
            {root?.error ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>Workspace unavailable</EmptyTitle>
                  <EmptyDescription>{root.error}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : !root ? (
              <p className="px-3 py-4 text-sm text-muted-foreground">
                Loading files.
              </p>
            ) : root.entries.length === 0 ? (
              <Empty>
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
                onOpen={openFolder}
                onSelect={(entry, directory) => {
                  setSelected(entry)
                  setActiveDirectory(directory)
                  setPreview(null)
                  setPreviewError("")
                }}
              />
            )}
          </div>
        </section>
        <section aria-label="File preview" className="min-w-0 border">
          {selected?.type === "file" ? (
            <div className="flex items-center justify-between gap-2 border-b px-3 py-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-medium">{selected.name}</span>
                <span className="text-muted-foreground">
                  {formatSize(preview?.size ?? selected.size)}
                </span>
                {preview?.truncated ? (
                  <Badge variant="outline">Preview limited to 1 MiB</Badge>
                ) : null}
              </div>
              <Button
                variant="outline"
                size="icon-xs"
                aria-label="Download file"
                onClick={downloadSelected}
              >
                <DownloadSimpleIcon />
              </Button>
            </div>
          ) : null}
          {previewError ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Preview unavailable</EmptyTitle>
                <EmptyDescription>{previewError}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : preview?.isBinary ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Binary file</EmptyTitle>
                <EmptyDescription>
                  {preview.mimeType || "No preview."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : preview?.content !== undefined ? (
            <pre className="h-[min(60vh,34rem)] overflow-auto p-3 font-mono text-xs whitespace-pre">
              {preview.content}
            </pre>
          ) : (
            <Empty className="h-[min(60vh,34rem)]">
              <EmptyHeader>
                <EmptyTitle>Select a file</EmptyTitle>
                <EmptyDescription>The preview opens here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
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
  onOpen,
  onSelect,
}: {
  path: string
  directories: Record<string, DirectoryState>
  expanded: Set<string>
  selected?: string
  activeDirectory: string
  onOpen: (path: string, open: boolean) => void
  onSelect: (entry: FileEntry, directory: string) => void
}) {
  const entries = directories[path]?.entries ?? []
  return (
    <ul className="flex flex-col">
      {entries.map((entry) => {
        const directory = entry.type === "dir" || entry.type === "directory"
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
                aria-current={selected === entry.path ? "true" : undefined}
                className={cn(
                  "w-full justify-start gap-2 rounded-none pl-3",
                  current && "bg-muted"
                )}
                onClick={() => onSelect(entry, path)}
              >
                <span className="w-4 shrink-0" />
                <FileIcon className="text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-left">
                  {entry.name}
                </span>
                <span className="text-muted-foreground">
                  {formatSize(entry.size)}
                </span>
              </Button>
            </li>
          )
        }
        return (
          <li key={entry.path}>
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
                      "w-full justify-start gap-2 rounded-none",
                      current && "bg-muted"
                    )}
                  />
                }
              >
                <CaretRightIcon
                  className={cn("shrink-0", isOpen && "rotate-90")}
                />
                <FolderIcon className="text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-left">
                  {entry.name}
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="ml-4 border-l pl-2">
                  {directories[entry.path]?.loading ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      Loading folder.
                    </p>
                  ) : directories[entry.path]?.entries.length ? (
                    <FileTree
                      path={entry.path}
                      directories={directories}
                      expanded={expanded}
                      selected={selected}
                      activeDirectory={activeDirectory}
                      onOpen={onOpen}
                      onSelect={onSelect}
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
