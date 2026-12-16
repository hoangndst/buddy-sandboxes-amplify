import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export function RequestFailed({ error }: { error: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Request failed</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  )
}
