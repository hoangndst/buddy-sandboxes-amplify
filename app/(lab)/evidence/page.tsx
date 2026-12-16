import { LabHowTo } from "@/components/lab-how-to"
import { EvidencePublishForm } from "@/components/lab-publish-forms"
import { LabRecordList } from "@/components/lab-record-list"
import { LabShell } from "@/components/lab-shell"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { amplifyConfigured } from "@/lib/amplify"
import { listLabRecords } from "@/lib/lab"
import { getSession, sessionIsCurrent } from "@/lib/session"

export const metadata = {
  title: "Evidence Studio",
}

export default async function EvidencePage() {
  const session = await getSession()
  const signedIn = sessionIsCurrent(session)
  let records = [] as Awaited<ReturnType<typeof listLabRecords>>
  let error: string | null = null
  if (!amplifyConfigured()) {
    error = "Amplify backend is not configured on this host."
  } else {
    try {
      records = await listLabRecords("evidence")
    } catch (caught) {
      error =
        caught instanceof Error ? caught.message : "Failed to load evidence"
    }
  }
  return (
    <LabShell active="evidence">
      <PageIntro
        title="Evidence Studio"
        description="Repo, commit signals, diff, tests, duration, and an explicit list of what was not recorded."
      />
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Storage unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {signedIn ? (
        <EvidencePublishForm />
      ) : (
        <LabHowTo nextHref="/login?next=/evidence" />
      )}
      <section aria-labelledby="evidence-list">
        <h2 id="evidence-list" className="mb-3 text-base font-medium">
          Published packs
        </h2>
        <LabRecordList
          records={records}
          emptyTitle="No evidence packs yet"
          emptyDescription="Sign in and publish a finished task id to capture gaps."
          actionHref="/login?next=/evidence"
          actionLabel="Sign in to publish"
        />
      </section>
    </LabShell>
  )
}
