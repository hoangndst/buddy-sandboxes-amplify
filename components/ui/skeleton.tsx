import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn(
        "rounded-none bg-muted motion-safe:animate-pulse",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
