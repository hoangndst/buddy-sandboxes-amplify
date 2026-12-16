"use client"

import Image from "next/image"
import { useState } from "react"
import { KeyIcon } from "@phosphor-icons/react"

import { deleteCredential } from "@/app/actions/resources"
import { CredentialForm, GitCredentialForm } from "@/components/forms"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
export type CredentialItem = {
  id: string
  service: string
  scope: string
  name?: string
  defaultModel?: string
  namespace?: string
  updatedAt?: string
}

const serviceLabels: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  github: "GitHub",
  codex: "Codex",
}

const serviceMarks: Record<string, string> = {
  openai: "/assets/openai.svg",
  anthropic: "/assets/claude.svg",
  github: "/assets/github.svg",
  codex: "/assets/codex.svg",
}

function serviceLabel(service: string) {
  return serviceLabels[service] ?? service
}

function credentialLabel(item: CredentialItem) {
  return item.name || serviceLabel(item.service)
}

function formatTimestamp(value: string | undefined) {
  if (!value) return "None"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "None"
  return date.toLocaleString()
}

export function CredentialsConsole({
  items,
  canManage = true,
}: {
  items: CredentialItem[]
  canManage?: boolean
}) {
  const [providerOpen, setProviderOpen] = useState(false)
  const [gitOpen, setGitOpen] = useState(false)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Dialog open={providerOpen} onOpenChange={setProviderOpen}>
        <DialogContent className="flex max-h-[min(90dvh,52rem)] flex-col overflow-hidden sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Provider credentials</DialogTitle>
            <DialogDescription>
              You cannot view the key after saving it.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pr-2">
            <CredentialForm />
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={gitOpen} onOpenChange={setGitOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Git token</DialogTitle>
            <DialogDescription>
              Use a token with access to this repository.
            </DialogDescription>
          </DialogHeader>
          <GitCredentialForm />
        </DialogContent>
      </Dialog>
      {canManage ? (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:justify-end">
          <Button
            className="w-full sm:w-auto"
            variant="outline"
            onClick={() => setGitOpen(true)}
          >
            Add Git token
          </Button>
          <Button
            className="w-full sm:w-auto"
            onClick={() => setProviderOpen(true)}
          >
            Add provider key
          </Button>
        </div>
      ) : null}
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <KeyIcon />
            </EmptyMedia>
            <EmptyTitle>No credentials configured</EmptyTitle>
            <EmptyDescription>
              Add a provider key or Git token.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="min-w-0 border">
          <Table aria-label="Credentials" className="min-w-[46rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Updated</TableHead>
                {canManage ? (
                  <TableHead className="text-right">Action</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const mark = serviceMarks[item.service]
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5">
                        {mark ? (
                          <Image
                            src={mark}
                            alt=""
                            width={16}
                            height={16}
                            unoptimized
                          />
                        ) : null}
                        {serviceLabel(item.service)}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-60 min-w-48 break-all whitespace-normal">
                      {item.name || "None"}
                    </TableCell>
                    <TableCell className="max-w-72 min-w-44 whitespace-normal text-muted-foreground">
                      <span className="flex flex-col gap-1">
                        <span className="break-all">
                          {item.defaultModel || "None"}
                        </span>
                        <span className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{item.scope}</Badge>
                          {item.namespace ? (
                            <span>{item.namespace}</span>
                          ) : null}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>{formatTimestamp(item.updatedAt)}</TableCell>
                    {canManage ? (
                      <TableCell className="text-right">
                        <RemoveCredentialButton
                          id={item.id}
                          label={credentialLabel(item)}
                        />
                      </TableCell>
                    ) : null}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

function RemoveCredentialButton({ id, label }: { id: string; label: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button size="sm" variant="outline" />}>
        Remove
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-all">
            Remove {label}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Tasks that use this credential may fail until you replace it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={deleteCredential}>
            <input type="hidden" name="id" value={id} />
            <AlertDialogAction type="submit" variant="destructive">
              Remove credential
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
