import { PageIntro } from "@/components/page-intro"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { adminSettingsSchema } from "@/lib/admin-views"

import { adminBlock, RequestFailed } from "../gate"

export default async function AdminSettingsPage() {
  const blocked = await adminBlock()
  if (blocked) return blocked
  const result = await load(() =>
    buddyParsed("admin/settings", adminSettingsSchema)
  )
  return (
    <div>
      <PageIntro
        title="Settings"
        description="Runtime defaults and provisioning limits."
      />
      {"error" in result ? (
        <RequestFailed error={result.error} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Setting</TableHead>
              <TableHead>Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Provisioning</TableCell>
              <TableCell>
                {result.data.provisioningEnabled ? "Enabled" : "Disabled"}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Default namespace quota</TableCell>
              <TableCell className="tabular-nums">
                {result.data.defaultMaxOwnedNamespaces}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Tenant limit</TableCell>
              <TableCell className="tabular-nums">
                {result.data.provisioningTenantLimit}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Concurrent limit</TableCell>
              <TableCell className="tabular-nums">
                {result.data.provisioningConcurrentLimit}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      )}
    </div>
  )
}
