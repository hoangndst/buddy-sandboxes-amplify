import { buddyParsed, load } from "@/lib/buddy"
import { adminSettingsSchema, adminUserListSchema } from "@/lib/admin-views"

import { adminBlock, RequestFailed } from "../gate"
import { AdminSettingsConsole } from "./settings-console"

export const metadata = { title: "Administration settings" }

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>
}) {
  const blocked = await adminBlock()
  if (blocked) return blocked
  const query = await searchParams
  const tab = query.tab === "users" ? "users" : "platform"
  const [settings, users] = await Promise.all([
    load(() => buddyParsed("admin/settings", adminSettingsSchema)),
    load(() => buddyParsed("admin/users", adminUserListSchema)),
  ])
  if ("error" in settings) {
    return (
      <div className="mx-auto w-full max-w-7xl min-w-0">
        <h1 className="mb-6 text-3xl font-medium tracking-tight">
          Administration settings
        </h1>
        <RequestFailed error={settings.error} />
      </div>
    )
  }
  if ("error" in users) {
    return (
      <div className="mx-auto w-full max-w-7xl min-w-0">
        <h1 className="mb-6 text-3xl font-medium tracking-tight">
          Administration settings
        </h1>
        <RequestFailed error={users.error} />
      </div>
    )
  }
  return (
    <div className="mx-auto w-full max-w-7xl min-w-0">
      <h1 className="mb-6 text-3xl font-medium tracking-tight">
        Administration settings
      </h1>
      <AdminSettingsConsole
        tab={tab}
        settings={settings.data}
        users={users.data.items ?? []}
      />
    </div>
  )
}
