import Link from "next/link"

import { PageIntro } from "@/components/page-intro"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { adminBlock } from "./gate"

const sections = [
  {
    href: "/admin/users",
    title: "Users",
    detail: "Tenant accounts, roles, and namespace quotas.",
  },
  {
    href: "/admin/resources",
    title: "Platform resources",
    detail: "Sandboxes owned by a tenant user.",
  },
  {
    href: "/admin/runtimes",
    title: "Runtimes",
    detail: "Built-in and registered harnesses.",
  },
  {
    href: "/admin/audit-log",
    title: "Audit log",
    detail: "Namespace audit events.",
  },
  {
    href: "/admin/settings",
    title: "Settings",
    detail: "Provisioning limits and defaults.",
  },
]

export default async function AdminPage() {
  const blocked = await adminBlock()
  if (blocked) return blocked
  return (
    <div>
      <PageIntro
        title="Admin"
        description="Users, resources, runtimes, audit, and settings. Shown for the admin role."
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Section</TableHead>
            <TableHead>Contents</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sections.map((section) => (
            <TableRow key={section.href}>
              <TableCell>
                <Link
                  className="font-medium underline-offset-4 hover:underline"
                  href={section.href}
                >
                  {section.title}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {section.detail}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
