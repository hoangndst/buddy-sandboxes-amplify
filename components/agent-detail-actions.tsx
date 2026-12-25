"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { TrashIcon } from "@phosphor-icons/react"

import { deleteAgent, setAgentEnabled } from "@/app/actions/resources"
import { CopyButton } from "@/components/copy-button"
import { MarkdownContent } from "@/components/markdown-content"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export function AgentMarkdownCard({
  title,
  content,
  source = false,
}: {
  title: string
  content: string
  source?: boolean
}) {
  const [mode, setMode] = useState<"rendered" | "source">("rendered")
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardAction className="flex items-center gap-1">
          {source ? (
            <ToggleGroup
              aria-label={`${title} view`}
              value={[mode]}
              onValueChange={(values) => {
                const next = values[0]
                if (next === "rendered" || next === "source") setMode(next)
              }}
              variant="outline"
              size="sm"
              spacing={0}
            >
              <ToggleGroupItem value="rendered">Preview</ToggleGroupItem>
              <ToggleGroupItem value="source">Source</ToggleGroupItem>
            </ToggleGroup>
          ) : null}
          <CopyButton value={content} label={title} />
        </CardAction>
      </CardHeader>
      <CardContent>
        {mode === "rendered" ? (
          <MarkdownContent content={content} />
        ) : (
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap">
            {content}
          </pre>
        )}
      </CardContent>
    </Card>
  )
}

export function AgentEnabledSwitch({
  id,
  enabled: initial,
}: {
  id: string
  enabled: boolean
}) {
  const router = useRouter()
  const [enabled, setEnabled] = useState(initial)
  const [saving, setSaving] = useState(false)

  async function toggle(next: boolean) {
    setSaving(true)
    setEnabled(next)
    const result = await setAgentEnabled(id, next)
    if (result?.error) {
      setEnabled(!next)
      toast.add({
        title: "Could not update agent",
        description: result.error,
        type: "error",
      })
    } else {
      toast.add({
        title: next ? "Agent enabled" : "Agent disabled",
        type: "success",
      })
      router.refresh()
    }
    setSaving(false)
  }

  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor="agent-detail-enabled">Enabled</FieldLabel>
      <Switch
        id="agent-detail-enabled"
        checked={enabled}
        disabled={saving}
        onCheckedChange={(next) => void toggle(next)}
      />
    </Field>
  )
}

export function RemoveAgentButton({ id, name }: { id: string; name: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function remove() {
    setBusy(true)
    const formData = new FormData()
    formData.set("id", id)
    const result = await deleteAgent(formData)
    if (result?.error) {
      toast.add({
        title: "Could not remove agent",
        description: result.error,
        type: "error",
      })
      setBusy(false)
      return
    }
    toast.add({ title: "Agent removed or disabled", type: "success" })
    router.push("/agents")
    router.refresh()
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button variant="destructive" className="w-full" disabled={busy} />
        }
      >
        <TrashIcon data-icon="inline-start" aria-hidden="true" />
        Remove agent
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Agents with task history are disabled so you can still review past
            runs.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Keep agent</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={busy}
            onClick={() => void remove()}
          >
            {busy ? <Spinner data-icon="inline-start" /> : null}
            Remove agent
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
