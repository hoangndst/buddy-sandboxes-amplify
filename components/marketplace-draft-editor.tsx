"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { HarnessIcon } from "@/components/harness-icon"
import { initialSummary } from "@/lib/marketplace/content"
import { normalizeTags } from "@/lib/marketplace/tags"
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog"
import Link from "next/link"
import { useState, useTransition, type FormEvent } from "react"
import { XIcon } from "@phosphor-icons/react"
import { createMarketplaceDraft } from "@/app/actions/marketplace"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldSet,
  FieldLegend,
  FieldDescription,
  FieldGroup,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { MarkdownField } from "@/components/markdown-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"

const errorMessages = {
  compatibility: "Choose at least one available harness.",
  tags: "Enter 1 to 8 tags. Use letters, numbers, spaces or hyphens, up to 32 characters per tag.",
  summary: "Shorten the summary to 240 characters or fewer.",
  details: "Check the required fields and try again.",
  save: "Your edits are still here. Check the version and try saving again.",
  conflict: "This draft changed elsewhere. Reload it before saving again.",
  sensitive:
    "Check the source agent and draft for credentials. Remove them before saving.",
}
export type MarketplaceDraftSource = {
  harnessId: string
  id: string
  name: string
  description: string
  systemPrompt: string
}
type Initial = {
  harnessIds: string[]
  name: string
  summary: string
  description: string
  tags: string[]
  systemPrompt: string
  releaseNotes: string
}

export function MarketplaceDraftEditor({
  agent,
  harnesses,
  updateSlug,
  version,
  initial,
  revision = 0,
}: {
  harnesses: { id: string; name: string }[]
  agent: MarketplaceDraftSource
  updateSlug?: string
  version: string
  initial?: Initial
  revision?: number
}) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<keyof typeof errorMessages>()
  const [tags, setTags] = useState(initial?.tags ?? [])
  const [tagInput, setTagInput] = useState("")
  const [dirty, setDirty] = useState(false)
  const [name, setName] = useState(initial?.name ?? agent.name)
  const [summary, setSummary] = useState(
    initial?.summary ?? initialSummary(agent.description || agent.name)
  )
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    data.set("tags", normalizeTags([...tags, tagInput].join(",")).join(","))
    data.set("revision", String(revision))
    setError(undefined)
    startTransition(async () => {
      const result = await createMarketplaceDraft(data).catch(() => ({
        error: "save" as const,
      }))
      if (result?.error) setError(result.error)
    })
  }
  function addTag() {
    const next = normalizeTags([...tags, tagInput].join(","))
    if (
      next.length > 8 ||
      next.some((tag) => !/^[a-z0-9][a-z0-9 -]{0,31}$/.test(tag))
    ) {
      setError("tags")
      return
    }
    setTags(next)
    setTagInput("")
    setDirty(true)
    setError(undefined)
  }
  return (
    <Card className="min-w-0">
      <CardHeader className="border-b">
        <CardTitle>
          {updateSlug ? "Prepare listing update" : "Listing details"}
        </CardTitle>
        <CardDescription>
          Source agent: <code className="font-mono">{agent.id}</code>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="marketplace-listing-form"
          onSubmit={handleSubmit}
          onChange={() => setDirty(true)}
        >
          <input type="hidden" name="sourceAgentId" value={agent.id} />
          {updateSlug && (
            <input type="hidden" name="updateSlug" value={updateSlug} />
          )}
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="listing-name">Name</FieldLabel>
              <Input
                id="listing-name"
                name="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setDirty(true)
                }}
                required
                maxLength={80}
              />
            </Field>
            <FieldSet>
              <FieldLegend>Compatibility</FieldLegend>
              <input type="hidden" name="compatibilitySelector" value="1" />
              <FieldDescription>
                Select the harnesses you’ve tested with this template.
              </FieldDescription>
              <div className="flex flex-wrap gap-2">
                {harnesses.map(({ id, name }) => (
                  <FieldLabel
                    key={id}
                    className="flex min-h-10 w-fit items-center gap-2 border border-border px-3 py-2 hover:bg-muted/50 has-data-checked:border-primary/40 has-data-checked:bg-muted"
                  >
                    <Checkbox
                      name="harnessIds"
                      value={id}
                      defaultChecked={(
                        initial?.harnessIds ?? [agent.harnessId]
                      ).includes(id)}
                      onCheckedChange={() => setDirty(true)}
                    />
                    <HarnessIcon id={id} />
                    {name}
                  </FieldLabel>
                ))}
              </div>
              {error === "compatibility" && (
                <FieldError>{errorMessages.compatibility}</FieldError>
              )}
            </FieldSet>
            <Field data-invalid={error === "tags"}>
              <FieldLabel htmlFor="listing-tags-input">Tags</FieldLabel>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="gap-1 pr-1">
                    #{tag}
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      type="button"
                      aria-label={`Remove ${tag}`}
                      onClick={() => {
                        setTags(tags.filter((t) => t !== tag))
                        setDirty(true)
                      }}
                    >
                      <XIcon />
                    </Button>
                  </Badge>
                ))}
              </div>
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                <Input
                  id="listing-tags-input"
                  value={tagInput}
                  maxLength={300}
                  placeholder="#engineering"
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      addTag()
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  Add
                </Button>
              </div>
              <input type="hidden" name="tags" value={tags.join(", ")} />
              {error === "tags" ? (
                <FieldError>{errorMessages.tags}</FieldError>
              ) : (
                <FieldDescription>
                  Add up to eight tags. Separate them with commas.
                </FieldDescription>
              )}
            </Field>
            <MarkdownField
              id="listing-summary"
              name="summary"
              label="Summary"
              value={summary}
              onChange={(v) => {
                setSummary(v)
                setDirty(true)
              }}
              required
              rows={3}
              maxLength={240}
            />
            <MarkdownField
              id="listing-description"
              name="description"
              label="About this profile"
              defaultValue={
                initial?.description ?? agent.description.slice(0, 5000)
              }
              rows={6}
              maxLength={5000}
            />
            <FieldDescription>
              Anyone can read the system instructions after publication. Remove
              private details first.
            </FieldDescription>
            <MarkdownField
              id="listing-prompt"
              name="systemPrompt"
              label="System instructions"
              defaultValue={
                initial?.systemPrompt ?? agent.systemPrompt.slice(0, 20000)
              }
              required
              rows={14}
              maxLength={20000}
            />
            <FieldGroup className="grid sm:grid-cols-[1fr_2fr]">
              <Field>
                <FieldLabel htmlFor="listing-version">Version</FieldLabel>
                <Input
                  id="listing-version"
                  name="version"
                  defaultValue={version}
                  required
                  maxLength={32}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="listing-release-notes">
                  Release notes
                </FieldLabel>
                <Input
                  id="listing-release-notes"
                  name="releaseNotes"
                  defaultValue={
                    initial?.releaseNotes ??
                    (updateSlug
                      ? "Update agent profile"
                      : "Initial marketplace release")
                  }
                  maxLength={2000}
                />
              </Field>
            </FieldGroup>
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Couldn’t save the draft</AlertTitle>
                <AlertDescription>
                  {errorMessages[error] ?? errorMessages.save}
                </AlertDescription>
              </Alert>
            )}
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {updateSlug
            ? "Saving changes keeps the draft private."
            : "Only namespace owners and admins can see the draft."}
        </p>
        <div className="flex w-full flex-wrap justify-end gap-2 sm:w-auto">
          {dirty ? (
            <AlertDialog>
              <AlertDialogTrigger
                render={<Button variant="outline" disabled={pending} />}
              >
                Cancel
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your last saved draft will stay unchanged.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep editing</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    nativeButton={false}
                    render={<Link href="/marketplace/manage" />}
                  >
                    Discard changes
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button
              nativeButton={false}
              render={<Link href="/marketplace/manage" />}
              variant="outline"
              disabled={pending}
            >
              Cancel
            </Button>
          )}
          <Button
            form="marketplace-listing-form"
            type="submit"
            disabled={pending}
          >
            {pending ? <Spinner data-icon="inline-start" /> : null}
            {pending
              ? "Saving draft…"
              : updateSlug
                ? "Save update draft"
                : "Save draft"}
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}
