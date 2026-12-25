import { notFound } from "next/navigation"
import type { ReactElement } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export { LoadError } from "@/components/load-error-panel"

export function loadError(
  result: { error: string; status: number },
  options: { retryHref: string; retryLabel?: string }
): ReactElement {
  if (result.status === 404) notFound()
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-4">
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
      <form action={options.retryHref}>
        <button
          type="submit"
          className="inline-flex h-8 items-center rounded-none border border-input px-3 text-xs"
        >
          {options.retryLabel ?? "Retry"}
        </button>
      </form>
    </div>
  )
}
