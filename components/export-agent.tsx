"use client"

import { useState, type ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { agentYaml } from "@/lib/resource-yaml"

export function ExportAgent({
  agent,
  size = "default",
  open,
  onOpenChange,
}: {
  agent: Parameters<typeof agentYaml>[0]
  size?: ComponentProps<typeof Button>["size"]
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [copied, setCopied] = useState(false)
  const yaml = agentYaml(agent)
  const controlled = open !== undefined

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setCopied(false)
        onOpenChange?.(next)
      }}
    >
      {controlled ? null : (
        <DialogTrigger render={<Button variant="outline" size={size} />}>
          Export YAML
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[calc(100dvh-2rem)] min-w-0 overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Export {agent.name}</DialogTitle>
          <DialogDescription>
            Copy this manifest to apply the agent configuration.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          aria-label="Agent YAML"
          readOnly
          value={yaml}
          wrap="off"
          className="field-sizing-fixed h-[min(55dvh,28rem)] min-h-0 resize-none overflow-auto font-mono"
        />
        <DialogFooter>
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(yaml)
                setCopied(true)
              } catch {
                toast.add({
                  title: "Select and copy the YAML above",
                  type: "error",
                })
              }
            }}
          >
            {copied ? "Copied" : "Copy YAML"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
