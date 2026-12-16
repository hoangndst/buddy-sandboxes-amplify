"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { CaretDownIcon } from "@phosphor-icons/react"

import { updateAgent } from "@/app/actions/resources"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"

export type AgentHarnessChoice = {
  value: string
  label: string
  provider: string
}

export type AgentCredentialChoice = {
  id: string
  service: string
  name?: string
  scope: string
}

export type EditableAgent = {
  id: string
  name: string
  harnessId: string
  enabled: boolean
  modelName: string
  description?: string
  credentialName?: string
  credentialId?: string
  systemPrompt?: string
  verificationCommand?: string
  ownerKind?: string
  maxSteps?: number
  timeoutSeconds?: number
  verificationTimeoutSeconds?: number
}

const limits = [
  ["maxSteps", "Max steps"],
  ["timeoutSeconds", "Timeout (seconds)"],
  ["verificationTimeoutSeconds", "Verify timeout (seconds)"],
] as const

function credentialLabel(item: { name?: string; service?: string }) {
  const name = item.name?.trim()
  if (name) return name
  const service = item.service?.trim()
  if (service) return service
  return "Assigned credential"
}

export function EditAgentForm({
  agent,
  harnesses,
  credentials,
}: {
  agent: EditableAgent
  harnesses: AgentHarnessChoice[]
  credentials: AgentCredentialChoice[]
}) {
  const [state, action] = useActionState(updateAgent, null)
  const [harnessId, setHarnessId] = useState(agent.harnessId)
  const [credentialId, setCredentialId] = useState(agent.credentialId ?? "")
  const platformAgent = agent.ownerKind === "platform"
  const provider =
    harnesses.find((item) => item.value === harnessId)?.provider ?? ""
  const compatible = credentials.filter((item) => {
    if (item.scope !== "namespace") return false
    if (item.service !== "openai" && item.service !== "anthropic") return false
    if (provider && item.service !== provider) return false
    return true
  })
  const assigned = credentials.find((item) => item.id === credentialId)
  const credentialChoices =
    !credentialId || compatible.some((item) => item.id === credentialId)
      ? compatible
      : [
          assigned ?? {
            id: credentialId,
            service: "",
            name: agent.credentialName,
            scope: "namespace",
          },
          ...compatible,
        ]
  const detailHref = `/agents/${encodeURIComponent(agent.id)}`

  return (
    <form action={action}>
      <input type="hidden" name="id" value={agent.id} />
      <input type="hidden" name="harnessId" value={harnessId} />
      {platformAgent ? null : (
        <input type="hidden" name="credentialId" value={credentialId} />
      )}
      <FieldGroup className="gap-8">
        <FieldSet>
          <FieldLegend>Agent</FieldLegend>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input
              id="name"
              name="name"
              defaultValue={agent.name}
              maxLength={80}
              required
            />
          </Field>
          <Field orientation="horizontal">
            <Checkbox
              id="enabled"
              name="enabled"
              value="true"
              uncheckedValue="false"
              defaultChecked={agent.enabled}
            />
            <FieldLabel htmlFor="enabled">Enabled</FieldLabel>
          </Field>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Runtime</FieldLegend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="harnessId">Runtime</FieldLabel>
              <Select
                value={harnessId}
                onValueChange={(value) => {
                  if (!value || value === harnessId) return
                  setHarnessId(value)
                  setCredentialId("")
                }}
                items={harnesses}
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
                defaultValue={agent.modelName}
                maxLength={200}
                placeholder="Optional"
              />
            </Field>
          </div>
          {platformAgent ? null : (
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
                  ...credentialChoices.map((item) => ({
                    value: item.id,
                    label: credentialLabel(item),
                  })),
                ]}
              >
                <SelectTrigger id="credentialId" className="w-full">
                  <SelectValue placeholder="No credential assigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="none">No credential assigned</SelectItem>
                    {credentialChoices.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {credentialLabel(item)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Leave blank to choose a credential when starting a task.
              </FieldDescription>
            </Field>
          )}
        </FieldSet>
        <FieldSet>
          <FieldLegend>Instructions</FieldLegend>
          <Field>
            <FieldLabel htmlFor="description">Description</FieldLabel>
            <Textarea
              id="description"
              name="description"
              defaultValue={agent.description}
              rows={3}
              maxLength={20000}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="systemPrompt">System prompt</FieldLabel>
            <Textarea
              id="systemPrompt"
              name="systemPrompt"
              defaultValue={agent.systemPrompt}
              rows={6}
              maxLength={20000}
            />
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
                <Input
                  id="verificationCommand"
                  name="verificationCommand"
                  defaultValue={agent.verificationCommand}
                  maxLength={20000}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                {limits.map(([key, label]) => (
                  <Field key={key}>
                    <FieldLabel htmlFor={key}>{label}</FieldLabel>
                    <Input
                      id={key}
                      name={key}
                      type="number"
                      min={1}
                      step={1}
                      defaultValue={agent[key]}
                    />
                  </Field>
                ))}
              </div>
            </FieldSet>
          </CollapsibleContent>
        </Collapsible>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <Separator />
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href={detailHref} />}
          >
            Cancel
          </Button>
          <SubmitButton>Save changes</SubmitButton>
        </div>
      </FieldGroup>
    </form>
  )
}
