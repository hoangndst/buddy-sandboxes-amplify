"use client"

import Image from "next/image"
import { KeyIcon } from "@phosphor-icons/react"

import { deleteCredential } from "@/app/actions/resources"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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

export function CredentialsPanel({ items }: { items: CredentialItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Provider credentials</CardTitle>
        <CardDescription>
          Name, scope, and default model. Secret values are not shown.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
          <Table aria-label="Credentials" className="min-w-[46rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const mark = serviceMarks[item.service]
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <span className="flex items-center gap-2">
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
                    <TableCell className="max-w-60 break-all whitespace-normal">
                      {item.name || "None"}
                    </TableCell>
                    <TableCell className="max-w-72 whitespace-normal">
                      <span className="flex flex-col gap-1">
                        <span className="break-all">
                          {item.defaultModel || "None"}
                        </span>
                        <span className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{item.scope}</Badge>
                          {item.namespace ? (
                            <span className="text-muted-foreground">
                              {item.namespace}
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>{formatTimestamp(item.updatedAt)}</TableCell>
                    <TableCell className="text-right">
                      <RemoveCredentialButton
                        id={item.id}
                        label={credentialLabel(item)}
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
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
          <form
            action={async (formData) => {
              await deleteCredential(formData)
            }}
          >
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
