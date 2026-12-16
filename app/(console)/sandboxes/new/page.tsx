import { CreateSandboxForm } from "@/components/create-sandbox-form"
import { buddyParsed, load } from "@/lib/buddy"
import { credentialListSchema } from "@/lib/schemas"

export const metadata = { title: "Create sandbox" }

export default async function NewSandboxPage() {
  const listed = await load(() =>
    buddyParsed("credentials", credentialListSchema)
  )
  const credentials =
    "data" in listed
      ? (listed.data.items ?? []).flatMap((item) =>
          item.id
            ? [
                {
                  id: item.id,
                  service: item.service,
                  name: item.name,
                  scope: item.scope,
                  defaultModel: item.defaultModel ?? undefined,
                },
              ]
            : []
        )
      : []
  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8">
        <h1 className="text-3xl font-medium tracking-tight">Create sandbox</h1>
      </header>
      <CreateSandboxForm credentials={credentials} />
    </div>
  )
}
