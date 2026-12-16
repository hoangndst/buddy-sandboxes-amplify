"use client"

import { useActionState } from "react"

import {
  createAgent,
  createNamespace,
  createSandbox,
  createTask,
  createThread,
  saveCredential,
  saveGitCredential,
} from "@/app/actions/resources"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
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

export function CreateSandboxForm() {
  const [state, action] = useActionState(createSandbox, null)
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input id="name" name="name" required placeholder="task-runner" />
        </Field>
        <Field>
          <FieldLabel htmlFor="image">Image</FieldLabel>
          <Input id="image" name="image" required placeholder="ubuntu:24.04" />
        </Field>
        <Field>
          <FieldLabel htmlFor="gitUrl">Git URL</FieldLabel>
          <Input
            id="gitUrl"
            name="gitUrl"
            type="url"
            placeholder="https://github.com/org/repo.git"
          />
          <FieldDescription>
            Optional. The sandbox clones this repository into the workspace.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="revision">Revision</FieldLabel>
          <Input id="revision" name="revision" placeholder="main" />
        </Field>
        <Field>
          <FieldLabel htmlFor="maxDurationSeconds">
            Max duration (seconds)
          </FieldLabel>
          <Input
            id="maxDurationSeconds"
            name="maxDurationSeconds"
            type="number"
            min={1}
            max={86400}
          />
        </Field>
        <FieldSet>
          <FieldLegend>Workspace</FieldLegend>
          <Field orientation="horizontal">
            <Checkbox
              id="ephemeral"
              name="ephemeral"
              value="on"
              defaultChecked
            />
            <FieldLabel htmlFor="ephemeral">Ephemeral workspace</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <Checkbox id="web" name="web" value="on" defaultChecked />
            <FieldLabel htmlFor="web">Allow public web egress</FieldLabel>
          </Field>
          <FieldDescription>
            Internal network traffic and the cloud metadata service stay
            blocked.
          </FieldDescription>
        </FieldSet>
        <FormError error={state?.error} />
        <SubmitButton>Create sandbox</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function CreateTaskForm() {
  const [state, action] = useActionState(createTask, null)
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="prompt">Prompt</FieldLabel>
          <Textarea id="prompt" name="prompt" required rows={6} />
        </Field>
        <Field>
          <FieldLabel htmlFor="agentId">Agent id</FieldLabel>
          <Input id="agentId" name="agentId" />
        </Field>
        <Field>
          <FieldLabel htmlFor="workspaceName">Workspace sandbox</FieldLabel>
          <Input
            id="workspaceName"
            name="workspaceName"
            placeholder="task-runner"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="targetBranch">Target branch</FieldLabel>
          <Input id="targetBranch" name="targetBranch" />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton>Submit task</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function CreateAgentForm() {
  const [state, action] = useActionState(createAgent, null)
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input id="name" name="name" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="harnessId">Harness id</FieldLabel>
          <Input id="harnessId" name="harnessId" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="modelName">Model</FieldLabel>
          <Input id="modelName" name="modelName" />
        </Field>
        <Field>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Textarea id="description" name="description" rows={3} />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton>Create agent</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function CreateThreadForm() {
  const [state, action] = useActionState(createThread, null)
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="agentId">Agent id</FieldLabel>
          <Input id="agentId" name="agentId" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="title">Title</FieldLabel>
          <Input id="title" name="title" />
        </Field>
        <Field>
          <FieldLabel htmlFor="workspaceName">Workspace sandbox</FieldLabel>
          <Input id="workspaceName" name="workspaceName" />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton>Create thread</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function CredentialForm() {
  const [state, action] = useActionState(saveCredential, null)
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="service">Service</FieldLabel>
          <Input id="service" name="service" required placeholder="openai" />
        </Field>
        <Field>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input id="name" name="name" />
        </Field>
        <Field>
          <FieldLabel htmlFor="defaultModel">Default model</FieldLabel>
          <Input id="defaultModel" name="defaultModel" />
        </Field>
        <Field>
          <FieldLabel htmlFor="value">Secret</FieldLabel>
          <Input
            id="value"
            name="value"
            type="password"
            autoComplete="off"
            required
          />
          <FieldDescription>
            Sent once to Buddy. This app does not store it.
          </FieldDescription>
        </Field>
        <FormError error={state?.error} />
        <SubmitButton>Save credential</SubmitButton>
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
