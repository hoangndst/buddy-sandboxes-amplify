import { CreateSandboxForm } from "@/components/forms"

export default function NewSandboxPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-medium tracking-tight">New sandbox</h1>
        <p className="text-sm text-muted-foreground">
          Isolated workspace. Metadata access and cluster-internal traffic stay
          blocked.
        </p>
      </header>
      <CreateSandboxForm />
    </div>
  )
}
