import { AdminSettingsConsole } from "./settings-console"

export const metadata = { title: "Administration settings" }

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl min-w-0">
      <h1 className="mb-6 text-3xl font-medium tracking-tight">
        Administration settings
      </h1>
      <AdminSettingsConsole />
    </div>
  )
}
