import { LabHowTo } from "@/components/lab-how-to"
import { SecurityPublishForm } from "@/components/lab-publish-forms"
import { LabRecordList } from "@/components/lab-record-list"
import { LabShell } from "@/components/lab-shell"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { amplifyConfigured } from "@/lib/amplify"
import { listLabRecords } from "@/lib/lab"
import { securityControls, type ControlStatus } from "@/lib/security-lab"
import { getSession, sessionIsCurrent } from "@/lib/session"

export const metadata = {
  title: "Security Lab",
}

const tone: Record<
  ControlStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  configured: "secondary",
  observed: "default",
  tested: "default",
  passed: "default",
  failed: "destructive",
  untested: "outline",
}

export default async function SecurityPage() {
  const session = await getSession()
  const signedIn = sessionIsCurrent(session)
  const controls = securityControls()
  let records = [] as Awaited<ReturnType<typeof listLabRecords>>
  let error: string | null = null
  if (amplifyConfigured()) {
    try {
      records = await listLabRecords("security")
    } catch (caught) {
      error =
        caught instanceof Error ? caught.message : "Failed to load snapshots"
    }
  }
  return (
    <LabShell active="security">
      <PageIntro
        title="Security Lab"
        description="Each control is marked configured, observed, tested, passed, failed, or untested. Nothing is marked passed without a real check."
      />
      {!signedIn ? <LabHowTo nextHref="/login?next=/security" /> : null}
      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Live matrix</CardTitle>
              <CardDescription>
                Observed from this process env and app wiring. Refresh after
                config changes.
              </CardDescription>
            </div>
            {signedIn ? <SecurityPublishForm /> : null}
          </div>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Area</TableHead>
                <TableHead>Control</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Evidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {controls.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="align-top text-muted-foreground">
                    {row.area}
                  </TableCell>
                  <TableCell className="align-top">
                    <p className="font-medium">{row.title}</p>
                    <p className="mt-1 text-muted-foreground">{row.detail}</p>
                  </TableCell>
                  <TableCell className="align-top">
                    <Badge variant={tone[row.status]}>{row.status}</Badge>
                  </TableCell>
                  <TableCell className="align-top text-pretty">
                    {row.evidence}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Snapshots unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <section aria-labelledby="snapshots">
        <h2 id="snapshots" className="mb-3 text-base font-medium">
          Published snapshots
        </h2>
        <LabRecordList
          records={records}
          emptyTitle="No security snapshots yet"
          emptyDescription="Sign in and publish to freeze this matrix for sharing."
          actionHref="/login?next=/security"
          actionLabel="Sign in to publish"
        />
      </section>
    </LabShell>
  )
}
