import Image from "next/image"

import { LoginForm } from "@/app/login/login-form"
import { ThemeMenu } from "@/components/console-frame"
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
  const githubError =
    typeof params.githubError === "string" ? params.githubError : undefined
  return (
    <main className="relative flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ThemeMenu />
      </div>
      <section className="w-full max-w-sm" aria-labelledby="login-title">
        <LoginForm
          returnTo={safeReturnTo(params.returnTo ?? params.next)}
          githubError={githubError}
        >
          <div className="flex w-full items-center justify-center gap-3 text-center">
            <Image
              src="/assets/buddy.svg"
              width={40}
              height={40}
              alt=""
              aria-hidden="true"
            />
            <span className="font-medium">Buddy Sandboxes</span>
          </div>
        </LoginForm>
      </section>
    </main>
  )
}
