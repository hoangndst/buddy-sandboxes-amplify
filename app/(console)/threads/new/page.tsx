import { CreateThreadForm } from "@/components/forms"
import { PageIntro } from "@/components/page-intro"

export default function NewThreadPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageIntro
        title="New thread"
        description="A conversation with an agent in a workspace sandbox."
      />
      <CreateThreadForm />
    </div>
  )
}
