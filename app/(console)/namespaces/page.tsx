import { redirect } from "next/navigation"

export default function NamespacesRedirectPage() {
  redirect("/namespace/settings")
}
