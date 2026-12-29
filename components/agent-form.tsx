"use client"

import { useActionState, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CaretDownIcon, WarningIcon } from "@phosphor-icons/react"
import type { z } from "zod"

import {
  createAgent,
  createMarketplaceAgent,
  updateAgent,
} from "@/app/actions/resources"
import { CredentialSelect } from "@/components/credential-select"
import { ControlSkeleton } from "@/components/loading-content"
import { loadClientJson } from "@/lib/client-load"
import { HarnessIcon } from "@/components/harness-icon"
import { MarkdownField } from "@/components/markdown-field"
import { resolveApiModeCompatibility } from "@/lib/api-mode-compat"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Field,
  FieldContent,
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
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ProviderCredential } from "@/lib/credential-label"
import { harnessNames } from "@/lib/harness-names"
import { resolveHarnessProvider } from "@/lib/harness-provider"
import type { agentSchema } from "@/lib/schemas"

export type AgentFormHarness = {
  id: string
  name: string
  provider?: string | null
  builtin?: boolean
  supportedApiModes?: string[]
  preferredApiMode?: string
}

export type AgentFormAgent = z.infer<typeof agentSchema>
export type AgentFormInitialValues = Pick<
  AgentFormAgent,
  | "name"
  | "description"
  | "harnessId"
  | "systemPrompt"
  | "maxSteps"
  | "timeoutSeconds"
>

type AgentFormProps = {
  agent?: AgentFormAgent
  initialValues?: Partial<AgentFormInitialValues>
  marketplaceInstall?: boolean
  cancelHref?: string
  harnesses?: AgentFormHarness[]
  credentials?: ProviderCredential[]
  canManage?: boolean
  namespace?: string
  namespaceRole?: string
  sharedNamespace?: boolean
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

function MarketplaceAgentForm({
  initialValues,
  harnesses = [],
  credentials = [],
  canManage = false,
  namespace = "",
  cancelHref = "/agents",
}: AgentFormProps) {
  const [state, formAction, pending] = useActionState(
    createMarketplaceAgent,
    null
  )
  const [harnessId, setHarnessId] = useState(
    initialValues?.harnessId ?? (canManage ? (harnesses[0]?.id ?? "") : "codex")
  )
  const [credentialId, setCredentialId] = useState("")
  const [ownerKind] = useState(namespace ? "namespace" : "platform")
  const [description, setDescription] = useState(
    initialValues?.description ?? ""
  )
  const [systemPrompt, setSystemPrompt] = useState(
    initialValues?.systemPrompt ?? ""
  )
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [name, setName] = useState(initialValues?.name ?? "")
  const [modelName, setModelName] = useState("")

  const choices = harnesses.map(
    (item) => [item.id, item.name || harnessNames[item.id] || item.id] as const
  )
  const credentialService = resolveHarnessProvider(harnessId, harnesses)
  const compatibleCredentials = credentials.filter(
    (item) =>
      ownerKind !== "platform" &&
      ["openai", "anthropic"].includes(item.service) &&
      (!credentialService || item.service === credentialService) &&
      item.scope === "namespace"
  )

  return (
    <form
      className="grid min-w-0 gap-8 pb-[calc(5rem+env(safe-area-inset-bottom))] xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:pb-0"
      action={formAction}
    >
      <input type="hidden" name="harnessId" value={harnessId} />
      <input type="hidden" name="ownerKind" value={ownerKind} />
      {ownerKind !== "platform" ? (
        <input type="hidden" name="credentialId" value={credentialId} />
      ) : null}
      <FieldGroup>
        <FieldSet className="min-w-0">
          <FieldLegend>Agent configuration</FieldLegend>
          <p className="text-sm text-muted-foreground">
            Customize the agent name, runtime, credential, model, and
            instructions before adding it to your namespace.
          </p>
          <Field>
            <FieldLabel htmlFor="agent-name">Name</FieldLabel>
            <Input
              id="agent-name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
            />
          </Field>
        </FieldSet>
        <FieldSet className="min-w-0">
          <FieldLegend>Runtime</FieldLegend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="agent-harness">Runtime</FieldLabel>
              <Select
                value={harnessId}
                onValueChange={(value) => {
                  if (value) {
                    setHarnessId(value)
                    setCredentialId("")
                  }
                }}
              >
                <SelectTrigger id="agent-harness" className="w-full">
                  <SelectValue placeholder="Choose a runtime">
                    {harnessId ? (
                      <>
                        <HarnessIcon id={harnessId} />
                        {choices.find(([id]) => id === harnessId)?.[1] ||
                          harnessNames[harnessId] ||
                          harnessId}
                      </>
                    ) : null}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {choices.map(([id, name]) => (
                      <SelectItem key={id} value={id}>
                        <HarnessIcon id={id} />
                        {name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="agent-model">
                Model name (optional)
              </FieldLabel>
              <Input
                id="agent-model"
                name="modelName"
                value={modelName}
                onChange={(event) => setModelName(event.target.value)}
                maxLength={200}
                placeholder="Optional default model"
              />
            </Field>
            {ownerKind !== "platform" ? (
              <Field>
                <FieldLabel htmlFor="agent-credential">
                  Provider credential (optional)
                </FieldLabel>
                <CredentialSelect
                  id="agent-credential"
                  value={credentialId}
                  onChange={setCredentialId}
                  credentials={compatibleCredentials}
                  defaultLabel="No credential assigned"
                />
                <FieldDescription>
                  Leave blank to choose a credential when starting a task.
                </FieldDescription>
              </Field>
            ) : null}
          </div>
        </FieldSet>
        <FieldSet className="min-w-0">
          <FieldLegend>Instructions</FieldLegend>
          <MarkdownField
            id="agent-description"
            name="description"
            label="Description"
            value={description}
            onChange={setDescription}
            rows={2}
          />
          <MarkdownField
            id="agent-system-prompt"
            name="systemPrompt"
            label="System prompt"
            value={systemPrompt}
            onChange={setSystemPrompt}
            rows={4}
          />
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
            Advanced options <CaretDownIcon aria-hidden="true" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-5 border-t pt-5">
            <FieldSet className="min-w-0">
              <FieldLegend>Execution</FieldLegend>
              <Field>
                <FieldLabel htmlFor="agent-verification">
                  Verification command
                </FieldLabel>
                <Input
                  id="agent-verification"
                  name="verificationCommand"
                  maxLength={20000}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {(
                  [
                    ["maxSteps", "Max steps"],
                    ["timeoutSeconds", "Timeout (sec)"],
                    ["verificationTimeoutSeconds", "Verify timeout (sec)"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key}>
                    <FieldLabel htmlFor={`agent-${key}`}>{label}</FieldLabel>
                    <Input
                      id={`agent-${key}`}
                      name={key}
                      type="number"
                      min="1"
                      defaultValue={
                        key === "verificationTimeoutSeconds"
                          ? undefined
                          : initialValues?.[key]
                      }
                    />
                  </Field>
                ))}
              </div>
            </FieldSet>
          </CollapsibleContent>
        </Collapsible>
      </FieldGroup>
      {state?.error ? (
        <Alert variant="destructive" className="xl:col-span-2">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex min-w-0 flex-col gap-2 xl:sticky xl:top-4">
        <Card className="max-xl:has-data-[slot=card-footer]:pb-4">
          <CardHeader>
            <CardTitle>Summary</CardTitle>
            <CardAction className="max-w-32 truncate text-xs text-muted-foreground">
              {name.trim() || "Unnamed"}
            </CardAction>
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col gap-3 text-xs">
              {(
                [
                  [
                    "Runtime",
                    harnesses.find((item) => item.id === harnessId)?.name ||
                      harnessNames[harnessId] ||
                      harnessId,
                  ],
                  [
                    "Credential",
                    ownerKind === "platform"
                      ? "Platform"
                      : credentials.find((item) => item.id === credentialId)
                          ?.name || "None",
                  ],
                  ["Model", modelName.trim() || "Runtime default"],
                ] as [string, string][]
              ).map(([label, value]) => (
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
            <Button
              type="submit"
              className="w-full"
              disabled={pending || !harnessId}
            >
              {pending ? "Saving…" : "Add agent"}
            </Button>
            <Button
              className="w-full"
              variant="outline"
              nativeButton={false}
              render={<Link href={cancelHref} />}
            >
              Cancel
            </Button>
          </CardFooter>
        </Card>
      </div>
      <div className="sticky bottom-0 z-20 col-span-full -mx-4 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:-mx-8 lg:px-8 xl:hidden">
        <div className="flex gap-2">
          <Button
            type="submit"
            className="flex-1"
            disabled={pending || !harnessId}
          >
            {pending ? "Saving…" : "Add agent"}
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={cancelHref} />}
          >
            Cancel
          </Button>
        </div>
      </div>
    </form>
  )
}

export function AgentForm(props: AgentFormProps) {
  if (props.marketplaceInstall) {
    return <MarketplaceAgentForm {...props} />
  }
  return <ConsoleAgentForm {...props} />
}

function ConsoleAgentForm({
  agent,
  harnesses: seededHarnesses,
  credentials: seededCredentials,
  canManage = false,
  namespace = "",
}: AgentFormProps) {
  const action = agent ? updateAgent : createAgent
  const [state, formAction, pending] = useActionState(action, null)
  const [harnesses, setHarnesses] = useState<AgentFormHarness[] | undefined>(
    seededHarnesses
  )
  const [credentials, setCredentials] = useState<
    ProviderCredential[] | undefined
  >(seededCredentials)
  const [harnessId, setHarnessId] = useState(
    agent?.harnessId ?? seededHarnesses?.[0]?.id ?? (canManage ? "" : "codex")
  )
  const [credentialId, setCredentialId] = useState(agent?.credentialId ?? "")
  useEffect(() => {
    if (!state?.error) return
    toast.add({
      title: "Could not save agent",
      description: state.error,
      type: "error",
    })
  }, [state])
  useEffect(() => {
    if (seededHarnesses) return
    const controller = new AbortController()
    const query = namespace ? `?namespace=${encodeURIComponent(namespace)}` : ""
    loadClientJson<{ items?: AgentFormHarness[] }>(`harnesses${query}`, {
      signal: controller.signal,
    })
      .then(({ items = [] }) => {
        if (controller.signal.aborted) return
        const next = [...items]
        if (
          agent?.harnessId &&
          !next.some((item) => item.id === agent.harnessId)
        ) {
          next.push({
            id: agent.harnessId,
            name: harnessNames[agent.harnessId] || agent.harnessId,
            builtin: false,
          })
        }
        setHarnesses(next)
        setHarnessId((current) => current || next[0]?.id || "")
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setHarnesses([])
        toast.add({
          title: "Could not load runtimes",
          description: cause instanceof Error ? cause.message : undefined,
          type: "error",
        })
      })
    return () => controller.abort()
  }, [agent?.harnessId, namespace, seededHarnesses])
  useEffect(() => {
    if (seededCredentials) return
    let current = true
    loadClientJson<{ items?: ProviderCredential[] }>("credentials")
      .then((data) => {
        if (current) setCredentials(data.items ?? [])
      })
      .catch((cause: unknown) => {
        if (!current) return
        setCredentials([])
        toast.add({
          title: "Could not load provider credentials",
          description: cause instanceof Error ? cause.message : undefined,
          type: "error",
        })
      })
    return () => {
      current = false
    }
  }, [seededCredentials])
  const [ownerKind, setOwnerKind] = useState(
    agent?.ownerKind ?? (namespace ? "namespace" : "platform")
  )
  const [enabled, setEnabled] = useState(agent?.enabled !== false)
  const [description, setDescription] = useState(agent?.description ?? "")
  const [systemPrompt, setSystemPrompt] = useState(agent?.systemPrompt ?? "")
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [name, setName] = useState(agent?.name ?? "")
  const [modelName, setModelName] = useState(agent?.modelName ?? "")

  const loadedHarnesses = harnesses ?? []
  const loadedCredentials = credentials ?? []
  const choices = loadedHarnesses.map(
    (item) => [item.id, item.name || harnessNames[item.id] || item.id] as const
  )
  const credentialService = resolveHarnessProvider(harnessId, loadedHarnesses)
  const selectedHarness = loadedHarnesses.find((item) => item.id === harnessId)
  const selectedCredential = loadedCredentials.find(
    (item) => item.id === credentialId
  )
  const apiModeCompat = useMemo(
    () =>
      selectedCredential?.service === "openai"
        ? resolveApiModeCompatibility({
            harnessSupported: selectedHarness?.supportedApiModes,
            harnessPreferred: selectedHarness?.preferredApiMode,
            credentialApiMode: selectedCredential.apiMode,
            credentialDiscovered:
              selectedCredential.discoveredCapabilities?.supportedApiModes,
            credentialBaseUrl: selectedCredential.baseUrl,
          })
        : null,
    [selectedCredential, selectedHarness]
  )
  const compatibleCredentials = loadedCredentials.filter(
    (item) =>
      ownerKind !== "platform" &&
      ["openai", "anthropic"].includes(item.service) &&
      (!credentialService || item.service === credentialService) &&
      item.scope === "namespace"
  )
  const ownerChoices =
    !agent && canManage && namespace ? ["namespace", "platform"] : []
  const runtimeLabel = harnessId
    ? choices.find(([id]) => id === harnessId)?.[1] ||
      harnessNames[harnessId] ||
      harnessId
    : "Not selected"
  const summaryRows: [string, string][] = [
    ["Runtime", runtimeLabel],
    ["Model", modelName.trim() || "Runtime default"],
    [
      "Credential",
      ownerKind === "platform"
        ? "None"
        : loadedCredentials.find((item) => item.id === credentialId)?.name ||
          "Chosen per task",
    ],
    ["Access", ownerKind === "platform" ? "Platform" : "Namespace"],
    ...(agent
      ? ([["Status", enabled ? "Enabled" : "Disabled"]] as [string, string][])
      : []),
  ]
  const cancelHref = agent
    ? `/agents/${encodeURIComponent(agent.id)}`
    : "/agents"

  return (
    <form
      className="grid min-w-0 gap-8 pb-[calc(5rem+env(safe-area-inset-bottom))] xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:pb-0"
      action={formAction}
    >
      {agent ? <input type="hidden" name="id" value={agent.id} /> : null}
      <input type="hidden" name="harnessId" value={harnessId} />
      <input type="hidden" name="ownerKind" value={ownerKind} />
      {ownerKind !== "platform" ? (
        <input type="hidden" name="credentialId" value={credentialId} />
      ) : null}
      {agent ? (
        <input
          type="hidden"
          name="enabled"
          value={enabled ? "true" : "false"}
        />
      ) : null}
      <FieldGroup className="min-w-0">
        <FieldSet className="min-w-0">
          <SectionLegend step={1} title="Identity" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="agent-name">Name</FieldLabel>
              <Input
                id="agent-name"
                name="name"
                autoComplete="off"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Code reviewer"
                maxLength={80}
                required
              />
            </Field>
            {!agent ? (
              <Field>
                <FieldLabel htmlFor="agent-id">ID (optional)</FieldLabel>
                <Input
                  id="agent-id"
                  name="id"
                  autoComplete="off"
                  className="font-mono"
                  placeholder="code-reviewer"
                />
              </Field>
            ) : null}
          </div>
          {agent ? (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="agent-enabled">Enabled</FieldLabel>
                <FieldDescription>
                  Disabled agents can&apos;t start new tasks.
                </FieldDescription>
              </FieldContent>
              <Switch
                id="agent-enabled"
                checked={enabled}
                onCheckedChange={setEnabled}
              />
            </Field>
          ) : null}
        </FieldSet>

        <Separator />

        <FieldSet className="min-w-0">
          <SectionLegend step={2} title="Runtime" />
          {harnesses === undefined ? (
            <ControlSkeleton label="Loading runtimes" />
          ) : (
            <ToggleGroup
              aria-label="Runtime"
              value={harnessId ? [harnessId] : []}
              onValueChange={(values) => {
                const next = values[0]
                if (!next) return
                setHarnessId(next)
                setCredentialId("")
              }}
              orientation="horizontal"
              variant="outline"
              spacing={2}
              className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3"
            >
              {choices.map(([id, label]) => {
                const harness = loadedHarnesses.find((item) => item.id === id)
                return (
                  <ToggleGroupItem
                    key={id}
                    value={id}
                    className="h-14 justify-start gap-3 px-3"
                  >
                    <HarnessIcon id={id} />
                    <span className="flex min-w-0 flex-col items-start">
                      <span className="truncate">{label}</span>
                      <span className="truncate text-muted-foreground">
                        {harness
                          ? harness.builtin
                            ? "Built-in"
                            : "Custom"
                          : "Unavailable"}
                      </span>
                    </span>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
          )}
          <Field>
            <FieldLabel htmlFor="agent-model">Model name (optional)</FieldLabel>
            <Input
              id="agent-model"
              name="modelName"
              autoComplete="off"
              className="font-mono sm:max-w-sm"
              value={modelName}
              onChange={(event) => setModelName(event.target.value)}
              maxLength={200}
              placeholder="Runtime default"
            />
          </Field>
        </FieldSet>

        <Separator />

        <FieldSet className="min-w-0">
          <SectionLegend step={3} title="Access" />
          {ownerChoices.length > 0 ? (
            <Field>
              <FieldLabel>Ownership</FieldLabel>
              <ToggleGroup
                aria-label="Ownership"
                value={[ownerKind]}
                onValueChange={(values) => {
                  const next = values[0]
                  if (!next) return
                  setOwnerKind(next)
                  setCredentialId("")
                }}
                variant="outline"
                size="sm"
                spacing={0}
              >
                {ownerChoices.map((kind) => (
                  <ToggleGroupItem key={kind} value={kind}>
                    {kind === "platform" ? "Platform" : "Namespace"}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldDescription>
                {ownerKind === "namespace"
                  ? "Namespace members can use this agent."
                  : "Available across the platform."}
              </FieldDescription>
            </Field>
          ) : null}
          {ownerKind !== "platform" ? (
            <Field>
              <FieldLabel htmlFor="agent-credential">
                Provider credential (optional)
              </FieldLabel>
              {credentials === undefined ? (
                <ControlSkeleton
                  id="agent-credential"
                  label="Loading credentials"
                />
              ) : (
                <CredentialSelect
                  id="agent-credential"
                  value={credentialId}
                  onChange={setCredentialId}
                  credentials={compatibleCredentials}
                  defaultLabel="No credential assigned"
                  binding={agent}
                  className="w-full sm:max-w-sm"
                />
              )}
              <FieldDescription>
                If blank, pick one when starting a task.
              </FieldDescription>
            </Field>
          ) : null}
          {apiModeCompat?.status === "incompatible" ? (
            <Alert variant="warning">
              <WarningIcon aria-hidden="true" />
              <AlertDescription>{apiModeCompat.reason}</AlertDescription>
            </Alert>
          ) : null}
        </FieldSet>

        <Separator />

        <FieldSet className="min-w-0">
          <SectionLegend step={4} title="Instructions" />
          <FieldDescription>Supports Markdown.</FieldDescription>
          <MarkdownField
            id="agent-description"
            name="description"
            label="Description"
            value={description}
            onChange={setDescription}
            rows={2}
          />
          <MarkdownField
            id="agent-system-prompt"
            name="systemPrompt"
            label="System prompt"
            value={systemPrompt}
            onChange={setSystemPrompt}
            rows={6}
          />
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
            Advanced options{" "}
            <CaretDownIcon data-icon="inline-end" aria-hidden="true" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-5 flex flex-col gap-5">
            <Separator />
            <FieldSet className="min-w-0">
              <FieldLegend>Execution</FieldLegend>
              <Field>
                <FieldLabel htmlFor="agent-verification">
                  Verification command
                </FieldLabel>
                <Input
                  id="agent-verification"
                  name="verificationCommand"
                  className="font-mono"
                  defaultValue={agent?.verificationCommand}
                  placeholder="npm test"
                  maxLength={20000}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {(
                  [
                    ["maxSteps", "Max steps"],
                    ["timeoutSeconds", "Timeout (sec)"],
                    ["verificationTimeoutSeconds", "Verify timeout (sec)"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key}>
                    <FieldLabel htmlFor={`agent-${key}`}>{label}</FieldLabel>
                    <Input
                      id={`agent-${key}`}
                      name={key}
                      type="number"
                      min="1"
                      defaultValue={agent?.[key]}
                    />
                  </Field>
                ))}
              </div>
            </FieldSet>
          </CollapsibleContent>
        </Collapsible>
      </FieldGroup>
      <div className="flex min-w-0 flex-col gap-2 xl:sticky xl:top-4">
        <Card className="max-xl:has-data-[slot=card-footer]:pb-4">
          <CardHeader>
            <CardTitle>Summary</CardTitle>
            <CardAction className="max-w-32 truncate text-xs text-muted-foreground">
              {name.trim() || "Unnamed"}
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
            <Button
              type="submit"
              className="w-full"
              disabled={pending || !harnessId}
            >
              {pending ? <Spinner data-icon="inline-start" /> : null}
              {pending ? "Saving…" : agent ? "Save changes" : "Create agent"}
            </Button>
            <Button
              className="w-full"
              variant="outline"
              nativeButton={false}
              render={<Link href={cancelHref} />}
            >
              Cancel
            </Button>
          </CardFooter>
        </Card>
        {namespace && ownerKind !== "platform" ? (
          <p className="truncate text-center font-mono text-xs text-muted-foreground">
            {agent ? "Owned by" : "Creates in"}{" "}
            {agent?.ownerNamespace || namespace}
          </p>
        ) : null}
      </div>
      <div className="sticky bottom-0 z-20 col-span-full -mx-4 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:-mx-8 lg:px-8 xl:hidden">
        <div className="flex gap-2">
          <Button
            type="submit"
            className="flex-1"
            disabled={pending || !harnessId}
          >
            {pending ? <Spinner data-icon="inline-start" /> : null}
            {pending ? "Saving…" : agent ? "Save changes" : "Create agent"}
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={cancelHref} />}
          >
            Cancel
          </Button>
        </div>
      </div>
    </form>
  )
}
