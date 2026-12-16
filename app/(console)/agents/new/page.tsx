import { CreateAgentForm } from "@/components/forms"
import { PageIntro } from "@/components/page-intro"

export default function NewAgentPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageIntro
        title="New agent"
        description="A harness, a model, and a credential."
      />
      <CreateAgentForm />
    </div>
  )
}
