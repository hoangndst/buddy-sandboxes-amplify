"use client"

import {
  CubeIcon,
  DotsThreeIcon,
  GaugeIcon,
  KeyIcon,
  ShieldCheckIcon,
  UserPlusIcon,
} from "@phosphor-icons/react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import type { z } from "zod"

import {
  createAdminUser,
  deleteAdminUserSandbox,
  issueAdminUserToken,
  listAdminUserSandboxes,
  patchAdminUserDisabled,
  patchAdminUserQuota,
  patchAdminUserRole,
  revokeAdminUserToken,
  updateAdminSettings,
} from "@/app/actions/admin-users"
import { StatusBadge } from "@/components/status-badge"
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
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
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
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { adminSettingsSchema, adminUserSchema } from "@/lib/admin-views"

type User = z.infer<typeof adminUserSchema>
type Settings = z.infer<typeof adminSettingsSchema>

const accountRoles: Record<string, string> = { user: "User", admin: "Admin" }

const actions = {
  account: "Account access",
  quota: "Namespace quota",
  sandboxes: "Sandboxes",
  tokens: "API tokens",
} as const

const actionIcons = {
  account: ShieldCheckIcon,
  quota: GaugeIcon,
  sandboxes: CubeIcon,
  tokens: KeyIcon,
}

export function AdminSettingsConsole({
  tab,
  settings: initialSettings,
  users: initialUsers,
}: {
  tab: "platform" | "users"
  settings: Settings
  users: User[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [settings, setSettings] = useState(initialSettings)
  const [users, setUsers] = useState(initialUsers)
  const [settingsSnapshot, setSettingsSnapshot] = useState(initialSettings)
  const [usersSnapshot, setUsersSnapshot] = useState(initialUsers)
  if (initialSettings !== settingsSnapshot) {
    setSettingsSnapshot(initialSettings)
    setSettings(initialSettings)
  }
  if (initialUsers !== usersSnapshot) {
    setUsersSnapshot(initialUsers)
    setUsers(initialUsers)
  }

  function changeTab(value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value === "platform") params.delete("tab")
    else params.set("tab", value)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname)
  }

  const [displayName, setDisplayName] = useState("")
  const [email, setEmail] = useState("")
  const [namespace, setNamespace] = useState("default")
  const [busy, setBusy] = useState("")
  const [issued, setIssued] = useState<{ id: string; token: string } | null>(
    null
  )
  const [sandboxList, setSandboxList] = useState<
    { name: string; phase?: string | null }[]
  >([])
  const [sandboxesLoaded, setSandboxesLoaded] = useState(false)
  const [revokeTokenID, setRevokeTokenID] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [defaultQuota, setDefaultQuota] = useState(
    String(initialSettings.defaultMaxOwnedNamespaces)
  )
  const [provEnabled, setProvEnabled] = useState(
    initialSettings.provisioningEnabled
  )
  const [provTenantLimit, setProvTenantLimit] = useState(
    String(initialSettings.provisioningTenantLimit)
  )
  const [provConcurrentLimit, setProvConcurrentLimit] = useState(
    String(initialSettings.provisioningConcurrentLimit)
  )
  const [action, setAction] = useState<keyof typeof actions>("account")
  const [selectedId, setSelectedId] = useState("")
  const selected = users.find((user) => user.id === selectedId)
  const [search, setSearch] = useState("")
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })
  const [confirmation, setConfirmation] = useState<
    "access" | "issue" | "revoke" | null
  >(null)
  const [role, setRole] = useState("")
  const [enabled, setEnabled] = useState(false)
  const [disableProvisioning, setDisableProvisioning] = useState(false)
  const roleChanged = selected && role !== selected.role
  const statusChanged =
    selected !== undefined && enabled === Boolean(selected.disabled)
  const [quotaValue, setQuotaValue] = useState("")

  const term = search.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      users.filter((user) =>
        [user.displayName, user.email, user.id, user.namespace]
          .join(" ")
          .toLowerCase()
          .includes(term)
      ),
    [users, term]
  )
  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / pagination.pageSize)
  )
  const pageIndex = Math.min(pagination.pageIndex, pageCount - 1)
  const pageRows = filtered.slice(
    pageIndex * pagination.pageSize,
    pageIndex * pagination.pageSize + pagination.pageSize
  )

  async function showSandboxes(user: User) {
    setBusy(user.id)
    setSandboxesLoaded(false)
    setSandboxList([])
    const result = await listAdminUserSandboxes(user.id)
    if ("error" in result) {
      toast.add({ title: result.error, type: "error" })
      setSandboxesLoaded(false)
    } else {
      setSandboxList(result.items)
      setSandboxesLoaded(true)
    }
    setBusy("")
  }

  function manage(user: User, next: keyof typeof actions) {
    setAction(next)
    setSelectedId(user.id)
    setQuotaValue(user.maxOwnedNamespaces?.toString() ?? "")
    setSandboxesLoaded(false)
    setSandboxList([])
    if (next === "sandboxes") void showSandboxes(user)
    setConfirmation(null)
    setRole(user.role)
    setEnabled(!user.disabled)
    setIssued(null)
    setRevokeTokenID("")
  }

  async function saveSettings() {
    setDisableProvisioning(false)
    setBusy("admin/settings")
    const result = await updateAdminSettings({
      defaultMaxOwnedNamespaces: Number(defaultQuota),
      provisioningEnabled: provEnabled,
      provisioningTenantLimit: Number(provTenantLimit),
      provisioningConcurrentLimit: Number(provConcurrentLimit),
    })
    if ("error" in result) {
      toast.add({ title: result.error, type: "error" })
    } else {
      setSettings(result.data)
      router.refresh()
      toast.add({ title: "Platform settings updated", type: "success" })
    }
    setBusy("")
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy("create")
    const result = await createAdminUser({
      email: email.trim(),
      namespace: namespace.trim(),
      ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
    })
    setBusy("")
    if ("error" in result) {
      toast.add({ title: result.error, type: "error" })
      return
    }
    setEmail("")
    setDisplayName("")
    setCreateOpen(false)
    router.refresh()
    toast.add({ title: "User created", type: "success" })
  }

  async function saveAccess() {
    if (!selected) return
    setBusy(selected.id)
    try {
      if (statusChanged && !enabled) {
        const result = await patchAdminUserDisabled({
          userId: selected.id,
          disabled: true,
        })
        if ("error" in result) throw new Error(result.error)
      }
      if (roleChanged) {
        const result = await patchAdminUserRole({
          userId: selected.id,
          role: role as "user" | "admin",
        })
        if ("error" in result) throw new Error(result.error)
      }
      if (statusChanged && enabled) {
        const result = await patchAdminUserDisabled({
          userId: selected.id,
          disabled: false,
        })
        if ("error" in result) throw new Error(result.error)
      }
      setSelectedId("")
      router.refresh()
      toast.add({ title: "User updated", type: "success" })
    } catch (cause) {
      toast.add({
        title: "Request failed",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy("")
      setConfirmation(null)
    }
  }

  return (
    <Tabs value={tab} onValueChange={changeTab} className="min-w-0 gap-6">
      <TabsList variant="line" aria-label="Administration settings">
        <TabsTrigger value="platform">Platform settings</TabsTrigger>
        <TabsTrigger value="users">Users</TabsTrigger>
      </TabsList>
      <TabsContent value="platform">
        <Card>
          <CardHeader>
            <CardTitle>Platform settings</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                if (settings.provisioningEnabled && !provEnabled) {
                  setDisableProvisioning(true)
                } else void saveSettings()
              }}
              className="grid gap-4"
            >
              <div className="grid gap-4 sm:grid-cols-4">
                <Field>
                  <FieldLabel htmlFor="sys-default-quota">
                    Default namespace quota
                  </FieldLabel>
                  <Input
                    id="sys-default-quota"
                    type="number"
                    min="0"
                    value={defaultQuota}
                    onChange={(event) => setDefaultQuota(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="sys-tenant-limit">
                    Tenant provisioning limit
                  </FieldLabel>
                  <Input
                    id="sys-tenant-limit"
                    type="number"
                    min="0"
                    value={provTenantLimit}
                    onChange={(event) => setProvTenantLimit(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="sys-concurrent-limit">
                    Concurrent provisioning
                  </FieldLabel>
                  <Input
                    id="sys-concurrent-limit"
                    type="number"
                    min="0"
                    value={provConcurrentLimit}
                    onChange={(event) =>
                      setProvConcurrentLimit(event.target.value)
                    }
                  />
                </Field>
                <Field
                  orientation="horizontal"
                  className="items-center justify-between self-end pb-2"
                >
                  <FieldLabel htmlFor="sys-prov-enabled">
                    Provisioning enabled
                  </FieldLabel>
                  <Switch
                    id="sys-prov-enabled"
                    checked={provEnabled}
                    onCheckedChange={setProvEnabled}
                  />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={busy !== ""}>
                  {busy === "admin/settings" ? "Saving…" : "Save settings"}
                </Button>
              </div>
            </form>
            <AlertDialog
              open={disableProvisioning}
              onOpenChange={(open) => {
                if (!open && !busy) setDisableProvisioning(false)
              }}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="wrap-anywhere">
                    Disable provisioning?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="wrap-anywhere">
                    This blocks new provisioning requests across all namespaces.
                    Other settings in this form will also be saved.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={!!busy}>
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={!!busy}
                    onClick={() => void saveSettings()}
                  >
                    Disable and save
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="users" className="grid min-w-0 gap-6">
        <div className="flex flex-wrap justify-between gap-2">
          <Input
            type="search"
            className="sm:max-w-sm"
            value={search}
            aria-label="Search users"
            placeholder="Search by name, email, ID, or namespace"
            onChange={(event) => {
              setSearch(event.target.value)
              setPagination((current) => ({ ...current, pageIndex: 0 }))
            }}
          />
          <Button onClick={() => setCreateOpen(true)}>
            <UserPlusIcon data-icon="inline-start" aria-hidden="true" />
            Create user
          </Button>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create user</DialogTitle>
              <DialogDescription>
                Choose an existing namespace.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={create}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="user-email">Email</FieldLabel>
                  <Input
                    id="user-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="user-display-name">
                      Display name (optional)
                    </FieldLabel>
                    <Input
                      id="user-display-name"
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      maxLength={80}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="user-namespace">Namespace</FieldLabel>
                    <Input
                      id="user-namespace"
                      value={namespace}
                      onChange={(event) => setNamespace(event.target.value)}
                      required
                    />
                  </Field>
                </div>
                <Button type="submit" disabled={busy !== "" || !email.trim()}>
                  {busy ? "Working…" : "Create user"}
                </Button>
              </FieldGroup>
            </form>
          </DialogContent>
        </Dialog>
        {!pageRows.length ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{term ? "No matching users" : "No users"}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <div className="min-w-0 border">
              <Table aria-label="Tenant users">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Namespace</TableHead>
                    <TableHead>Quota</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageRows.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <span className="block max-w-48 min-w-28 wrap-anywhere whitespace-normal">
                          {user.displayName || "-"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="block max-w-72 min-w-44 wrap-anywhere whitespace-normal">
                          {user.email}
                        </span>
                      </TableCell>
                      <TableCell>
                        <code className="block max-w-56 wrap-anywhere whitespace-normal">
                          {user.namespace}
                        </code>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {user.ownedNamespaces ?? 0}/
                        {user.effectiveMaxOwnedNamespaces ?? "-"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={user.disabled ? "disabled" : "enabled"}
                          label={user.disabled ? "Disabled" : "Enabled"}
                        />
                      </TableCell>
                      <TableCell>
                        {accountRoles[user.role] ?? user.role}
                      </TableCell>
                      <TableCell>
                        {user.created
                          ? new Date(user.created).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label={`Manage ${user.email}`}
                                disabled={!!busy}
                              />
                            }
                          >
                            <DotsThreeIcon weight="bold" aria-hidden="true" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuGroup>
                              {(
                                Object.keys(actions) as (keyof typeof actions)[]
                              ).map((key) => {
                                const Icon = actionIcons[key]
                                return (
                                  <DropdownMenuItem
                                    key={key}
                                    onClick={() => manage(user, key)}
                                  >
                                    <Icon aria-hidden="true" />
                                    {actions[key]}
                                  </DropdownMenuItem>
                                )
                              })}
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm">Rows per page</span>
                <Select
                  value={String(pagination.pageSize)}
                  onValueChange={(value) => {
                    if (value) {
                      setPagination({
                        pageSize: Number(value),
                        pageIndex: 0,
                      })
                    }
                  }}
                >
                  <SelectTrigger aria-label="Rows per page" size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {[10, 25, 50, 100].map((size) => (
                        <SelectItem key={size} value={String(size)}>
                          {size}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <span
                  aria-live="polite"
                  className="mr-2 text-sm text-muted-foreground"
                >
                  Page {pageIndex + 1} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pageIndex <= 0}
                  onClick={() =>
                    setPagination((current) => ({
                      ...current,
                      pageIndex: Math.max(0, current.pageIndex - 1),
                    }))
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pageIndex >= pageCount - 1}
                  onClick={() =>
                    setPagination((current) => ({
                      ...current,
                      pageIndex: Math.min(pageCount - 1, current.pageIndex + 1),
                    }))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
        <Dialog
          open={Boolean(selected)}
          onOpenChange={(open) => {
            if (!open && !busy) {
              setSelectedId("")
              setIssued(null)
              setRevokeTokenID("")
            }
          }}
        >
          {selected ? (
            <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{actions[action]}</DialogTitle>
                <DialogDescription className="wrap-anywhere">
                  {selected.displayName || selected.email}
                </DialogDescription>
              </DialogHeader>
              {action === "account" && (
                <FieldGroup>
                  <Field orientation="horizontal">
                    <FieldLabel htmlFor="user-role">Role</FieldLabel>
                    <Select
                      items={accountRoles}
                      value={role}
                      disabled={!!busy}
                      onValueChange={(next) => {
                        if (next) setRole(next)
                      }}
                    >
                      <SelectTrigger id="user-role" className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="user">
                            {accountRoles.user}
                          </SelectItem>
                          <SelectItem value="admin">
                            {accountRoles.admin}
                          </SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field orientation="horizontal">
                    <FieldLabel htmlFor="user-enabled">
                      Account enabled
                    </FieldLabel>
                    <Switch
                      id="user-enabled"
                      disabled={!!busy}
                      checked={enabled}
                      onCheckedChange={setEnabled}
                    />
                  </Field>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      disabled={!!busy}
                      onClick={() => setSelectedId("")}
                    >
                      Cancel
                    </Button>
                    <Button
                      disabled={!!busy || (!roleChanged && !statusChanged)}
                      onClick={() => setConfirmation("access")}
                    >
                      Save changes
                    </Button>
                  </DialogFooter>
                  <AlertDialog
                    open={confirmation === "access"}
                    onOpenChange={(open) => {
                      if (!open && !busy) setConfirmation(null)
                    }}
                  >
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="wrap-anywhere">
                          Update account access?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="wrap-anywhere">
                          {selected.email}
                          {roleChanged ? (
                            <span className="block">
                              {role === "admin"
                                ? "Grant platform admin access."
                                : "Remove platform admin access."}
                            </span>
                          ) : null}
                          {statusChanged ? (
                            <span className="block">
                              {enabled ? "Allow sign-in." : "Block sign-in."}
                            </span>
                          ) : null}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={!!busy}>
                          Back
                        </AlertDialogCancel>
                        <AlertDialogAction
                          variant={
                            statusChanged && !enabled
                              ? "destructive"
                              : "default"
                          }
                          disabled={!!busy}
                          onClick={() => void saveAccess()}
                        >
                          {busy ? "Saving…" : "Confirm changes"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </FieldGroup>
              )}
              {action === "quota" && (
                <form
                  onSubmit={(event) => {
                    event.preventDefault()
                    void (async () => {
                      setBusy(selected.id)
                      const result = await patchAdminUserQuota({
                        userId: selected.id,
                        maxOwnedNamespaces:
                          quotaValue.trim() === "" ? null : Number(quotaValue),
                      })
                      setBusy("")
                      if ("error" in result) {
                        toast.add({ title: result.error, type: "error" })
                        return
                      }
                      router.refresh()
                      toast.add({ title: "Quota updated", type: "success" })
                    })()
                  }}
                >
                  <Field>
                    <FieldLabel htmlFor="user-quota">
                      Max owned namespaces
                    </FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id="user-quota"
                        type="number"
                        min="0"
                        value={quotaValue}
                        onChange={(event) => setQuotaValue(event.target.value)}
                        placeholder="Platform default"
                      />
                      <Button
                        type="submit"
                        disabled={
                          !!busy ||
                          quotaValue ===
                            (selected.maxOwnedNamespaces?.toString() ?? "")
                        }
                      >
                        Save quota
                      </Button>
                    </div>
                    <FieldDescription>
                      Leave blank to use the platform default.
                    </FieldDescription>
                  </Field>
                </form>
              )}
              {action === "sandboxes" && (
                <div className="grid gap-3">
                  {busy === selected.id ? (
                    <Skeleton
                      className="h-24 w-full"
                      aria-label="Loading sandboxes"
                    />
                  ) : !sandboxesLoaded ? (
                    <Button
                      variant="outline"
                      disabled={!!busy}
                      onClick={() => void showSandboxes(selected)}
                    >
                      Retry loading sandboxes
                    </Button>
                  ) : sandboxList.length ? (
                    sandboxList.map((item) => (
                      <div
                        key={item.name}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="wrap-anywhere">
                          {item.name}{" "}
                          <StatusBadge status={item.phase ?? undefined} />
                        </span>
                        <AlertDialog>
                          <AlertDialogTrigger
                            render={
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={!!busy}
                              />
                            }
                          >
                            Delete
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle className="wrap-anywhere">
                                Delete {item.name}?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This permanently deletes the sandbox and its
                                workspace.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel disabled={!!busy}>
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                variant="destructive"
                                disabled={!!busy}
                                onClick={() =>
                                  void (async () => {
                                    setBusy(selected.id)
                                    const result = await deleteAdminUserSandbox(
                                      {
                                        userId: selected.id,
                                        name: item.name,
                                      }
                                    )
                                    setBusy("")
                                    if ("error" in result) {
                                      toast.add({
                                        title: result.error,
                                        type: "error",
                                      })
                                      return
                                    }
                                    setSandboxList((current) =>
                                      current.filter(
                                        (s) => s.name !== item.name
                                      )
                                    )
                                    router.refresh()
                                    toast.add({
                                      title: "Sandbox deleted",
                                      type: "success",
                                    })
                                  })()
                                }
                              >
                                Delete sandbox
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    ))
                  ) : (
                    <Empty>
                      <EmptyHeader>
                        <EmptyTitle>No sandboxes</EmptyTitle>
                      </EmptyHeader>
                    </Empty>
                  )}
                </div>
              )}
              {action === "tokens" && (
                <FieldGroup>
                  {issued ? (
                    <Field>
                      <FieldLabel htmlFor="issued-token">
                        New API token
                      </FieldLabel>
                      <Input
                        id="issued-token"
                        readOnly
                        value={issued.token}
                        onFocus={(event) => event.target.select()}
                      />
                      <FieldDescription>
                        Copy this token now. It appears only once.
                      </FieldDescription>
                    </Field>
                  ) : (
                    <Button
                      disabled={!!busy}
                      onClick={() => setConfirmation("issue")}
                    >
                      Issue token
                    </Button>
                  )}
                  <Field>
                    <FieldLabel htmlFor="revoke-token-id">Token ID</FieldLabel>
                    <Input
                      id="revoke-token-id"
                      value={revokeTokenID}
                      onChange={(event) => setRevokeTokenID(event.target.value)}
                    />
                    <Button
                      variant="destructive"
                      disabled={!!busy || !revokeTokenID.trim()}
                      onClick={() => setConfirmation("revoke")}
                    >
                      Revoke token
                    </Button>
                  </Field>
                  <AlertDialog
                    open={confirmation === "issue"}
                    onOpenChange={(open) => {
                      if (!open && !busy) setConfirmation(null)
                    }}
                  >
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="wrap-anywhere">
                          Issue API token?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="wrap-anywhere">
                          Anyone with this token can make requests as{" "}
                          {selected.email}.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={!!busy}>
                          Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                          disabled={!!busy}
                          onClick={() =>
                            void (async () => {
                              setConfirmation(null)
                              setBusy(selected.id)
                              const result = await issueAdminUserToken(
                                selected.id
                              )
                              setBusy("")
                              if ("error" in result) {
                                toast.add({
                                  title: result.error,
                                  type: "error",
                                })
                                return
                              }
                              setIssued(result.data)
                              setRevokeTokenID("")
                              toast.add({
                                title: "API token issued",
                                type: "success",
                              })
                            })()
                          }
                        >
                          Issue token
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  <AlertDialog
                    open={confirmation === "revoke"}
                    onOpenChange={(open) => {
                      if (!open && !busy) setConfirmation(null)
                    }}
                  >
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="wrap-anywhere">
                          Revoke token {revokeTokenID.trim()}?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="wrap-anywhere">
                          Clients using this token for {selected.email} will
                          lose access.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={!!busy}>
                          Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          disabled={!!busy}
                          onClick={() =>
                            void (async () => {
                              setConfirmation(null)
                              setBusy(selected.id)
                              const result = await revokeAdminUserToken({
                                userId: selected.id,
                                tokenId: revokeTokenID.trim(),
                              })
                              setBusy("")
                              if ("error" in result) {
                                toast.add({
                                  title: result.error,
                                  type: "error",
                                })
                                return
                              }
                              if (issued?.id === revokeTokenID.trim()) {
                                setIssued(null)
                              }
                              setRevokeTokenID("")
                              toast.add({
                                title: "Token revoked",
                                type: "success",
                              })
                            })()
                          }
                        >
                          Revoke token
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </FieldGroup>
              )}
            </DialogContent>
          ) : null}
        </Dialog>
      </TabsContent>
    </Tabs>
  )
}
