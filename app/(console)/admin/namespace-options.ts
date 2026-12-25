import "server-only"

import { redirect } from "next/navigation"

import { buddyParsed, load } from "@/lib/buddy"
import { adminUserListSchema } from "@/lib/admin-views"
import { namespaceListSchema, whoamiSchema } from "@/lib/schemas"

export async function adminNamespaces() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  if ("error" in identity) {
    return {
      active: "",
      options: [] as { value: string; label: string }[],
      sandboxUsers: new Map<string, string>(),
      unavailable: true as const,
    }
  }
  if (identity.data.role !== "admin") redirect("/")

  const [users, namespaces] = await Promise.all([
    load(() => buddyParsed("admin/users", adminUserListSchema)),
    load(() => buddyParsed("namespaces", namespaceListSchema)),
  ])
  const names = new Map<string, string>()
  const sandboxUsers = new Map<string, string>()
  if ("data" in users) {
    for (const user of users.data.items ?? []) {
      if (!user.namespace) continue
      names.set(user.namespace, user.namespace)
      if (user.id) sandboxUsers.set(user.namespace, user.id)
    }
  }
  if ("data" in namespaces) {
    for (const item of namespaces.data.items ?? []) {
      names.set(item.name, item.displayName?.trim() || item.name)
    }
  }
  const active =
    identity.data.activeNamespace?.trim() ||
    identity.data.namespace?.trim() ||
    ""
  if (active && !names.has(active)) names.set(active, active)
  const options = [...names.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((left, right) => left.label.localeCompare(right.label))
  return {
    active,
    options,
    sandboxUsers,
    unavailable: "error" in users,
  }
}
