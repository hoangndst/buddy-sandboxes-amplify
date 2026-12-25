"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  CaretUpDownIcon,
  CheckIcon,
  GearIcon,
  PlusIcon,
} from "@phosphor-icons/react"

import {
  readNamespaceProvisioning,
  startNamespace,
  switchNamespace,
} from "@/app/actions/namespace"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { toast } from "@/components/ui/toast"

export type NamespaceItem = {
  name: string
  displayName?: string
  role: string
  isDefault: boolean
}

export function NamespaceSwitcher({
  pending,
  activeNamespace,
  label,
  activeRole,
  items,
  ownedCount,
  maxOwned,
}: {
  pending?: boolean
  activeNamespace: string
  label: string
  activeRole?: string
  items: NamespaceItem[]
  ownedCount?: number
  maxOwned?: number
}) {
  const router = useRouter()
  const { isMobile, setOpenMobile } = useSidebar()
  const [busy, setBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [displayName, setDisplayName] = useState("")
  const recoveredNamespaceRef = useRef("")
  const atQuota =
    typeof ownedCount === "number" &&
    typeof maxOwned === "number" &&
    maxOwned >= 0 &&
    ownedCount >= maxOwned
  const current = items.find((item) => item.name === activeNamespace)
  const role = current?.role || activeRole

  useEffect(() => {
    if (pending || busy || !items.length || !activeNamespace) return
    if (items.some((item) => item.name === activeNamespace)) {
      recoveredNamespaceRef.current = ""
      return
    }
    if (recoveredNamespaceRef.current === activeNamespace) return
    recoveredNamespaceRef.current = activeNamespace
    const fallback =
      items.find((item) => item.isDefault)?.name ?? items[0]?.name
    if (!fallback) return
    let active = true
    void switchNamespace(fallback).then((result) => {
      if (!active || "error" in result) return
      router.refresh()
    })
    return () => {
      active = false
    }
  }, [activeNamespace, busy, items, pending, router])

  async function selectNamespace(namespace: string) {
    if (!namespace || namespace === activeNamespace) return
    setBusy(true)
    const result = await switchNamespace(namespace)
    if ("error" in result) {
      toast.add({
        title: "Could not switch namespace",
        description: result.error,
        type: "error",
      })
      setBusy(false)
      return
    }
    const selected = items.find((item) => item.name === namespace)
    toast.add({
      title: `Switched to ${selected?.displayName || selected?.name || namespace}`,
      type: "success",
    })
    setOpenMobile(false)
    router.refresh()
  }

  const POLL_INTERVAL_MS = 1500
  const MAX_POLL_ATTEMPTS = 40
  const STORAGE_PREFIX = "buddy-ns-create:"

  type PendingCreate = {
    displayName: string
    idempotencyKey: string
    operationId?: string
  }

  const pendingCreateRef = useRef<PendingCreate | null>(null)

  function readPendingCreate(name: string): PendingCreate | null {
    try {
      const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${name}`)
      if (!raw) return null
      const parsed = JSON.parse(raw) as Partial<PendingCreate>
      if (
        parsed.displayName === name &&
        typeof parsed.idempotencyKey === "string"
      ) {
        return {
          displayName: parsed.displayName,
          idempotencyKey: parsed.idempotencyKey,
          operationId: parsed.operationId,
        }
      }
    } catch {
      // Ignore storage unavailability.
    }
    return null
  }

  function writePendingCreate(value: PendingCreate) {
    try {
      window.sessionStorage.setItem(
        `${STORAGE_PREFIX}${value.displayName}`,
        JSON.stringify(value)
      )
    } catch {
      // Ignore storage unavailability.
    }
  }

  function clearPendingCreate(name: string) {
    try {
      window.sessionStorage.removeItem(`${STORAGE_PREFIX}${name}`)
    } catch {
      // Ignore storage unavailability.
    }
  }

  useEffect(() => {
    return () => {
      pendingCreateRef.current = null
    }
  }, [])

  async function createNamespace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = displayName.trim()
    if (!trimmed || atQuota) return
    setCreating(true)
    try {
      if (
        !pendingCreateRef.current ||
        pendingCreateRef.current.displayName !== trimmed
      ) {
        pendingCreateRef.current = readPendingCreate(trimmed) ?? {
          displayName: trimmed,
          idempotencyKey: crypto.randomUUID(),
        }
        writePendingCreate(pendingCreateRef.current)
      }
      const submission = pendingCreateRef.current
      let operation: {
        operationId: string
        namespace: string
        status: string
        failureCode?: string
      }
      if (submission.operationId) {
        const resumed = await readNamespaceProvisioning(submission.operationId)
        if ("error" in resumed) {
          throw new Error(resumed.error)
        }
        operation = resumed.data
      } else {
        const started = await startNamespace(trimmed, submission.idempotencyKey)
        if ("error" in started) {
          throw new Error(started.error)
        }
        operation = started.data
        submission.operationId = operation.operationId
        writePendingCreate(submission)
      }
      for (
        let attempt = 0;
        attempt < MAX_POLL_ATTEMPTS && operation.status !== "ready";
        attempt += 1
      ) {
        if (
          operation.status === "conflict" ||
          operation.status === "repair_required" ||
          operation.status === "cancelled"
        ) {
          pendingCreateRef.current = null
          clearPendingCreate(trimmed)
          throw new Error(
            operation.failureCode ||
              `Namespace provisioning ${operation.status}`
          )
        }
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
        const polled = await readNamespaceProvisioning(operation.operationId)
        if ("error" in polled) throw new Error(polled.error)
        operation = polled.data
      }
      if (operation.status !== "ready") {
        throw new Error(
          "Namespace provisioning timed out; submit again to resume checking."
        )
      }
      pendingCreateRef.current = null
      clearPendingCreate(trimmed)
      const switched = await switchNamespace(operation.namespace)
      setDisplayName("")
      setCreateOpen(false)
      setOpenMobile(false)
      if ("error" in switched) {
        toast.add({
          title: `Created ${trimmed}, but could not switch to it`,
          description: `${switched.error}. Select it from the namespace switcher.`,
          type: "error",
        })
      } else {
        toast.add({ title: `Created ${trimmed}`, type: "success" })
      }
      router.refresh()
    } catch (cause) {
      toast.add({
        title: "Could not create namespace",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setCreating(false)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={busy || pending}
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={label}
                aria-label={undefined}
                className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
              />
            }
          >
            <span className="flex size-8 shrink-0 items-center justify-center">
              <Image
                src="/assets/buddy.svg"
                width={28}
                height={28}
                alt=""
                aria-hidden="true"
                unoptimized
                className="object-contain"
              />
            </span>
            <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{label}</span>
              {role ? (
                <span className="truncate text-xs text-muted-foreground capitalize">
                  {role}
                </span>
              ) : null}
              <span className="sr-only">Switch namespace</span>
            </div>
            <CaretUpDownIcon
              className="ml-auto shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
            className="w-64 max-w-[calc(100vw-2rem)]"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>Namespaces</DropdownMenuLabel>
              {items.map((item) => {
                const selected = item.name === activeNamespace
                return (
                  <DropdownMenuItem
                    key={item.name}
                    disabled={busy || pending}
                    onClick={() => void selectNamespace(item.name)}
                    className="gap-2 py-2"
                  >
                    <div className="grid min-w-0 flex-1 leading-tight">
                      <span className="wrap-anywhere">
                        {item.displayName?.trim() || item.name}
                      </span>
                      <span className="truncate text-xs text-muted-foreground capitalize">
                        {item.role}
                        {item.isDefault ? " (default)" : ""}
                      </span>
                    </div>
                    {selected ? (
                      <CheckIcon
                        className="size-4"
                        aria-label="Current namespace"
                      />
                    ) : null}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={atQuota}
              onClick={() => setCreateOpen(true)}
            >
              <PlusIcon aria-hidden="true" />
              Create namespace
              {typeof ownedCount === "number" &&
              typeof maxOwned === "number" ? (
                <span className="ml-auto font-mono text-xs text-muted-foreground">
                  {ownedCount}/{maxOwned}
                </span>
              ) : null}
            </DropdownMenuItem>
            <DropdownMenuItem
              render={
                <Link
                  href="/namespace/settings"
                  onNavigate={() => setOpenMobile(false)}
                />
              }
            >
              <GearIcon aria-hidden="true" />
              Namespace settings
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!creating) {
            setCreateOpen(open)
            if (!open) pendingCreateRef.current = null
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create namespace</DialogTitle>
            <DialogDescription>
              Provision an isolated workspace namespace owned by your account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(event) => void createNamespace(event)}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="new-namespace-name">
                  Display name
                </FieldLabel>
                <Input
                  id="new-namespace-name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Team Alpha"
                  maxLength={64}
                  required
                  disabled={creating}
                />
                {typeof ownedCount === "number" &&
                typeof maxOwned === "number" ? (
                  <FieldDescription>
                    Owned namespaces: {ownedCount} of {maxOwned}
                  </FieldDescription>
                ) : null}
              </Field>
            </FieldGroup>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                disabled={creating}
                onClick={() => {
                  if (displayName.trim()) clearPendingCreate(displayName.trim())
                  pendingCreateRef.current = null
                  setCreateOpen(false)
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creating || !displayName.trim() || atQuota}
              >
                {creating ? "Provisioning…" : "Create namespace"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SidebarMenu>
  )
}
