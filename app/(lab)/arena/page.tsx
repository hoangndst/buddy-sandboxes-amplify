import { LabHowTo } from "@/components/lab-how-to"
import { ArenaPublishForm } from "@/components/lab-publish-forms"
import { LabRecordList } from "@/components/lab-record-list"
import { LabShell } from "@/components/lab-shell"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { amplifyConfigured } from "@/lib/amplify"
import { listLabRecords } from "@/lib/lab"
import { getSession, sessionIsCurrent } from "@/lib/session"

export const metadata = {
  title: "Agent Arena",
}

export default async function ArenaPage() {
  const session = await getSession()
  const signedIn = sessionIsCurrent(session)
  let records = [] as Awaited<ReturnType<typeof listLabRecords>>
  let error: string | null = null
  if (!amplifyConfigured()) {
    error = "Amplify backend is not configured on this host."
  } else {
    try {
      records = await listLabRecords("arena")
    } catch (caught) {
      error = caught instanceof Error ? caught.message : "Failed to load arena"
    }
  }
  return (
    <LabShell active="arena">
      <PageIntro
        title="Agent Arena"
        description="One prompt, more than one agent. Real Buddy attempts only: status, diff, tests, time, and cost. No invented score."
      />
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Storage unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {signedIn ? (
        <ArenaPublishForm />
      ) : (
        <LabHowTo nextHref="/login?next=/arena" />
      )}
      <section aria-labelledby="arena-list">
        <h2 id="arena-list" className="mb-3 text-base font-medium">
          Published arenas
        </h2>
        <LabRecordList
          records={records}
          emptyTitle="No arena publishes yet"
          emptyDescription="Sign in, paste two or more task ids that share a prompt, then publish."
          actionHref="/login?next=/arena"
          actionLabel="Sign in to publish"
        />
      </section>
    </LabShell>
  )
}
