export function PageIntro({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <header className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight text-balance">
          {title}
        </h1>
        {description ? (
          <p className="max-w-prose text-sm text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </header>
  )
}
