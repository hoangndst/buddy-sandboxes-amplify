"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { PlusIcon } from "@phosphor-icons/react"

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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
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
import { harnessNames } from "@/lib/harness-names"
import { statusVariant } from "@/lib/status"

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
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-medium tracking-tight">Runtimes</h1>
        <Button size="sm" onClick={openCreate}>
          <PlusIcon data-icon="inline-start" />
          Add runtime
        </Button>
      </header>
      {harnesses.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No runtimes</EmptyTitle>
            <EmptyDescription>
              Add a runtime before creating agents.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="min-w-0 border">
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Image</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {harnesses.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <span className="inline-flex items-center gap-2">
                      <HarnessIcon id={item.id} />
                      <span>{harnessLabel(item)}</span>
                    </span>
                  </TableCell>
                  <TableCell>{item.builtin ? "Built-in" : "Custom"}</TableCell>
                  <TableCell className="max-w-80 truncate text-muted-foreground">
                    {item.image}
                  </TableCell>
                  <TableCell>{item.provider || "-"}</TableCell>
                  <TableCell>
                    <Badge
                      variant={statusVariant(
                        item.enabled ? "enabled" : "disabled"
                      )}
                    >
                      {item.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => openEdit(item)}
                      >
                        Edit
                      </Button>
                      {!item.builtin ? (
                        <AlertDialog
                          open={deleteTarget?.id === item.id}
                          onOpenChange={(open) =>
                            setDeleteTarget(open ? item : null)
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
                            Delete
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete {harnessLabel(item)}?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This removes the runtime from all namespaces.
                                Agents and active runs must stop using it first.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                variant="destructive"
                                disabled={busy}
                                onClick={() => void remove()}
                              >
                                Delete runtime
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
        </div>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[min(90dvh,52rem)] flex-col overflow-hidden sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${harnessLabel(editing)}` : "Add runtime"}
            </DialogTitle>
            <DialogDescription>
              {editing?.builtin
                ? "You can change the image or turn this runtime on or off."
                : editing
                  ? "Image, entrypoint and provider are fixed after creation."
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
                    <FieldLabel htmlFor="harness-workspace">
                      Requires persistent workspace
                    </FieldLabel>
                    <Select
                      items={{ true: "Yes", false: "No" }}
                      value={requiresWorkspace}
                      onValueChange={(value) => {
                        if (value) setRequiresWorkspace(value)
                      }}
                    >
                      <SelectTrigger id="harness-workspace" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="true">Yes</SelectItem>
                          <SelectItem value="false">No</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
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
                  <FieldLabel htmlFor="harness-enabled">Status</FieldLabel>
                  <Select
                    items={{ true: "Enabled", false: "Disabled" }}
                    value={enabled}
                    onValueChange={(value) => {
                      if (value) setEnabled(value)
                    }}
                  >
                    <SelectTrigger id="harness-enabled" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="true">Enabled</SelectItem>
                        <SelectItem value="false">Disabled</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
            </div>
            <DialogFooter className="border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : editing ? "Save runtime" : "Add runtime"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
