"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useActionState, useMemo, useRef, useState } from "react"
import {
  DotsThreeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@phosphor-icons/react"

import { cancelTask, createTask, loadTasks } from "@/app/actions/resources"
import { CredentialName } from "@/components/credential-name"
import { CredentialSelect } from "@/components/credential-select"
import { LoadError } from "@/components/load-error"
import { MarkdownField } from "@/components/markdown-field"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { toast } from "@/components/ui/toast"
import { formatRelativeTime } from "@/lib/relative-time"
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
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  FieldLegend,
  FieldSet,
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
import {
  attributionLabel,
  credentialLabel,
  type Attribution,
  type ProviderCredential,
} from "@/lib/credential-label"
import { resolveHarnessProvider } from "@/lib/harness-provider"

export type TaskRow = Attribution & {
  id: string
  prompt: string
  status: string
  namespace?: string | null
  agentName?: string
  agentId?: string
  workspaceName?: string
  modelName?: string
  credentialId?: string
  credentialName?: string
  credentialService?: string
  createdAt?: string
  usedInputTokens?: number
  usedOutputTokens?: number
  usedCachedTokens?: number
  usedTurns?: number
  usedCostCents?: number
  maxTotalTokens?: number
  maxCostCents?: number
  maxTurns?: number
  userId?: string
}

export type TaskAgent = {
  id: string
  name: string
  harnessId: string
  enabled: boolean
  credentialId?: string
  credentialName?: string
  credentialService?: string
}

export type TaskCredential = ProviderCredential

const activeStatuses = new Set([
  "pending",
  "running",
  "queued",
  "waiting_for_input",
  "verifying",
])
const batchSize = 100

const statusItems = {
  all: "All statuses",
  pending: "Pending",
  running: "Running",
  waiting_for_input: "Waiting for input",
  verifying: "Verifying",
  succeeded: "Succeeded",
  failed: "Failed",
  cancelled: "Cancelled",
  BudgetExceeded: "Budget exceeded",
  TestTamperingDetected: "Tampering detected",
} as const

function taskTitle(task: TaskRow) {
  const prompt = task.prompt.trim().replace(/\s+/g, " ")
  return prompt || task.workspaceName || "Scratch workspace"
}

function formatTaskTokens(task: TaskRow): string {
  const total =
    (task.usedInputTokens ?? 0) +
    (task.usedOutputTokens ?? 0) +
    (task.usedCachedTokens ?? 0)
  if (total === 0 && !task.maxTotalTokens) return "-"
  return task.maxTotalTokens
    ? `${total.toLocaleString()} / ${task.maxTotalTokens.toLocaleString()}`
    : total.toLocaleString()
}

function formatTaskCost(task: TaskRow): string {
  const used = task.usedCostCents ?? 0
  if (used === 0 && !task.maxCostCents) return "-"
  const usedStr = `$${(used / 100).toFixed(4)}`
  return task.maxCostCents
    ? `${usedStr} / $${(task.maxCostCents / 100).toFixed(2)}`
    : usedStr
}

export function TaskSubmitForm({
  agents,
  credentials,
  onCancel,
  page = false,
}: {
  agents: TaskAgent[]
  credentials: TaskCredential[]
  onCancel: () => void
  page?: boolean
}) {
  const enabledAgents = agents.filter((agent) => agent.enabled !== false)
  const defaultAgent =
    enabledAgents.find((agent) => agent.enabled !== false)?.id ?? ""
  const [agentId, setAgentId] = useState(defaultAgent)
  const [credentialId, setCredentialId] = useState("")
  const [prompt, setPrompt] = useState("")
  const [workspaceName, setWorkspaceName] = useState("")
  const [targetBranch, setTargetBranch] = useState("")
  const [modelName, setModelName] = useState("")
  const [maxAttempts, setMaxAttempts] = useState("")
  const [maxTotalTokens, setMaxTotalTokens] = useState("")
  const [maxCostCents, setMaxCostCents] = useState("")
  const [maxTurns, setMaxTurns] = useState("")
  const [testOracle, setTestOracle] = useState("")
  const submissionRef = useRef<{ payload: string; key: string } | null>(null)
  const keyInputRef = useRef<HTMLInputElement>(null)
  const [state, action] = useActionState(createTask, null)

  function prepareIdempotencyKey() {
    const parsedOracle = testOracle
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean)
    const payload = JSON.stringify({
      workspaceName: workspaceName.trim(),
      prompt,
      agentId,
      ...(credentialId ? { credentialId } : {}),
      ...(modelName.trim() ? { modelName: modelName.trim() } : {}),
      ...(targetBranch ? { targetBranch } : {}),
      ...(maxAttempts ? { maxAttempts: Number(maxAttempts) } : {}),
      ...(maxTotalTokens ? { maxTotalTokens: Number(maxTotalTokens) } : {}),
      ...(maxCostCents ? { maxCostCents: Number(maxCostCents) } : {}),
      ...(maxTurns ? { maxTurns: Number(maxTurns) } : {}),
      ...(parsedOracle.length ? { testOracle: parsedOracle } : {}),
    })
    const key =
      submissionRef.current?.payload === payload
        ? submissionRef.current.key
        : crypto.randomUUID()
    submissionRef.current = { payload, key }
    if (keyInputRef.current) keyInputRef.current.value = key
  }

  const selectedAgent = enabledAgents.find((agent) => agent.id === agentId)
  const inherited = selectedAgent?.credentialId
    ? credentials.find((item) => item.id === selectedAgent.credentialId)
    : undefined
  const agentCredentialLabel = selectedAgent?.credentialId
    ? [
        "Use agent credential",
        credentialLabel({
          credentialName: selectedAgent.credentialName || inherited?.name,
          credentialService:
            selectedAgent.credentialService || inherited?.service,
        }),
      ]
        .filter(Boolean)
        .join(": ")
    : undefined
  const selectedHarness = selectedAgent?.harnessId.toLowerCase() ?? ""
  const agentProvider = resolveHarnessProvider(selectedAgent?.harnessId ?? "")
  const taskCredentials = credentials.filter(
    (item) =>
      item.id !== selectedAgent?.credentialId &&
      (item.service === "openai" || item.service === "anthropic") &&
      item.scope !== "sandbox" &&
      (!agentProvider || item.service === agentProvider)
  )
  const knownProviderHarness = [
    "codex",
    "claude",
    "claude-code",
    "opencode",
    "hermes",
  ].includes(selectedHarness)
  const needsCredential = Boolean(
    selectedAgent && !selectedAgent.credentialId && knownProviderHarness
  )

  const summaryRows: [string, string][] = [
    ["Agent", selectedAgent?.name || "None"],
    ["Workspace", workspaceName.trim() || "Scratch"],
    [
      "Credential",
      credentialId
        ? credentials.find((item) => item.id === credentialId)?.name ||
          credentialId
        : selectedAgent?.credentialId
          ? "Agent default"
          : "None",
    ],
    ["Model", modelName.trim() || "Agent default"],
    ["Attempts", maxAttempts || "1"],
  ]
  const submitDisabled =
    !enabledAgents.some((agent) => agent.enabled !== false) ||
    (needsCredential && !credentialId)

  return (
    <form
      className={
        page
          ? "grid min-w-0 gap-6 pb-20 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:pb-0"
          : "flex min-h-0 flex-1 flex-col"
      }
      action={action}
      onSubmit={prepareIdempotencyKey}
    >
      <input ref={keyInputRef} type="hidden" name="idempotencyKey" value="" />
      <div className={page ? "min-w-0" : "min-h-0 flex-1 overflow-y-auto pr-2"}>
        <FieldGroup className="pb-4">
          <Field>
            <FieldLabel htmlFor="task-workspace">
              Workspace name (optional)
            </FieldLabel>
            <Input
              id="task-workspace"
              name="workspaceName"
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              placeholder="Leave blank for scratch workspace"
            />
          </Field>
          <MarkdownField
            id="task-prompt"
            name="prompt"
            label="Prompt"
            value={prompt}
            onChange={setPrompt}
            rows={5}
            required
          />
          <FieldSet className="min-w-0">
            <FieldLegend>Task options</FieldLegend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="task-agent">Agent</FieldLabel>
                <Select
                  value={agentId}
                  onValueChange={(value) => {
                    if (!value) return
                    setAgentId(value)
                    setCredentialId("")
                  }}
                >
                  <SelectTrigger id="task-agent" className="w-full">
                    <SelectValue placeholder="Choose an agent">
                      {(value) =>
                        value
                          ? selectedAgent?.name || "Unavailable agent"
                          : "Choose an agent"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {enabledAgents.map((agent) => (
                        <SelectItem key={agent.id} value={agent.id}>
                          {agent.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <input type="hidden" name="agentId" value={agentId} />
                <FieldDescription>
                  {enabledAgents.length
                    ? "Select the agent for this task."
                    : "Create an agent before submitting a task."}
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="task-branch">
                  Target branch (optional)
                </FieldLabel>
                <Input
                  id="task-branch"
                  name="targetBranch"
                  value={targetBranch}
                  onChange={(event) => setTargetBranch(event.target.value)}
                />
              </Field>
              {selectedAgent &&
              (selectedHarness !== "shell" || selectedAgent.credentialId) ? (
                <Field>
                  <FieldLabel htmlFor="task-credential">
                    Provider credential
                    {needsCredential ? "" : " override (optional)"}
                  </FieldLabel>
                  <CredentialSelect
                    id="task-credential"
                    value={credentialId}
                    onChange={setCredentialId}
                    credentials={taskCredentials}
                    defaultLabel={agentCredentialLabel}
                    defaultBinding={
                      selectedAgent?.credentialId ? selectedAgent : undefined
                    }
                  />
                  {credentialId ? (
                    <input
                      type="hidden"
                      name="credentialId"
                      value={credentialId}
                    />
                  ) : null}
                  <FieldDescription>
                    {needsCredential
                      ? taskCredentials.length
                        ? "Select a credential to run this task."
                        : "Add a compatible provider credential under Credentials."
                      : "Defaults to the agent’s credential."}
                  </FieldDescription>
                </Field>
              ) : null}
              <Field>
                <FieldLabel htmlFor="task-model">
                  Model override (optional)
                </FieldLabel>
                <Input
                  id="task-model"
                  name="modelName"
                  value={modelName}
                  onChange={(event) => setModelName(event.target.value)}
                  placeholder="Use agent or credential default"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="task-attempts">
                  Maximum attempts (optional)
                </FieldLabel>
                <Input
                  id="task-attempts"
                  name="maxAttempts"
                  type="number"
                  min="1"
                  value={maxAttempts}
                  onChange={(event) => setMaxAttempts(event.target.value)}
                />
              </Field>
            </div>
          </FieldSet>
          <FieldSet className="min-w-0">
            <FieldLegend>Limits &amp; test oracle (optional)</FieldLegend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="task-max-tokens">Max tokens</FieldLabel>
                <Input
                  id="task-max-tokens"
                  name="maxTotalTokens"
                  type="number"
                  min="1"
                  value={maxTotalTokens}
                  onChange={(event) => setMaxTotalTokens(event.target.value)}
                  placeholder="Unlimited"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="task-max-cost">
                  Max cost (cents)
                </FieldLabel>
                <Input
                  id="task-max-cost"
                  name="maxCostCents"
                  type="number"
                  min="1"
                  value={maxCostCents}
                  onChange={(event) => setMaxCostCents(event.target.value)}
                  placeholder="Unlimited"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="task-max-turns">Max turns</FieldLabel>
                <Input
                  id="task-max-turns"
                  name="maxTurns"
                  type="number"
                  min="1"
                  value={maxTurns}
                  onChange={(event) => setMaxTurns(event.target.value)}
                  placeholder="Unlimited"
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="task-test-oracle">
                Test oracle patterns (optional)
              </FieldLabel>
              <Input
                id="task-test-oracle"
                name="testOracle"
                value={testOracle}
                onChange={(event) => setTestOracle(event.target.value)}
                placeholder="tests/, *_test.go"
              />
            </Field>
          </FieldSet>
          {state?.error ? (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}
        </FieldGroup>
      </div>
      {page ? (
        <>
          <div className="flex min-w-0 flex-col gap-2 xl:sticky xl:top-4">
            <Card>
              <CardHeader>
                <CardTitle>Summary</CardTitle>
                <CardAction className="max-w-32 truncate text-xs text-muted-foreground">
                  {selectedAgent?.name || "No agent"}
                </CardAction>
              </CardHeader>
              <CardContent>
                <dl className="flex flex-col gap-3 text-xs">
                  {summaryRows.map(([label, value]) => (
                    <div
                      key={label}
                      className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3"
                    >
                      <dt className="shrink-0 text-muted-foreground">
                        {label}
                      </dt>
                      <dd
                        className="min-w-0 font-mono wrap-anywhere sm:text-right"
                        title={value}
                      >
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
              <CardFooter className="hidden flex-col gap-2 xl:flex">
                <SubmitButton
                  className="w-full"
                  pendingLabel="Submitting"
                  disabled={submitDisabled}
                >
                  Submit task
                </SubmitButton>
                <Button
                  className="w-full"
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/tasks" />}
                >
                  Cancel
                </Button>
              </CardFooter>
            </Card>
          </div>
          <div className="sticky bottom-0 z-20 col-span-full -mx-4 border-t bg-background/95 px-4 py-3 backdrop-blur-sm lg:-mx-8 lg:px-8 xl:hidden">
            <div className="flex gap-2">
              <SubmitButton
                className="flex-1"
                pendingLabel="Submitting"
                disabled={submitDisabled}
              >
                Submit task
              </SubmitButton>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/tasks" />}
              >
                Cancel
              </Button>
            </div>
          </div>
        </>
      ) : (
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <SubmitButton pendingLabel="Submitting…" disabled={submitDisabled}>
            Submit task
          </SubmitButton>
        </DialogFooter>
      )}
    </form>
  )
}

function TaskTable({
  tasks,
  platform,
  showActions,
  canCancelTask,
  onCancel,
  emptyTitle,
  label,
}: {
  tasks: TaskRow[]
  platform: boolean
  showActions: boolean
  canCancelTask: (task: TaskRow) => boolean
  onCancel: (id: string) => void
  emptyTitle: string
  label: string
}) {
  if (!tasks.length) {
    return (
      <Empty className="border-y">
        <EmptyHeader>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="min-w-0 border">
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-full min-w-0">Task</TableHead>
            {platform ? (
              <TableHead className="hidden w-36 lg:table-cell">
                Namespace
              </TableHead>
            ) : null}
            <TableHead className="w-28 whitespace-nowrap">Status</TableHead>
            <TableHead className="hidden w-36 lg:table-cell">Agent</TableHead>
            <TableHead className="hidden w-36 lg:table-cell">
              Submitted
            </TableHead>
            <TableHead className="hidden w-36 xl:table-cell">
              Workspace
            </TableHead>
            <TableHead className="hidden w-32 2xl:table-cell">
              Credential
            </TableHead>
            <TableHead className="hidden w-28 2xl:table-cell">Usage</TableHead>
            {showActions ? (
              <TableHead className="w-12 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => (
            <TableRow key={task.id}>
              <TableCell className="min-w-0 whitespace-normal">
                <div className="min-w-0">
                  <Link
                    className="line-clamp-2 font-medium hover:underline"
                    href={`/tasks/${encodeURIComponent(task.id)}`}
                    title={task.prompt}
                  >
                    {taskTitle(task)}
                  </Link>
                  <span
                    className="block truncate font-mono text-xs text-muted-foreground"
                    title={task.id}
                  >
                    {task.id}
                  </span>
                </div>
              </TableCell>
              {platform ? (
                <TableCell className="hidden min-w-0 truncate lg:table-cell">
                  {task.namespace?.trim() || "-"}
                </TableCell>
              ) : null}
              <TableCell>
                <StatusBadge status={task.status} />
              </TableCell>
              <TableCell className="hidden min-w-0 lg:table-cell">
                <div className="min-w-0">
                  {task.agentId ? (
                    <Link
                      className="block truncate hover:underline"
                      href={`/agents/${encodeURIComponent(task.agentId)}`}
                      title={task.agentName || "Unnamed agent"}
                    >
                      {task.agentName || "Unnamed agent"}
                    </Link>
                  ) : (
                    <span className="block truncate">
                      {task.agentName || "-"}
                    </span>
                  )}
                  {task.modelName ? (
                    <span
                      className="block truncate text-xs text-muted-foreground"
                      title={task.modelName}
                    >
                      {task.modelName}
                    </span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="hidden min-w-0 lg:table-cell">
                <div className="min-w-0 text-muted-foreground">
                  <span
                    className="block truncate"
                    title={
                      task.createdAt
                        ? new Date(task.createdAt).toLocaleString()
                        : undefined
                    }
                  >
                    {task.createdAt ? formatRelativeTime(task.createdAt) : "-"}
                  </span>
                  {attributionLabel(task) ? (
                    <span
                      className="block truncate text-xs"
                      title={attributionLabel(task)}
                    >
                      {attributionLabel(task)}
                    </span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="hidden min-w-0 xl:table-cell">
                {task.workspaceName ? (
                  <span
                    className="block truncate font-mono text-xs"
                    title={task.workspaceName}
                  >
                    {task.workspaceName}
                  </span>
                ) : (
                  <span className="block truncate text-muted-foreground">
                    Scratch workspace
                  </span>
                )}
              </TableCell>
              <TableCell className="hidden 2xl:table-cell">
                <CredentialName
                  binding={task}
                  id={task.credentialId}
                  fallback="-"
                />
              </TableCell>
              <TableCell className="hidden 2xl:table-cell">
                <div className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                  <div>{formatTaskTokens(task)} tok</div>
                  {task.usedCostCents || task.maxCostCents ? (
                    <div>{formatTaskCost(task)}</div>
                  ) : null}
                </div>
              </TableCell>
              {showActions ? (
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${task.id}`}
                        />
                      }
                    >
                      <DotsThreeIcon weight="bold" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuItem
                          render={
                            <Link
                              href={`/tasks/${encodeURIComponent(task.id)}`}
                            />
                          }
                        >
                          View
                        </DropdownMenuItem>
                        {task.agentId ? (
                          <DropdownMenuItem
                            render={
                              <Link
                                href={`/agents/${encodeURIComponent(task.agentId)}`}
                              />
                            }
                          >
                            Agent
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuGroup>
                      {activeStatuses.has(task.status.toLowerCase()) &&
                      canCancelTask(task) ? (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => onCancel(task.id)}
                            >
                              Cancel
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function TasksConsole({
  tasks: initialTasks,
  hasMore: initialHasMore = false,
  agents,
  credentials = [],
  platform = false,
  userId = "",
  canManageNamespace = false,
  initialCreateOpen = false,
  initialLoadFailed = false,
}: {
  tasks: TaskRow[]
  hasMore?: boolean
  agents: TaskAgent[]
  credentials?: TaskCredential[]
  platform?: boolean
  userId?: string
  canManageNamespace?: boolean
  initialCreateOpen?: boolean
  initialLoadFailed?: boolean
}) {
  const router = useRouter()
  const [tasks, setTasks] = useState(initialTasks)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [createOpen, setCreateOpen] = useState(initialCreateOpen)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [target, setTarget] = useState<string | null>(null)
  const [cancelBusy, setCancelBusy] = useState(false)
  const [paging, setPaging] = useState(false)
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })
  const [seed, setSeed] = useState({
    tasks: initialTasks,
    hasMore: initialHasMore,
  })
  const { pageIndex, pageSize } = pagination

  if (seed.tasks !== initialTasks || seed.hasMore !== initialHasMore) {
    setSeed({ tasks: initialTasks, hasMore: initialHasMore })
    setTasks(initialTasks)
    setHasMore(initialHasMore)
    setPagination({ pageIndex: 0, pageSize })
  }

  const visibleTasks = useMemo(() => {
    const term = search.trim().toLowerCase()
    return tasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false
      if (!term) return true
      return [task.prompt, task.id, task.agentName, task.workspaceName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term)
    })
  }, [search, statusFilter, tasks])
  const hasActiveFilter = Boolean(search.trim() || statusFilter !== "all")
  const activeTasks = useMemo(
    () =>
      visibleTasks.filter((task) =>
        activeStatuses.has(task.status.toLowerCase())
      ),
    [visibleTasks]
  )
  const finishedTasks = useMemo(
    () =>
      visibleTasks.filter(
        (task) => !activeStatuses.has(task.status.toLowerCase())
      ),
    [visibleTasks]
  )
  const pageCount = Math.max(1, Math.ceil(finishedTasks.length / pageSize))
  const canCancelTask = (task: TaskRow) =>
    canManageNamespace || (Boolean(userId) && task.userId === userId)
  const historyPage = finishedTasks.slice(
    pageIndex * pageSize,
    pageIndex * pageSize + pageSize
  )

  async function showHistoryPage(index: number, size: number) {
    if (paging) return
    const end = (index + 1) * size
    let nextIndex = index
    if (hasMore && finishedTasks.length <= end) {
      setPaging(true)
      try {
        const rows = new Map(tasks.map((task) => [task.id, task]))
        let count = finishedTasks.length
        let offset = tasks.length
        let more = true
        while (more && count <= end) {
          const result = await loadTasks(offset)
          if ("error" in result) {
            toast.add({
              title: "Could not load older tasks",
              description: result.error,
              type: "error",
            })
            return
          }
          const batch = result.tasks ?? []
          offset += batch.length
          more = batch.length === batchSize
          const before = rows.size
          for (const task of batch) {
            if (rows.has(task.id)) continue
            rows.set(task.id, task as TaskRow)
            if (!activeStatuses.has(task.status.toLowerCase())) count++
          }
          if (rows.size === before) more = false
        }
        setTasks([...rows.values()])
        setHasMore(more)
        nextIndex = Math.min(index, Math.max(0, Math.ceil(count / size) - 1))
      } finally {
        setPaging(false)
      }
    }
    setPagination({ pageIndex: nextIndex, pageSize: size })
  }

  return (
    <div className="grid min-w-0 gap-6">
      <AlertDialog
        open={Boolean(target)}
        onOpenChange={(open) => {
          if (!open && !cancelBusy) setTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="wrap-anywhere">
              Cancel task {target}?
            </AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              This stops the run. You can’t resume it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!cancelBusy}>
              Keep running
            </AlertDialogCancel>
            <form
              action={async (formData) => {
                setCancelBusy(true)
                try {
                  const result = await cancelTask(formData)
                  if (result && "error" in result) {
                    toast.add({
                      title: "Could not cancel task",
                      description: result.error,
                      type: "error",
                    })
                    return
                  }
                  toast.add({
                    title: "Task cancellation requested",
                    type: "success",
                  })
                  router.refresh()
                } finally {
                  setCancelBusy(false)
                  setTarget(null)
                }
              }}
            >
              <input type="hidden" name="id" value={target ?? ""} />
              <AlertDialogAction
                type="submit"
                variant="destructive"
                disabled={!!cancelBusy}
              >
                Cancel task
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {!platform && (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-3xl font-medium tracking-tight">Tasks</h1>
            <Button
              className="sm:shrink-0"
              nativeButton={false}
              disabled={paging}
              render={<Link href="/tasks/new" />}
            >
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              Submit task
            </Button>
          </header>
          {(hasActiveFilter || tasks.length > 0) && (
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <InputGroup className="w-full sm:max-w-xs">
                <InputGroupAddon>
                  <MagnifyingGlassIcon aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  type="search"
                  aria-label="Search tasks"
                  placeholder="Search tasks"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </InputGroup>
              <Select
                items={statusItems}
                value={statusFilter}
                onValueChange={(next) => {
                  if (next) setStatusFilter(next)
                }}
              >
                <SelectTrigger
                  className="w-full sm:w-44"
                  aria-label="Filter by status"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {Object.entries(statusItems).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {hasActiveFilter ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("")
                    setStatusFilter("all")
                  }}
                >
                  Clear
                </Button>
              ) : null}
            </div>
          )}
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogContent className="flex max-h-[min(90dvh,52rem)] flex-col overflow-hidden sm:w-[calc(100%-2rem)] sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Submit a task</DialogTitle>
                <DialogDescription>
                  Choose a workspace or start with an empty one.
                </DialogDescription>
              </DialogHeader>
              <TaskSubmitForm
                key={createOpen ? "open" : "closed"}
                agents={agents}
                credentials={credentials}
                onCancel={() => setCreateOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </>
      )}

      <section className="min-w-0">
        {initialLoadFailed ? (
          <LoadError
            title="Could not load tasks"
            message="Check your connection or retry."
            onRetry={() => router.refresh()}
          />
        ) : tasks.length ? (
          <div className="grid min-w-0 gap-8">
            {activeTasks.length > 0 && (
              <section
                className="min-w-0"
                aria-labelledby="active-tasks-heading"
              >
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h3 id="active-tasks-heading" className="text-sm font-medium">
                    Active runs
                  </h3>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {activeTasks.length}
                  </span>
                </div>
                <TaskTable
                  tasks={activeTasks}
                  platform={platform}
                  showActions={!platform}
                  canCancelTask={canCancelTask}
                  onCancel={setTarget}
                  emptyTitle="No active runs"
                  label="Active runs"
                />
              </section>
            )}
            <section
              className="flex min-w-0 flex-col gap-3"
              aria-labelledby="task-history-heading"
            >
              <h3 id="task-history-heading" className="text-sm font-medium">
                History
              </h3>
              <TaskTable
                tasks={historyPage}
                platform={platform}
                showActions={false}
                canCancelTask={canCancelTask}
                onCancel={setTarget}
                emptyTitle="No finished runs"
                label="Task history"
              />
              {(finishedTasks.length > 0 || hasMore) && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">Rows per page</span>
                    <Select
                      disabled={cancelBusy || paging}
                      value={String(pageSize)}
                      onValueChange={(value) => {
                        if (value) void showHistoryPage(0, Number(value))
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
                      Page {pageIndex + 1}
                      {!hasMore && ` of ${pageCount}`}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={cancelBusy || paging || pageIndex <= 0}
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
                      disabled={
                        cancelBusy ||
                        paging ||
                        (!hasMore && pageIndex + 1 >= pageCount)
                      }
                      onClick={() =>
                        void showHistoryPage(pageIndex + 1, pageSize)
                      }
                    >
                      {paging ? "Loading…" : "Next"}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          </div>
        ) : (
          <Empty className="border-y">
            <EmptyHeader>
              <EmptyTitle>No tasks yet</EmptyTitle>
              {!platform && (
                <EmptyDescription>
                  Submit a task to start an agent run.
                </EmptyDescription>
              )}
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  )
}
