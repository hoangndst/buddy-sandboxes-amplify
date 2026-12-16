"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { CaretDownIcon } from "@phosphor-icons/react"

import {
  createAgent,
  createNamespace,
  createTask,
  createThread,
  saveCredential,
  saveGitCredential,
} from "@/app/actions/resources"
import { ChoiceSelect } from "@/components/choice-select"
import type { Choice } from "@/lib/form-choices"
import { SubmitButton } from "@/components/submit-button"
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
import { Textarea } from "@/components/ui/textarea"

function FormError({ error }: { error?: string }) {
  if (!error) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  )
}

export function CreateTaskForm({
  agents,
  sandboxes,
}: {
  agents: Choice[]
  sandboxes: Choice[]
}) {
  const [state, action] = useActionState(createTask, null)
  return (
    <form action={action}>
      <FieldGroup className="gap-8">
        <FieldSet>
          <FieldLegend>Task</FieldLegend>
          <Field>
            <FieldLabel htmlFor="prompt">Prompt</FieldLabel>
            <Textarea id="prompt" name="prompt" required rows={6} />
          </Field>
          <Field>
            <FieldLabel htmlFor="targetBranch">Target branch</FieldLabel>
            <Input id="targetBranch" name="targetBranch" placeholder="main" />
            <FieldDescription>
              Optional. Leave blank to use the sandbox default.
            </FieldDescription>
          </Field>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Where it runs</FieldLegend>
          <ChoiceSelect
            id="agentId"
            name="agentId"
            label="Agent"
            placeholder="Choose an agent"
            choices={agents}
            defaultValue={agents.length === 1 ? agents[0]?.value : undefined}
            description="The agent already configured in this namespace."
          />
          {sandboxes.length > 0 ? (
            <ChoiceSelect
              id="workspaceName"
              name="workspaceName"
              label="Sandbox"
              placeholder="No sandbox"
              choices={sandboxes}
              description="Optional. Pick a sandbox, or leave this unset."
            />
          ) : (
            <Field>
              <FieldLabel>Sandbox</FieldLabel>
              <FieldDescription>
                No sandboxes in this namespace. The task can still be submitted.
              </FieldDescription>
            </Field>
          )}
        </FieldSet>
        <FormError error={state?.error} />
        <SubmitButton>Submit task</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function CreateAgentForm({
  harnesses,
  credentials = [],
  canManage = false,
  namespace = "",
}: {
  harnesses: Choice[]
  credentials?: {
    id: string
    service: string
    name?: string | null
    scope: string
  }[]
  canManage?: boolean
  namespace?: string
}) {
  const [state, action] = useActionState(createAgent, null)
  const [harnessId, setHarnessId] = useState(
    harnesses.length === 1 ? (harnesses[0]?.value ?? "") : ""
  )
  const [ownerKind, setOwnerKind] = useState(
    canManage && namespace ? "namespace" : canManage ? "platform" : "namespace"
  )
  const [credentialId, setCredentialId] = useState("")
  const provider =
    harnessId === "claude" || harnessId === "claude-code"
      ? "anthropic"
      : harnessId
        ? "openai"
        : ""
  const compatible = credentials.filter((item) => {
    if (ownerKind === "platform") return false
    if (item.scope !== "namespace") return false
    if (item.service !== "openai" && item.service !== "anthropic") return false
    if (provider && item.service !== provider) return false
    return true
  })
  return (
    <form action={action}>
      <input type="hidden" name="harnessId" value={harnessId} />
      <input type="hidden" name="ownerKind" value={ownerKind} />
      <input type="hidden" name="credentialId" value={credentialId} />
      <FieldGroup className="gap-8">
        <FieldSet>
          <FieldLegend>Agent</FieldLegend>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" name="name" maxLength={80} required />
          </Field>
          {canManage && namespace ? (
            <Field>
              <FieldLabel htmlFor="ownerKind">Owner</FieldLabel>
              <Select
                value={ownerKind}
                onValueChange={(value) => {
                  if (!value) return
                  setOwnerKind(value)
                  setCredentialId("")
                }}
                items={[
                  { value: "namespace", label: "Namespace" },
                  { value: "platform", label: "Platform" },
                ]}
              >
                <SelectTrigger id="ownerKind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="namespace">Namespace</SelectItem>
                    <SelectItem value="platform">Platform</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          ) : null}
        </FieldSet>
        <FieldSet>
          <FieldLegend>Runtime</FieldLegend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="harnessId">Runtime</FieldLabel>
              <Select
                value={harnessId || undefined}
                onValueChange={(value) => {
                  if (!value) return
                  setHarnessId(value)
                  setCredentialId("")
                }}
                items={harnesses}
                required
              >
                <SelectTrigger id="harnessId" className="w-full">
                  <SelectValue placeholder="Choose a runtime" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {harnesses.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="modelName">Model</FieldLabel>
              <Input
                id="modelName"
                name="modelName"
                maxLength={200}
                placeholder="Optional"
              />
            </Field>
          </div>
          {ownerKind !== "platform" ? (
            <Field>
              <FieldLabel htmlFor="credentialId">
                Provider credential
              </FieldLabel>
              <Select
                value={credentialId || "none"}
                onValueChange={(value) => {
                  if (!value) return
                  setCredentialId(value === "none" ? "" : value)
                }}
                items={[
                  { value: "none", label: "No credential assigned" },
                  ...compatible.map((item) => ({
                    value: item.id,
                    label: item.name?.trim() || item.service,
                  })),
                ]}
              >
                <SelectTrigger id="credentialId" className="w-full">
                  <SelectValue placeholder="No credential assigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="none">No credential assigned</SelectItem>
                    {compatible.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name?.trim() || item.service}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Leave blank to choose a credential when starting a task.
              </FieldDescription>
            </Field>
          ) : null}
        </FieldSet>
        <FieldSet>
          <FieldLegend>Instructions</FieldLegend>
          <Field>
            <FieldLabel htmlFor="description">Description</FieldLabel>
            <Textarea id="description" name="description" rows={3} />
          </Field>
          <Field>
            <FieldLabel htmlFor="systemPrompt">System prompt</FieldLabel>
            <Textarea id="systemPrompt" name="systemPrompt" rows={6} />
          </Field>
        </FieldSet>
        <Collapsible>
          <CollapsibleTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-between px-0"
              />
            }
          >
            Advanced options
            <CaretDownIcon data-icon="inline-end" />
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-4 pt-4">
            <FieldSet>
              <FieldLegend>Execution</FieldLegend>
              <Field>
                <FieldLabel htmlFor="verificationCommand">
                  Verification command
                </FieldLabel>
                <Input id="verificationCommand" name="verificationCommand" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field>
                  <FieldLabel htmlFor="maxSteps">Max steps</FieldLabel>
                  <Input
                    id="maxSteps"
                    name="maxSteps"
                    type="number"
                    min={1}
                    step={1}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="timeoutSeconds">
                    Timeout (seconds)
                  </FieldLabel>
                  <Input
                    id="timeoutSeconds"
                    name="timeoutSeconds"
                    type="number"
                    min={1}
                    step={1}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="verificationTimeoutSeconds">
                    Verify timeout (seconds)
                  </FieldLabel>
                  <Input
                    id="verificationTimeoutSeconds"
                    name="verificationTimeoutSeconds"
                    type="number"
                    min={1}
                    step={1}
                  />
                </Field>
              </div>
            </FieldSet>
          </CollapsibleContent>
        </Collapsible>
        <FormError error={state?.error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href="/agents" />}
          >
            Cancel
          </Button>
          <SubmitButton disabled={!harnessId}>Create agent</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}

export function CreateThreadForm({
  agents,
  sandboxes,
}: {
  agents: Choice[]
  sandboxes: Choice[]
}) {
  const [state, action] = useActionState(createThread, null)
  return (
    <form action={action}>
      <FieldGroup className="gap-8">
        <FieldSet>
          <FieldLegend>Thread</FieldLegend>
          <Field>
            <FieldLabel htmlFor="title">Title</FieldLabel>
            <Input id="title" name="title" placeholder="Optional" />
          </Field>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Where it runs</FieldLegend>
          <ChoiceSelect
            id="agentId"
            name="agentId"
            label="Agent"
            placeholder="Choose an agent"
            choices={agents}
            required
            defaultValue={agents.length === 1 ? agents[0]?.value : undefined}
            description="Picked from the agents in this namespace."
          />
          {sandboxes.length > 0 ? (
            <ChoiceSelect
              id="workspaceName"
              name="workspaceName"
              label="Sandbox"
              placeholder="No sandbox"
              choices={sandboxes}
              description="Optional. Pick a sandbox, or leave this unset."
            />
          ) : (
            <Field>
              <FieldLabel>Sandbox</FieldLabel>
              <FieldDescription>
                No sandboxes in this namespace. The thread can start without
                one.
              </FieldDescription>
            </Field>
          )}
        </FieldSet>
        <FormError error={state?.error} />
        <SubmitButton>Create thread</SubmitButton>
      </FieldGroup>
    </form>
  )
}

const providerChoices: Choice[] = [
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
]

export function CredentialForm() {
  const [state, action] = useActionState(saveCredential, null)
  return (
    <form action={action}>
      <FieldGroup>
        <ChoiceSelect
          id="service"
          name="service"
          label="Provider"
          placeholder="Choose a provider"
          choices={providerChoices}
          required
          defaultValue="openai"
        />
        <Field>
          <FieldLabel htmlFor="name">Credential name</FieldLabel>
          <Input
            id="name"
            name="name"
            maxLength={63}
            placeholder="openai-primary"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="value">API key</FieldLabel>
          <Input
            id="value"
            name="value"
            type="password"
            autoComplete="new-password"
            required
          />
          <FieldDescription>
            You cannot view the key after saving it.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="defaultModel">Default model</FieldLabel>
          <Input id="defaultModel" name="defaultModel" placeholder="Optional" />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton>Save provider key</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function GitCredentialForm() {
  const [state, action] = useActionState(saveGitCredential, null)
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="repository">Repository URL</FieldLabel>
          <Input id="repository" name="repository" type="url" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="git-value">Secret</FieldLabel>
          <Input
            id="git-value"
            name="value"
            type="password"
            autoComplete="off"
            required
          />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton>Save git credential</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function CreateNamespaceForm() {
  const [state, action] = useActionState(createNamespace, null)
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="displayName">Display name</FieldLabel>
          <Input id="displayName" name="displayName" required />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton>Create namespace</SubmitButton>
      </FieldGroup>
    </form>
  )
}
