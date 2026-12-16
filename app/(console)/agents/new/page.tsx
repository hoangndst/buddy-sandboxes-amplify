import { CreateAgentForm } from "@/components/forms"

export default function NewAgentPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-2xl font-medium tracking-tight">New agent</h1>
      <CreateAgentForm />
    </div>
  )
}
