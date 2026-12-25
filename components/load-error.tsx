import { notFound } from "next/navigation"

export { LoadError } from "@/components/load-error-panel"

export function failConsoleLoad(result: {
  error: string
  status: number
}): never {
  if (result.status === 404) notFound()
  throw new Error(result.error || "Request failed")
}
