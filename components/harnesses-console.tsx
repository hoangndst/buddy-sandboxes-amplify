"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { DotsThreeIcon, PlusIcon } from "@phosphor-icons/react"

import {
  createAdminHarness,
  deleteAdminHarness,
  updateAdminHarness,
} from "@/app/actions/admin-harnesses"
import { HarnessIcon } from "@/components/harness-icon"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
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
import { harnessNames } from "@/lib/harness-names"

export type Harness = {
  id: string
  name?: string | null
  image: string
  entrypoint: string
  provider: string
  requiresWorkspace: boolean
  modelAllowlist?: string[] | null
  allowedNamespaces?: string[] | null
  builtin: boolean
  specVersion: string
  enabled: boolean
}

function lines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
}

function harnessLabel(item: Harness) {
  return item.name || harnessNames[item.id] || item.id
}

export function HarnessesConsole({ harnesses }: { harnesses: Harness[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState<Harness | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState("")
  const [image, setImage] = useState("")
  const [entrypoint, setEntrypoint] = useState("")
  const [provider, setProvider] = useState("none")
  const [requiresWorkspace, setRequiresWorkspace] = useState("true")
  const [enabled, setEnabled] = useState("true")
  const [modelAllowlist, setModelAllowlist] = useState("")
  const [allowedNamespaces, setAllowedNamespaces] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<Harness | null>(null)
  const [busy, setBusy] = useState(false)

  function openCreate() {
    setEditing(null)
    setName("")
    setImage("")
    setEntrypoint("")
    setProvider("none")
    setRequiresWorkspace("true")
    setEnabled("true")
    setModelAllowlist("")
    setAllowedNamespaces("")
    setDialogOpen(true)
  }

  function openEdit(item: Harness) {
    setEditing(item)
    setName(item.name ?? item.id)
    setImage(item.image)
    setEntrypoint(item.entrypoint)
    setProvider(item.provider || "none")
    setRequiresWorkspace(String(item.requiresWorkspace))
    setEnabled(String(item.enabled))
    setModelAllowlist(item.modelAllowlist?.join("\n") ?? "")
    setAllowedNamespaces(item.allowedNamespaces?.join("\n") ?? "")
    setDialogOpen(true)
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const enabledFlag = enabled === "true"
    try {
      const result = editing
        ? editing.builtin
          ? await updateAdminHarness({
              id: editing.id,
              builtin: true,
              image: image.trim(),
              enabled: enabledFlag,
            })
          : await updateAdminHarness({
              id: editing.id,
              builtin: false,
              enabled: enabledFlag,
              requiresWorkspace: requiresWorkspace === "true",
              modelAllowlist: lines(modelAllowlist),
              allowedNamespaces: lines(allowedNamespaces),
            })
        : await createAdminHarness({
            name: name.trim(),
            image: image.trim(),
            ...(entrypoint.trim() ? { entrypoint: entrypoint.trim() } : {}),
            ...(provider !== "none"
              ? { provider: provider as "openai" | "anthropic" }
              : {}),
            requiresWorkspace: requiresWorkspace === "true",
            modelAllowlist: lines(modelAllowlist),
            allowedNamespaces: lines(allowedNamespaces),
            enabled: enabledFlag,
          })
      if ("error" in result) throw new Error(result.error)
      setDialogOpen(false)
      router.refresh()
      toast.add({
        title: editing ? "Runtime updated" : "Runtime added",
        type: "success",
      })
    } catch (cause) {
      toast.add({
        title: "Could not save runtime",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!deleteTarget) return
    setBusy(true)
    try {
      const result = await deleteAdminHarness(deleteTarget.id)
      if ("error" in result) throw new Error(result.error)
      setDeleteTarget(null)
      router.refresh()
      toast.add({ title: "Runtime deleted", type: "success" })
    } catch (cause) {
      toast.add({
        title: "Could not delete runtime",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-medium tracking-tight">Runtimes</h1>
        <Button onClick={openCreate}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Add runtime
        </Button>
      </header>
      {harnesses.length ? (
        <div className="min-w-0 overflow-x-auto border">
          <Table className="table-fixed" aria-label="Runtimes">
            <TableHeader>
              <TableRow>
                <TableHead className="w-full min-w-0">Name</TableHead>
                <TableHead className="hidden w-24 sm:table-cell">
                  Type
                </TableHead>
                <TableHead className="hidden w-48 lg:table-cell">
                  Image
                </TableHead>
                <TableHead className="hidden w-28 lg:table-cell">
                  Provider
                </TableHead>
                <TableHead className="w-24">Status</TableHead>
                <TableHead className="w-12 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {harnesses.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <HarnessIcon id={item.id} />
                      <span className="truncate" title={harnessLabel(item)}>
                        {harnessLabel(item)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {item.builtin ? "Built-in" : "Custom"}
                  </TableCell>
                  <TableCell
                    className="hidden max-w-80 truncate text-muted-foreground lg:table-cell"
                    title={item.image}
                  >
                    {item.image}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {item.provider || "-"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={item.enabled ? "enabled" : "disabled"}
                      label={item.enabled ? "Enabled" : "Disabled"}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${item.name || item.id}`}
                            disabled={busy}
                          />
                        }
                      >
                        <DotsThreeIcon weight="bold" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => openEdit(item)}>
                            Edit
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                        {!item.builtin ? (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteTarget(item)}
                              >
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No runtimes</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={openCreate}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              Add runtime
            </Button>
          </EmptyContent>
        </Empty>
      )}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteTarget ? deleteTarget.name || deleteTarget.id : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the runtime from all namespaces. Agents and active
              runs must stop using it first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? <Spinner data-icon="inline-start" /> : null}
              Delete runtime
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[min(90dvh,52rem)] flex-col overflow-hidden sm:w-[calc(100%-2rem)] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${editing.name || editing.id}` : "Add runtime"}
            </DialogTitle>
            <DialogDescription>
              {editing?.builtin
                ? "You can change the image or turn this runtime on or off."
                : editing
                  ? "Image, entrypoint, and provider are fixed after creation."
                  : "Choose the image agents will run in."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => void save(event)}
          >
            <div className="min-h-0 flex-1 overflow-y-auto pr-2">
              <FieldGroup className="pb-4">
                {!editing ? (
                  <Field>
                    <FieldLabel htmlFor="harness-name">Name</FieldLabel>
                    <Input
                      id="harness-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </Field>
                ) : null}
                {!editing || editing.builtin ? (
                  <Field>
                    <FieldLabel htmlFor="harness-image">Image</FieldLabel>
                    <Input
                      id="harness-image"
                      value={image}
                      onChange={(event) => setImage(event.target.value)}
                      placeholder="registry.example.com/agent@sha256:…"
                      required
                    />
                    <FieldDescription>
                      Use a digest-pinned image reference.
                    </FieldDescription>
                  </Field>
                ) : (
                  <Field>
                    <FieldLabel>Image</FieldLabel>
                    <p className="text-sm break-all text-muted-foreground">
                      {editing.image}
                    </p>
                  </Field>
                )}
                {!editing ? (
                  <Field>
                    <FieldLabel htmlFor="harness-entrypoint">
                      Entrypoint
                    </FieldLabel>
                    <Input
                      id="harness-entrypoint"
                      value={entrypoint}
                      onChange={(event) => setEntrypoint(event.target.value)}
                      placeholder="/usr/local/bin/buddy-agent"
                    />
                  </Field>
                ) : null}
                {!editing ? (
                  <Field>
                    <FieldLabel htmlFor="harness-provider">Provider</FieldLabel>
                    <Select
                      items={{
                        none: "No fixed provider",
                        openai: "OpenAI compatible",
                        anthropic: "Anthropic compatible",
                      }}
                      value={provider}
                      onValueChange={(value) => {
                        if (value) setProvider(value)
                      }}
                    >
                      <SelectTrigger id="harness-provider" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="none">
                            No fixed provider
                          </SelectItem>
                          <SelectItem value="openai">
                            OpenAI compatible
                          </SelectItem>
                          <SelectItem value="anthropic">
                            Anthropic compatible
                          </SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                ) : null}
                {!editing?.builtin ? (
                  <Field>
                    <FieldLabel>Requires persistent workspace</FieldLabel>
                    <ToggleGroup
                      aria-label="Requires persistent workspace"
                      value={[requiresWorkspace]}
                      onValueChange={(values) => {
                        const next = values[0]
                        if (next === "true" || next === "false") {
                          setRequiresWorkspace(next)
                        }
                      }}
                      variant="outline"
                      size="sm"
                      spacing={0}
                    >
                      <ToggleGroupItem value="true">Yes</ToggleGroupItem>
                      <ToggleGroupItem value="false">No</ToggleGroupItem>
                    </ToggleGroup>
                  </Field>
                ) : null}
                {!editing?.builtin ? (
                  <>
                    <Field>
                      <FieldLabel htmlFor="harness-models">
                        Allowed models
                      </FieldLabel>
                      <Textarea
                        id="harness-models"
                        value={modelAllowlist}
                        onChange={(event) =>
                          setModelAllowlist(event.target.value)
                        }
                        rows={3}
                      />
                      <FieldDescription>
                        Leave empty to allow any model.
                      </FieldDescription>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="harness-namespaces">
                        Allowed namespaces
                      </FieldLabel>
                      <Textarea
                        id="harness-namespaces"
                        value={allowedNamespaces}
                        onChange={(event) =>
                          setAllowedNamespaces(event.target.value)
                        }
                        rows={3}
                      />
                      <FieldDescription>
                        Leave empty to allow any namespace.
                      </FieldDescription>
                    </Field>
                  </>
                ) : null}
                <Field>
                  <FieldLabel>Status</FieldLabel>
                  <ToggleGroup
                    aria-label="Runtime status"
                    value={[enabled]}
                    onValueChange={(values) => {
                      const next = values[0]
                      if (next === "true" || next === "false") setEnabled(next)
                    }}
                    variant="outline"
                    size="sm"
                    spacing={0}
                  >
                    <ToggleGroupItem value="true">Enabled</ToggleGroupItem>
                    <ToggleGroupItem value="false">Disabled</ToggleGroupItem>
                  </ToggleGroup>
                </Field>
              </FieldGroup>
            </div>
            <Separator />
            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Spinner data-icon="inline-start" /> : null}
                {busy ? "Saving" : editing ? "Save runtime" : "Add runtime"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
