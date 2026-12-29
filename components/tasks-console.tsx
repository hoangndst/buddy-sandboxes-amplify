"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  CaretDownIcon,
  DotsThreeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@phosphor-icons/react"

import { cancelTask, createTask } from "@/app/actions/resources"
import { CredentialName } from "@/components/credential-name"
import { CredentialSelect } from "@/components/credential-select"
import { LoadError } from "@/components/load-error"
import { ControlSkeleton, TableSkeleton } from "@/components/loading-content"
import { loadClientJson } from "@/lib/client-load"
import { MarkdownField } from "@/components/markdown-field"
import { SubmitButton } from "@/components/submit-button"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@/components/ui/progress"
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
import { Separator } from "@/components/ui/separator"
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
import { inWorkspace } from "@/lib/agent-workspace"
import { buddyClient, buddyClientError } from "@/lib/buddy-client"
import { Spinner } from "@/components/ui/spinner"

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
  ownerKind?: string | null
  ownerNamespace?: string | null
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

function taskTokenTotal(task: TaskRow) {
  return (
    (task.usedInputTokens ?? 0) +
    (task.usedOutputTokens ?? 0) +
    (task.usedCachedTokens ?? 0)
  )
}

function SectionLegend({ step, title }: { step: number; title: string }) {
  return (
    <FieldLegend className="flex items-center gap-2">
      <Badge variant="outline" className="font-mono tabular-nums">
        {step}
      </Badge>
      {title}
    </FieldLegend>
  )
}

function formatTaskTokens(task: TaskRow): string {
  const total = taskTokenTotal(task)
  if (total === 0 && !task.maxTotalTokens) return "-"
  return task.maxTotalTokens
    ? `${total.toLocaleString()} / ${task.maxTotalTokens.toLocaleString()}`
    : total.toLocaleString()
}

function formatTaskCost(task: TaskRow): string {
  const used = task.usedCostCents ?? 0
  const totalTokens = taskTokenTotal(task)
  if (used === 0 && !task.maxCostCents)
    return totalTokens > 0 ? "Not tracked" : "-"
  const usedStr = used === 0 ? "Not tracked" : `$${(used / 100).toFixed(4)}`
  return task.maxCostCents
    ? `${usedStr} / $${(task.maxCostCents / 100).toFixed(2)}`
    : usedStr
}

export function TaskSubmitForm({
  agents: seededAgents,
  credentials: seededCredentials,
  namespace = "",
  canManageNamespace = false,
}: {
  agents?: TaskAgent[]
  credentials?: TaskCredential[]
  namespace?: string
  canManageNamespace?: boolean
}) {
  const [agents, setAgents] = useState<TaskAgent[] | undefined>(seededAgents)
  const [credentials, setCredentials] = useState<TaskCredential[] | undefined>(
    seededCredentials
  )
  const loadedAgents = agents ?? []
  const loadedCredentials = credentials ?? []
  const enabledAgents = loadedAgents.filter((agent) => agent.enabled !== false)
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
  useEffect(() => {
    if (!state?.error) return
    toast.add({
      title: "Could not submit task",
      description: state.error,
      type: "error",
    })
  }, [state])
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [checkingProvider, setCheckingProvider] = useState(false)

  useEffect(() => {
    if (seededAgents && seededCredentials) return
    const controller = new AbortController()
    if (!seededCredentials) {
      loadClientJson<{ items?: TaskCredential[] }>("credentials", {
        signal: controller.signal,
      })
        .then((data) => {
          if (!controller.signal.aborted) setCredentials(data.items ?? [])
        })
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return
          setCredentials([])
          toast.add({
            title: "Could not load provider credentials",
            description: cause instanceof Error ? cause.message : undefined,
            type: "error",
          })
        })
    }
    if (!seededAgents) {
      loadClientJson<{ agents?: TaskAgent[]; items?: TaskAgent[] }>("agents", {
        signal: controller.signal,
      })
        .then((data) => {
          if (controller.signal.aborted) return
          const items = (data.agents ?? data.items ?? []).filter((agent) =>
            inWorkspace(agent, namespace)
          )
          setAgents(items)
          setAgentId(
            (id) =>
              id || items.find((agent) => agent.enabled !== false)?.id || ""
          )
        })
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return
          setAgents([])
          toast.add({
            title: "Could not load agents",
            description: cause instanceof Error ? cause.message : undefined,
            type: "error",
          })
        })
    }
    return () => controller.abort()
  }, [namespace, seededAgents, seededCredentials])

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
    ? loadedCredentials.find((item) => item.id === selectedAgent.credentialId)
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
  const taskCredentials = loadedCredentials.filter(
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
    "antigravity",
    "agy",
  ].includes(selectedHarness)
  const needsCredential = Boolean(
    selectedAgent && !selectedAgent.credentialId && knownProviderHarness
  )
  const effectiveCredentialId =
    credentialId || selectedAgent?.credentialId || ""

  async function checkProviderCompatibility() {
    if (!effectiveCredentialId || checkingProvider) return
    setCheckingProvider(true)
    try {
      const response = await buddyClient("credentials/test-connection", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credentialId: effectiveCredentialId }),
      })
      if (!response.ok) throw new Error(await buddyClientError(response))
      const result = (await response.json()) as {
        responsesApi?: string
      }
      if (result.responsesApi === "supported") {
        toast.add({ title: "Codex provider check passed", type: "success" })
      } else if (result.responsesApi === "unsupported") {
        toast.add({
          title: "This provider does not support Codex",
          description: "Codex requires the Responses API.",
          type: "warning",
        })
      } else {
        toast.add({
          title: "Could not confirm Codex support",
          description: "Check the credential and try again.",
          type: "warning",
        })
      }
    } catch (cause) {
      toast.add({
        title: "Provider check failed",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setCheckingProvider(false)
    }
  }

  const summaryRows: [string, string][] = [
    ["Agent", selectedAgent?.name || "None"],
    ["Workspace", workspaceName.trim() || "Scratch"],
    [
      "Credential",
      credentialId
        ? loadedCredentials.find((item) => item.id === credentialId)?.name ||
          credentialId
        : selectedAgent?.credentialId
          ? "Agent default"
          : "None",
    ],
    ["Model", modelName.trim() || "Agent default"],
    ["Attempts", maxAttempts || "1"],
  ]
  const submitDisabled =
    !prompt.trim() ||
    !agentId ||
    !enabledAgents.some((agent) => agent.enabled !== false) ||
    (needsCredential && !credentialId)

  return (
    <form
      className="grid min-w-0 gap-6 pb-[calc(5rem+env(safe-area-inset-bottom))] xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:pb-0"
      action={action}
      onSubmit={prepareIdempotencyKey}
    >
      <input ref={keyInputRef} type="hidden" name="idempotencyKey" value="" />
      <div className="min-w-0">
        <FieldGroup>
          <FieldSet className="min-w-0">
            <SectionLegend step={1} title="Prompt" />
            <MarkdownField
              id="task-prompt"
              name="prompt"
              label="Prompt"
              value={prompt}
              onChange={setPrompt}
              rows={8}
              required
            />
          </FieldSet>
          <Separator />
          <FieldSet className="min-w-0">
            <SectionLegend step={2} title="Agent" />
            <Field>
              <FieldLabel htmlFor="task-agent">Agent</FieldLabel>
              {agents === undefined ? (
                <ControlSkeleton id="task-agent" label="Loading agents" />
              ) : (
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
              )}
              <input type="hidden" name="agentId" value={agentId} />
              {!enabledAgents.length ? (
                <FieldDescription>
                  Create an agent before submitting a task.
                </FieldDescription>
              ) : null}
            </Field>
          </FieldSet>
          <Separator />
          <FieldSet className="min-w-0">
            <SectionLegend step={3} title="Workspace" />
            <Field>
              <FieldLabel htmlFor="task-workspace">Workspace name</FieldLabel>
              <Input
                id="task-workspace"
                name="workspaceName"
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                placeholder="Scratch"
                autoComplete="off"
              />
              <FieldDescription>
                Leave blank for a scratch workspace.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="task-branch">Target branch</FieldLabel>
              <Input
                id="task-branch"
                name="targetBranch"
                value={targetBranch}
                onChange={(event) => setTargetBranch(event.target.value)}
                autoComplete="off"
              />
            </Field>
          </FieldSet>
          <Separator />
          <FieldSet className="min-w-0">
            <SectionLegend step={4} title="Access" />
            {selectedAgent &&
            (selectedHarness !== "shell" || selectedAgent.credentialId) ? (
              <Field>
                <FieldLabel htmlFor="task-credential">
                  Provider credential
                  {needsCredential ? "" : " override"}
                </FieldLabel>
                {credentials === undefined ? (
                  <ControlSkeleton
                    id="task-credential"
                    label="Loading credentials"
                  />
                ) : (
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
                )}
                {credentialId ? (
                  <input
                    type="hidden"
                    name="credentialId"
                    value={credentialId}
                  />
                ) : null}
                {needsCredential && !taskCredentials.length ? (
                  <FieldDescription>
                    Add a compatible provider credential under Credentials.
                  </FieldDescription>
                ) : null}
              </Field>
            ) : null}
            {canManageNamespace &&
            selectedHarness === "codex" &&
            effectiveCredentialId ? (
              <Button
                className="w-fit"
                type="button"
                size="sm"
                variant="outline"
                disabled={checkingProvider}
                onClick={() => void checkProviderCompatibility()}
              >
                {checkingProvider ? <Spinner data-icon="inline-start" /> : null}
                {checkingProvider ? "Checking" : "Check provider support"}
              </Button>
            ) : null}
            <Field>
              <FieldLabel htmlFor="task-model">Model override</FieldLabel>
              <Input
                id="task-model"
                name="modelName"
                value={modelName}
                onChange={(event) => setModelName(event.target.value)}
                placeholder="Agent or credential default"
                autoComplete="off"
                className="font-mono sm:max-w-sm"
              />
            </Field>
          </FieldSet>
          <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-between px-0"
                  aria-expanded={advancedOpen}
                />
              }
            >
              Advanced options
              <CaretDownIcon data-icon="inline-end" aria-hidden="true" />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-5 flex flex-col gap-5">
              <Separator />
              <FieldSet className="min-w-0">
                <FieldLegend>Limits</FieldLegend>
                <Field>
                  <FieldLabel htmlFor="task-attempts">
                    Maximum attempts
                  </FieldLabel>
                  <Input
                    id="task-attempts"
                    name="maxAttempts"
                    type="number"
                    min="1"
                    value={maxAttempts}
                    onChange={(event) => setMaxAttempts(event.target.value)}
                    className="sm:max-w-sm"
                  />
                </Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="task-max-tokens">
                      Max tokens
                    </FieldLabel>
                    <Input
                      id="task-max-tokens"
                      name="maxTotalTokens"
                      type="number"
                      min="1"
                      value={maxTotalTokens}
                      onChange={(event) =>
                        setMaxTotalTokens(event.target.value)
                      }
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
                    Test oracle patterns
                  </FieldLabel>
                  <Input
                    id="task-test-oracle"
                    name="testOracle"
                    value={testOracle}
                    onChange={(event) => setTestOracle(event.target.value)}
                    placeholder="tests/, *_test.go"
                    className="font-mono"
                  />
                </Field>
              </FieldSet>
            </CollapsibleContent>
          </Collapsible>
        </FieldGroup>
      </div>
      <div className="flex min-w-0 flex-col gap-2 xl:sticky xl:top-4">
        <Card className="max-xl:has-data-[slot=card-footer]:pb-4">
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
                  <dt className="shrink-0 text-muted-foreground">{label}</dt>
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
        {namespace ? (
          <p className="truncate text-center font-mono text-xs text-muted-foreground">
            Runs in {namespace}
          </p>
        ) : null}
      </div>
      <div className="sticky bottom-0 z-20 col-span-full -mx-4 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:-mx-8 lg:px-8 xl:hidden">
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
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="min-w-0 overflow-x-auto border">
      <Table className="table-fixed" aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-full min-w-0">Task</TableHead>
            {platform ? (
              <TableHead className="hidden w-36 lg:table-cell xl:w-44">
                Namespace
              </TableHead>
            ) : null}
            <TableHead className="w-28 whitespace-nowrap">Status</TableHead>
            <TableHead className="hidden w-36 lg:table-cell xl:w-44">
              Agent
            </TableHead>
            <TableHead className="hidden w-36 lg:table-cell lg:w-40">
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
                  {task.maxTotalTokens ? (
                    <Progress
                      className="mt-1 w-24"
                      value={Math.min(
                        100,
                        (taskTokenTotal(task) / task.maxTotalTokens) * 100
                      )}
                    >
                      <ProgressTrack>
                        <ProgressIndicator />
                      </ProgressTrack>
                    </Progress>
                  ) : null}
                  {task.usedCostCents || task.maxCostCents ? (
                    <div>{formatTaskCost(task)}</div>
                  ) : null}
                  {task.usedTurns || task.maxTurns ? (
                    <div>
                      {task.usedTurns ?? 0}
                      {task.maxTurns ? `/${task.maxTurns}` : ""}{" "}
                      {task.usedTurns === 1 && !task.maxTurns
                        ? "turn"
                        : "turns"}
                    </div>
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
  platform = false,
  userId = "",
  canManageNamespace = false,
  initialLoadFailed = false,
  total: initialTotal = null,
  namespace = "",
  userFilter = "",
  limit = "50",
}: {
  tasks?: TaskRow[]
  hasMore?: boolean
  platform?: boolean
  userId?: string
  canManageNamespace?: boolean
  initialLoadFailed?: boolean
  total?: number | null
  namespace?: string
  userFilter?: string
  limit?: string
}) {
  const router = useRouter()
  const clientLoad = initialTasks === undefined
  const [tasks, setTasks] = useState<TaskRow[] | null | undefined>(
    initialTasks ?? (initialLoadFailed ? null : clientLoad ? undefined : [])
  )
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [target, setTarget] = useState<string | null>(null)
  const [cancelBusy, setCancelBusy] = useState(false)
  const [paging, setPaging] = useState(false)
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })
  const [total, setTotal] = useState<number | null>(initialTotal)
  const [nextCursor, setNextCursor] = useState("")
  const [cursors, setCursors] = useState([""])
  const requestGenRef = useRef(0)
  const cursor = cursors.at(-1) ?? ""
  const [seed, setSeed] = useState({
    tasks: initialTasks,
    hasMore: initialHasMore,
  })
  const { pageIndex, pageSize } = pagination

  if (
    !clientLoad &&
    (seed.tasks !== initialTasks || seed.hasMore !== initialHasMore)
  ) {
    setSeed({ tasks: initialTasks, hasMore: initialHasMore })
    setTasks(initialTasks ?? [])
    setHasMore(initialHasMore)
    setPagination({ pageIndex: 0, pageSize })
  }

  const refresh = useCallback(async () => {
    const gen = ++requestGenRef.current
    const query = new URLSearchParams({
      limit: platform ? limit : String(batchSize),
    })
    if (!platform) query.set("offset", "0")
    if (cursor) query.set("cursor", cursor)
    if (platform && userFilter) query.set("user", userFilter)
    if (namespace && namespace !== "*") {
      query.set("namespace", namespace)
    }
    if (appliedSearch) query.set("q", appliedSearch)
    if (statusFilter !== "all") query.set("status", statusFilter)
    if (platform && !cursor) query.set("includeTotal", "true")
    const data = await loadClientJson<{
      tasks?: TaskRow[]
      nextCursor?: string
      total?: number
    }>(`${platform ? "admin/tasks" : "tasks"}?${query}`)
    if (requestGenRef.current !== gen) return
    const rows = data.tasks ?? []
    setTasks(rows)
    setNextCursor(data.nextCursor ?? "")
    setHasMore(platform ? Boolean(data.nextCursor) : rows.length === batchSize)
    if (typeof data.total === "number") setTotal(data.total)
    else if (!cursor) setTotal(null)
    setPagination((current) => ({ ...current, pageIndex: 0 }))
  }, [
    appliedSearch,
    cursor,
    limit,
    namespace,
    platform,
    statusFilter,
    userFilter,
  ])

  useEffect(() => {
    if (!clientLoad) return
    const trimmed = search.trim()
    if (!trimmed) return
    const timer = setTimeout(() => {
      setAppliedSearch((current) => {
        if (current !== trimmed) {
          setTasks(undefined)
          setCursors([""])
        }
        return trimmed
      })
    }, 250)
    return () => clearTimeout(timer)
  }, [clientLoad, search])

  useEffect(() => {
    if (!clientLoad) return
    Promise.resolve()
      .then(() => refresh())
      .catch((cause: unknown) => {
        setTasks(null)
        toast.add({
          title: "Could not load tasks",
          description: cause instanceof Error ? cause.message : undefined,
          type: "error",
        })
      })
    return () => {
      requestGenRef.current += 1
    }
  }, [clientLoad, refresh])

  const loadedTasks = useMemo(() => tasks ?? [], [tasks])
  const visibleTasks = useMemo(() => {
    if (clientLoad) return loadedTasks
    const term = search.trim().toLowerCase()
    return loadedTasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false
      if (!term) return true
      return [task.prompt, task.id, task.agentName, task.workspaceName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term)
    })
  }, [clientLoad, loadedTasks, search, statusFilter])
  const hasActiveFilter = Boolean(
    appliedSearch || search.trim() || statusFilter !== "all"
  )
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
        const rows = new Map(loadedTasks.map((task) => [task.id, task]))
        let count = finishedTasks.length
        let offset = loadedTasks.length
        let cursor = nextCursor
        let more = true
        while (more && count <= end) {
          const query = new URLSearchParams({
            limit: platform ? limit : String(batchSize),
          })
          if (!platform) query.set("offset", String(offset))
          if (cursor) query.set("cursor", cursor)
          if (platform && userFilter) query.set("user", userFilter)
          if (namespace && namespace !== "*") {
            query.set("namespace", namespace)
          }
          if (appliedSearch) query.set("q", appliedSearch)
          if (statusFilter !== "all") query.set("status", statusFilter)
          const data = await loadClientJson<{
            tasks?: TaskRow[]
            nextCursor?: string
          }>(`${platform ? "admin/tasks" : "tasks"}?${query}`)
          const batch = data.tasks ?? []
          cursor = data.nextCursor ?? ""
          offset += batch.length
          more = platform ? Boolean(cursor) : batch.length === batchSize
          const before = rows.size
          for (const task of batch) {
            if (rows.has(task.id)) continue
            rows.set(task.id, task)
            if (!activeStatuses.has(task.status.toLowerCase())) count++
          }
          if (rows.size === before) more = false
        }
        setTasks([...rows.values()])
        setNextCursor(cursor)
        setHasMore(more)
        nextIndex = Math.min(index, Math.max(0, Math.ceil(count / size) - 1))
      } catch (cause: unknown) {
        toast.add({
          title: "Could not load older tasks",
          description: cause instanceof Error ? cause.message : undefined,
          type: "error",
        })
        return
      } finally {
        setPaging(false)
      }
    }
    setPagination({ pageIndex: nextIndex, pageSize: size })
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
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
                  if (clientLoad) {
                    setTasks(undefined)
                    void refresh().catch((cause: unknown) => {
                      setTasks(null)
                      toast.add({
                        title: "Could not load tasks",
                        description:
                          cause instanceof Error ? cause.message : undefined,
                        type: "error",
                      })
                    })
                  } else {
                    router.refresh()
                  }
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
        <header className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-medium tracking-tight">Tasks</h1>
          <Button nativeButton={false} render={<Link href="/tasks/new" />}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Submit task
          </Button>
        </header>
      )}
      {(hasActiveFilter || loadedTasks.length > 0) && (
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
              onChange={(event) => {
                const next = event.target.value
                setSearch(next)
                if (!next.trim() && appliedSearch) {
                  setTasks(undefined)
                  setCursors([""])
                  setAppliedSearch("")
                }
              }}
            />
          </InputGroup>
          <Select
            items={statusItems}
            value={statusFilter}
            onValueChange={(next) => {
              if (next && next !== statusFilter) {
                if (clientLoad) setTasks(undefined)
                setStatusFilter(next)
                setPagination((current) => ({ ...current, pageIndex: 0 }))
              }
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
                const willRefetch = Boolean(
                  appliedSearch || statusFilter !== "all"
                )
                setSearch("")
                setAppliedSearch("")
                setStatusFilter("all")
                if (clientLoad && willRefetch) setTasks(undefined)
                setPagination((current) => ({ ...current, pageIndex: 0 }))
              }}
            >
              Clear
            </Button>
          ) : null}
          {total !== null ? (
            <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
              {total.toLocaleString()} total
            </span>
          ) : null}
        </div>
      )}

      <section className="min-w-0">
        {tasks === undefined ? (
          <TableSkeleton label="Loading tasks" />
        ) : tasks === null || initialLoadFailed ? (
          <LoadError
            title="Could not load tasks"
            message="Check your connection or retry."
            onRetry={() => {
              if (clientLoad) {
                setTasks(undefined)
                void refresh().catch((cause: unknown) => {
                  setTasks(null)
                  toast.add({
                    title: "Could not load tasks",
                    description:
                      cause instanceof Error ? cause.message : undefined,
                    type: "error",
                  })
                })
              } else {
                router.refresh()
              }
            }}
          />
        ) : loadedTasks.length ? (
          <div className="grid min-w-0 gap-8">
            {activeTasks.length > 0 && (
              <section
                className="min-w-0"
                aria-labelledby="active-tasks-heading"
              >
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h2 id="active-tasks-heading" className="text-sm font-medium">
                    Active runs
                  </h2>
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
              <h2 id="task-history-heading" className="text-sm font-medium">
                History
                <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
                  {finishedTasks.length}
                  {hasMore ? "+" : ""}
                </span>
              </h2>
              <TaskTable
                tasks={historyPage}
                platform={platform}
                showActions={!platform}
                canCancelTask={canCancelTask}
                onCancel={setTarget}
                emptyTitle={
                  hasActiveFilter
                    ? "No matching finished runs"
                    : "No finished runs"
                }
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
                      {paging ? "Loading" : "Next"}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          </div>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {hasActiveFilter ? "No matching tasks" : "No tasks yet"}
              </EmptyTitle>
            </EmptyHeader>
            {!hasActiveFilter && !platform ? (
              <EmptyContent>
                <Button
                  nativeButton={false}
                  render={<Link href="/tasks/new" />}
                >
                  <PlusIcon data-icon="inline-start" aria-hidden="true" />
                  Submit task
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        )}
      </section>
    </div>
  )
}
