"use client"

import { useActionState } from "react"

import { signIn } from "@/app/actions/auth"
import { ThemeMenu } from "@/components/console-frame"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export default function LoginPage() {
  const [state, action] = useActionState(signIn, null)
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6">
      <div className="flex w-full max-w-md justify-end">
        <ThemeMenu />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1>Sign in to Buddy</h1>
          </CardTitle>
          <CardDescription>
            Paste an API token. The app exchanges it for a browser session and
            does not keep the token.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={action}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="token">API token</FieldLabel>
                <Input
                  id="token"
                  name="token"
                  type="password"
                  autoComplete="off"
                  required
                />
                <FieldDescription>
                  Create the token with the Buddy CLI. It stays on the server
                  for one request.
                </FieldDescription>
              </Field>
              {state?.error ? (
                <Alert variant="destructive">
                  <AlertDescription>{state.error}</AlertDescription>
                </Alert>
              ) : null}
              <SubmitButton>Sign in</SubmitButton>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
