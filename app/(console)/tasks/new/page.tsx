import { CreateTaskForm } from "@/components/forms"
import { PageIntro } from "@/components/page-intro"

export default function NewTaskPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageIntro
        title="New task"
        description="The prompt an agent runs inside a sandbox."
      />
      <CreateTaskForm />
    </div>
  )
}
