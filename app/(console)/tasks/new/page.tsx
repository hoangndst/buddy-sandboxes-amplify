import { redirect } from "next/navigation"

export default function NewTaskRedirectPage() {
  redirect("/tasks?create=1")
}
