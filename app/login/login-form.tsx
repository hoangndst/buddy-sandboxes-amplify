"use client"

import Image from "next/image"
import { useState } from "react"
import { useActionState } from "react"

import { signIn } from "@/app/actions/auth"
import { GitHubMark } from "@/components/github-mark"
import { ThemeMenu } from "@/components/console-frame"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/toast"

const githubMessages: Record<string, string> = {
  authorization_failed: "GitHub sign-in failed. Try again.",
  capacity_exhausted:
    "Registration capacity is temporarily full. Try again shortly.",
  exchange_failed: "Could not finish GitHub sign-in. Try again.",
  session_failed:
    "GitHub sign-in finished, but the session could not be saved.",
}

export function LoginForm({
  githubError,
  returnTo = "/",
}: {
  githubError?: string
  returnTo?: string
}) {
  const [state, action] = useActionState(signIn, null)
  const [githubBusy, setGithubBusy] = useState(false)
  const githubMessage = githubError
    ? (githubMessages[githubError] ?? "GitHub sign-in could not be completed.")
    : ""

  async function continueWithGitHub() {
    setGithubBusy(true)
    try {
      const response = await fetch("/api/auth/github/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ intent: "login", returnTo }),
      })
      const result = (await response.json()) as {
        authorizationUrl?: string
        error?: string
      }
      if (!response.ok || typeof result.authorizationUrl !== "string") {
        throw new Error(result.error || "Could not start GitHub sign-in")
      }
      window.location.assign(result.authorizationUrl)
    } catch (cause) {
      toast.add({
        title: "Could not start GitHub sign-in",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
      setGithubBusy(false)
    }
  }

  return (
    <main className="relative flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ThemeMenu />
      </div>
      <section className="w-full max-w-sm" aria-labelledby="login-title">
        <Card className="w-full">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Image
                src="/assets/buddy.svg"
                width={36}
                height={36}
                alt=""
                aria-hidden="true"
                unoptimized
              />
              <span className="font-medium">Buddy Sandboxes</span>
            </div>
            <CardTitle>
              <h1 id="login-title" className="mt-4">
                Sign in
              </h1>
            </CardTitle>
            <CardDescription>Use GitHub, or a Buddy API token.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={githubBusy}
              onClick={() => void continueWithGitHub()}
            >
              <GitHubMark data-icon="inline-start" />
              {githubBusy ? "Connecting to GitHub…" : "Login with GitHub"}
            </Button>
            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">
                or use a token
              </span>
              <Separator className="flex-1" />
            </div>
            <form action={action}>
              <input type="hidden" name="next" value={returnTo} />
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="token">API token</FieldLabel>
                  <Input
                    id="token"
                    name="token"
                    type="password"
                    autoComplete="off"
                    required
                    placeholder="bbt_…"
                  />
                </Field>
                {githubMessage ? (
                  <Alert variant="destructive">
                    <AlertDescription>{githubMessage}</AlertDescription>
                  </Alert>
                ) : null}
                {state?.error ? (
                  <Alert variant="destructive">
                    <AlertDescription>{state.error}</AlertDescription>
                  </Alert>
                ) : null}
                <SubmitButton className="w-full">
                  Sign in with token
                </SubmitButton>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
