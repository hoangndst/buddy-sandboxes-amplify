import { CreateSandboxForm } from "@/components/forms"
import { PageIntro } from "@/components/page-intro"

export default function NewSandboxPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageIntro
        title="New sandbox"
        description="Isolated workspace. Metadata access and internal network traffic stay blocked."
      />
      <CreateSandboxForm />
    </div>
  )
}
