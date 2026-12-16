import Image from "next/image"
import Link from "next/link"

import { ThemeMenu } from "@/components/console-frame"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

const links = [
  { href: "/explore", label: "Explorer", id: "explore" as const },
  { href: "/arena", label: "Arena", id: "arena" as const },
  { href: "/evidence", label: "Evidence", id: "evidence" as const },
  { href: "/security", label: "Security", id: "security" as const },
]

export function LabShell({
  children,
  active,
}: {
  children: React.ReactNode
  active: "explore" | "arena" | "evidence" | "security"
}) {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/explore" className="flex items-center gap-2">
            <Image
              src="/assets/buddy.svg"
              alt=""
              width={24}
              height={24}
              className="size-6"
            />
            <span className="text-sm font-medium tracking-tight">
              Buddy Lab
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <nav className="hidden items-center gap-1 sm:flex" aria-label="Lab">
              {links.map((link) => (
                <Button
                  key={link.href}
                  size="sm"
                  variant={link.id === active ? "secondary" : "ghost"}
                  nativeButton={false}
                  render={<Link href={link.href} />}
                  aria-current={link.id === active ? "page" : undefined}
                >
                  {link.label}
                </Button>
              ))}
            </nav>
            <Separator
              orientation="vertical"
              className="mx-1 hidden h-5 sm:block"
            />
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href="/login" />}
            >
              Console
            </Button>
            <ThemeMenu />
          </div>
        </div>
        <nav
          className="mx-auto flex w-full max-w-5xl gap-1 overflow-x-auto px-4 pb-3 sm:hidden sm:px-6"
          aria-label="Lab sections"
        >
          {links.map((link) => (
            <Button
              key={link.href}
              size="sm"
              variant={link.id === active ? "secondary" : "outline"}
              nativeButton={false}
              render={<Link href={link.href} />}
              aria-current={link.id === active ? "page" : undefined}
            >
              {link.label}
            </Button>
          ))}
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  )
}
