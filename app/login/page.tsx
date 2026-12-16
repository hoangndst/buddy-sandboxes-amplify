import { LoginForm } from "@/app/login/login-form"
import { safeReturnTo } from "@/lib/github-auth"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    githubError?: string
    next?: string
    returnTo?: string
  }>
}) {
  const params = await searchParams
  return (
    <LoginForm
      githubError={params.githubError}
      returnTo={safeReturnTo(params.returnTo ?? params.next)}
    />
  )
}
