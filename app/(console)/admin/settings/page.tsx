import { AdminSettingsConsole } from "./settings-console"

export const metadata = { title: "Administration settings" }

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <h1 className="text-3xl font-medium tracking-tight">
        Administration settings
      </h1>
      <AdminSettingsConsole />
    </div>
  )
}
