import { LabHowTo } from "@/components/lab-how-to"
import { LabRecordList } from "@/components/lab-record-list"
import { LabShell } from "@/components/lab-shell"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { amplifyConfigured } from "@/lib/amplify"
import { listLabRecords } from "@/lib/lab"

export const metadata = {
  title: "Public Explorer",
}

export default async function ExplorePage() {
  let records = [] as Awaited<ReturnType<typeof listLabRecords>>
  let error: string | null = null
  if (!amplifyConfigured()) {
    error = "Amplify backend is not configured on this host."
  } else {
    try {
      records = await listLabRecords()
    } catch (caught) {
      error =
        caught instanceof Error ? caught.message : "Failed to load records"
    }
  }
  return (
    <LabShell active="explore">
      <PageIntro
        title="Public Explorer"
        description="Recorded Buddy work published for anyone to read. No console token required."
      />
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Storage unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {records.length === 0 ? <LabHowTo nextHref="/login?next=/tasks" /> : null}
      <section aria-labelledby="published">
        <h2 id="published" className="mb-3 text-base font-medium">
          Published records
        </h2>
        <LabRecordList
          records={records}
          emptyTitle="Nothing published yet"
          emptyDescription="Open a task in the console and click Publish to Explorer."
          actionHref="/login?next=/tasks"
          actionLabel="Sign in → tasks"
        />
      </section>
    </LabShell>
  )
}
