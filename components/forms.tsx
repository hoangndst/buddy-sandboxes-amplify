"use client"

import { useActionState } from "react"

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
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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

export function CreateAgentForm({ harnesses }: { harnesses: Choice[] }) {
  const [state, action] = useActionState(createAgent, null)
  return (
    <form action={action}>
      <FieldGroup className="gap-8">
        <FieldSet>
          <FieldLegend>Agent</FieldLegend>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" name="name" required />
          </Field>
          <Field>
            <FieldLabel htmlFor="description">Description</FieldLabel>
            <Textarea id="description" name="description" rows={3} />
          </Field>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Runtime</FieldLegend>
          <ChoiceSelect
            id="harnessId"
            name="harnessId"
            label="Runtime"
            placeholder="Choose a runtime"
            choices={harnesses}
            required
            defaultValue={
              harnesses.length === 1 ? harnesses[0]?.value : undefined
            }
          />
          <Field>
            <FieldLabel htmlFor="modelName">Model</FieldLabel>
            <Input id="modelName" name="modelName" placeholder="Optional" />
          </Field>
        </FieldSet>
        <FormError error={state?.error} />
        <SubmitButton>Create agent</SubmitButton>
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
