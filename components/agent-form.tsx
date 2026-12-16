"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { CaretDownIcon } from "@phosphor-icons/react"
import type { z } from "zod"

import {
  createAgent,
  createMarketplaceAgent,
  updateAgent,
} from "@/app/actions/resources"
import { CredentialSelect } from "@/components/credential-select"
import { HarnessIcon } from "@/components/harness-icon"
import { MarkdownField } from "@/components/markdown-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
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
import { Switch } from "@/components/ui/switch"
import type { ProviderCredential } from "@/lib/credential-label"
import { harnessNames } from "@/lib/harness-names"
import { resolveHarnessProvider } from "@/lib/harness-provider"
import type { agentSchema } from "@/lib/schemas"

export type AgentFormHarness = {
  id: string
  name: string
  provider?: string | null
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

export function AgentForm({
  agent,
  initialValues,
  marketplaceInstall = false,
  harnesses,
  credentials,
  canManage = false,
  namespace = "",
}: {
  agent?: AgentFormAgent
  initialValues?: Partial<AgentFormInitialValues>
  marketplaceInstall?: boolean
  harnesses: AgentFormHarness[]
  credentials: ProviderCredential[]
  canManage?: boolean
  namespace?: string
  namespaceRole?: string
  sharedNamespace?: boolean
}) {
  const action = agent
    ? updateAgent
    : marketplaceInstall
      ? createMarketplaceAgent
      : createAgent
  const [state, formAction, pending] = useActionState(action, null)
  const [harnessId, setHarnessId] = useState(
    agent?.harnessId ??
      initialValues?.harnessId ??
      (canManage ? (harnesses[0]?.id ?? "") : "codex")
  )
  const [credentialId, setCredentialId] = useState(agent?.credentialId ?? "")
  const [ownerKind, setOwnerKind] = useState(
    agent?.ownerKind ?? (namespace ? "namespace" : "platform")
  )
  const [enabled, setEnabled] = useState(agent?.enabled !== false)
  const [description, setDescription] = useState(
    agent?.description ?? initialValues?.description ?? ""
  )
  const [systemPrompt, setSystemPrompt] = useState(
    agent?.systemPrompt ?? initialValues?.systemPrompt ?? ""
  )
  const [advancedOpen, setAdvancedOpen] = useState(false)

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
  const ownerChoices =
    !agent && !marketplaceInstall && canManage && namespace
      ? ["platform", "namespace"]
      : []

  return (
    <form className="grid grid-cols-1 gap-8" action={formAction}>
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
      <FieldGroup>
        <FieldSet className="min-w-0">
          <FieldLegend>Agent</FieldLegend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="agent-name">Name</FieldLabel>
              <Input
                id="agent-name"
                name="name"
                defaultValue={agent?.name ?? initialValues?.name}
                maxLength={80}
                required
              />
            </Field>
            {agent ? (
              <Field
                orientation="horizontal"
                className="min-h-9 items-center justify-between sm:translate-y-3 sm:self-center"
              >
                <FieldLabel htmlFor="agent-enabled">Enabled</FieldLabel>
                <Switch
                  id="agent-enabled"
                  checked={enabled}
                  onCheckedChange={setEnabled}
                />
              </Field>
            ) : marketplaceInstall ? null : (
              <Field>
                <FieldLabel htmlFor="agent-id">ID (optional)</FieldLabel>
                <Input id="agent-id" name="id" />
              </Field>
            )}
          </div>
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
                defaultValue={agent?.modelName ?? ""}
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
                  binding={agent}
                />
                <FieldDescription>
                  Leave blank to choose a credential when starting a task.
                </FieldDescription>
              </Field>
            ) : null}
            {ownerChoices.length > 0 ? (
              <Field>
                <FieldLabel htmlFor="agent-owner-kind">
                  Agent ownership
                </FieldLabel>
                <Select
                  items={{ namespace: "Namespace", platform: "Platform" }}
                  value={ownerKind}
                  onValueChange={(value) => {
                    if (value) {
                      setOwnerKind(value)
                      setCredentialId("")
                    }
                  }}
                >
                  <SelectTrigger id="agent-owner-kind" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ownerChoices.map((kind) => (
                        <SelectItem key={kind} value={kind}>
                          {kind === "platform" ? "Platform" : "Namespace"}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldDescription>
                  {ownerKind === "namespace"
                    ? "Namespace members can use this agent."
                    : "Available across the platform."}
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
                  defaultValue={agent?.verificationCommand}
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
                        agent?.[key] ??
                        (key === "verificationTimeoutSeconds"
                          ? undefined
                          : initialValues?.[key])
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
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          nativeButton={false}
          render={
            <Link
              href={
                agent ? `/agents/${encodeURIComponent(agent.id)}` : "/agents"
              }
            />
          }
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending || !harnessId}>
          {pending
            ? "Saving…"
            : agent
              ? "Save changes"
              : marketplaceInstall
                ? "Add"
                : "Create agent"}
        </Button>
      </div>
    </form>
  )
}
