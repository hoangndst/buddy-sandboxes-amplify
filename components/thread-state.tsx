import { StatusBadge } from "@/components/status-badge"

export function ThreadState({
  thread,
}: {
  thread: { status: string; warmState?: string | null }
}) {
  return (
    <StatusBadge
      status={
        thread.status === "archived"
          ? "archived"
          : thread.warmState?.trim().toLowerCase() === "none"
            ? "ready"
            : thread.warmState || thread.status
      }
    />
  )
}
