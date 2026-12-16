import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const steps = [
  {
    title: "Sign in to the console",
    body: "Use a Buddy API token or GitHub. Lab pages stay public; publishing needs a session.",
  },
  {
    title: "Run real work in Buddy",
    body: "Create agents and tasks as usual. Lab never invents scores or fake attempts.",
  },
  {
    title: "Publish a snapshot",
    body: "Task detail → Publish to Explorer. Arena and Evidence take task ids. Security freezes the live matrix.",
  },
  {
    title: "Share the public URL",
    body: "Anyone can open /explore, /arena, /evidence, or /security without a token.",
  },
]

export function LabHowTo({ nextHref = "/login" }: { nextHref?: string }) {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>How to use</CardTitle>
        <CardDescription>
          Empty until you publish. Storage is Amplify Postgres. Buddy remains
          the system of record.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-4">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center bg-muted font-mono text-xs">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="font-medium">{step.title}</p>
                <p className="mt-1 text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button nativeButton={false} render={<Link href={nextHref} />}>
            Open console
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/tasks" />}
          >
            Go to tasks
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
