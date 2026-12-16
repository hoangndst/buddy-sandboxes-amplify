import { CreateThreadForm } from "@/components/forms"

export default function NewThreadPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-2xl font-medium tracking-tight">New thread</h1>
      <CreateThreadForm />
    </div>
  )
}
