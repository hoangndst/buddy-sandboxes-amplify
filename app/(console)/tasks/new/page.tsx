import { CreateTaskForm } from "@/components/forms"

export default function NewTaskPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-2xl font-medium tracking-tight">New task</h1>
      <CreateTaskForm />
    </div>
  )
}
