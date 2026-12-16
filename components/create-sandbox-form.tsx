"use client"

import { useActionState, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CaretDownIcon, CubeIcon } from "@phosphor-icons/react"

import { createSandbox } from "@/app/actions/resources"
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
import { Separator } from "@/components/ui/separator"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const images = {
  codex: "ghcr.io/hoangndst/buddy-sandboxes-codex:0.173.0",
  claude: "ghcr.io/hoangndst/buddy-sandboxes-claude-code:2.1.335",
  opencode: "ghcr.io/hoangndst/buddy-sandboxes-opencode:1.19.6",
  hermes: "ghcr.io/hoangndst/buddy-sandboxes-hermes:0.19.0",
} as const

type ImageChoice = keyof typeof images | "custom"

const imageNotes: Record<ImageChoice, string> = {
  codex: "Codex image v0.173.0",
  claude: "Claude Code image v2.1.335",
  opencode: "OpenCode image v1.19.6",
  hermes: "Hermes image v0.19.0",
  custom: "Enter an image reference from your registry.",
}

export type SandboxCredential = {
  id: string
  service: string
  name?: string | null
  scope: string
}

export function CreateSandboxForm({
  credentials,
}: {
  credentials: SandboxCredential[]
}) {
  const [state, action] = useActionState(createSandbox, null)
  const [imageChoice, setImageChoice] = useState<ImageChoice>("codex")
  const [customImage, setCustomImage] = useState("")
  const [provider, setProvider] = useState("openai")
  const [credentialId, setCredentialId] = useState("")
  const [gitUrl, setGitUrl] = useState("")
  const image = imageChoice === "custom" ? customImage : images[imageChoice]
  const available = credentials.filter(
    (item) => item.service === provider && item.scope !== "sandbox"
  )

  function chooseImage(choice: ImageChoice) {
    setImageChoice(choice)
    setCredentialId("")
    if (choice === "claude") setProvider("anthropic")
    else if (choice === "custom") setProvider("none")
    else setProvider("openai")
  }

  return (
    <form action={action}>
      <input type="hidden" name="image" value={image} />
      <input type="hidden" name="provider" value={provider} />
      <input type="hidden" name="credentialId" value={credentialId} />
      <FieldGroup className="max-w-3xl gap-8">
        <Field>
          <FieldLabel htmlFor="name">Sandbox name</FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="off"
            required
            pattern="[a-z0-9]([-a-z0-9]*[a-z0-9])?"
            maxLength={63}
            placeholder="payments-dev"
          />
          <FieldDescription>
            Use lowercase letters, numbers, and hyphens. Start and end with a
            letter or number.
          </FieldDescription>
        </Field>
        <FieldSet>
          <FieldLegend>Agent image</FieldLegend>
          <ToggleGroup
            aria-label="Agent image"
            value={[imageChoice]}
            onValueChange={(values) => {
              const choice = values[0]
              if (
                choice === "codex" ||
                choice === "claude" ||
                choice === "opencode" ||
                choice === "hermes" ||
                choice === "custom"
              ) {
                chooseImage(choice)
              }
            }}
            variant="outline"
            spacing={2}
            className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3"
          >
            <ToggleGroupItem
              value="codex"
              className="h-14 justify-start gap-3 px-3"
            >
              <Image
                className="dark:invert"
                src="/assets/codex.svg"
                alt=""
                width={22}
                height={22}
                unoptimized
              />
              <span className="flex flex-col items-start">
                <span>Codex</span>
                <span className="text-muted-foreground">OpenAI</span>
              </span>
            </ToggleGroupItem>
            <ToggleGroupItem
              value="claude"
              className="h-14 justify-start gap-3 px-3"
            >
              <Image
                src="/assets/claude.svg"
                alt=""
                width={22}
                height={22}
                unoptimized
              />
              <span className="flex flex-col items-start">
                <span>Claude Code</span>
                <span className="text-muted-foreground">Anthropic</span>
              </span>
            </ToggleGroupItem>
            <ToggleGroupItem
              value="opencode"
              className="h-14 justify-start gap-3 px-3"
            >
              <Image
                className="dark:invert"
                src="/assets/opencode.svg"
                alt=""
                width={18}
                height={22}
                unoptimized
              />
              <span className="flex flex-col items-start">
                <span>OpenCode</span>
                <span className="text-muted-foreground">OpenAI</span>
              </span>
            </ToggleGroupItem>
            <ToggleGroupItem
              value="hermes"
              className="h-14 justify-start gap-3 px-3"
            >
              <Image
                className="dark:invert"
                src="/assets/hermes.svg"
                alt=""
                width={22}
                height={22}
                unoptimized
              />
              <span className="flex flex-col items-start">
                <span>Hermes</span>
                <span className="text-muted-foreground">OpenAI</span>
              </span>
            </ToggleGroupItem>
            <ToggleGroupItem
              value="custom"
              className="h-14 justify-start gap-3 px-3"
            >
              <CubeIcon data-icon="inline-start" />
              <span className="flex flex-col items-start">
                <span>Custom</span>
                <span className="text-muted-foreground">Your image</span>
              </span>
            </ToggleGroupItem>
          </ToggleGroup>
          <FieldDescription>{imageNotes[imageChoice]}</FieldDescription>
          {imageChoice === "custom" ? (
            <Field>
              <FieldLabel htmlFor="custom-image">Container image</FieldLabel>
              <Input
                id="custom-image"
                autoComplete="off"
                required
                value={customImage}
                onChange={(event) => setCustomImage(event.target.value)}
                placeholder="registry.example.com/team/image:tag"
              />
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="provider">Model provider</FieldLabel>
            <Select
              value={provider}
              onValueChange={(value) => {
                if (value) {
                  setProvider(value)
                  setCredentialId("")
                }
              }}
            >
              <SelectTrigger id="provider" className="w-full sm:max-w-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="none">None</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>
              Codex, OpenCode, and Hermes use OpenAI. Claude Code uses
              Anthropic. Custom starts with none.
            </FieldDescription>
          </Field>
          {provider === "none" ? null : (
            <Field>
              <FieldLabel htmlFor="credential-id">
                Provider credential
              </FieldLabel>
              <Select
                value={credentialId}
                onValueChange={(value) => {
                  if (value) setCredentialId(value)
                }}
              >
                <SelectTrigger
                  id="credential-id"
                  className="w-full sm:max-w-sm"
                >
                  <SelectValue placeholder="Choose a credential" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {available.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name || item.service}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                {available.length === 0
                  ? "No credential for this provider. Add one on the Credentials page."
                  : "Used by the agent in this sandbox."}
              </FieldDescription>
            </Field>
          )}
        </FieldSet>
        <Separator />
        <FieldSet>
          <FieldLegend>Repository</FieldLegend>
          <FieldDescription>Cloned when the sandbox starts.</FieldDescription>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="gitUrl">Repository URL</FieldLabel>
              <Input
                id="gitUrl"
                name="gitUrl"
                type="url"
                autoComplete="url"
                value={gitUrl}
                onChange={(event) => setGitUrl(event.target.value)}
                placeholder="https://github.com/team/project.git"
              />
            </Field>
            {gitUrl ? (
              <Field>
                <FieldLabel htmlFor="revision">Branch or revision</FieldLabel>
                <Input
                  id="revision"
                  name="revision"
                  autoComplete="off"
                  placeholder="main"
                />
              </Field>
            ) : null}
          </div>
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
          <CollapsibleContent className="flex flex-col gap-4">
            <Field>
              <FieldLabel htmlFor="maxDurationSeconds">
                Maximum duration (seconds)
              </FieldLabel>
              <Input
                id="maxDurationSeconds"
                name="maxDurationSeconds"
                type="number"
                min={1}
                step={1}
                placeholder="3600"
              />
            </Field>
          </CollapsibleContent>
        </Collapsible>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <SubmitButton>Create sandbox</SubmitButton>
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href="/sandboxes" />}
          >
            Cancel
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
