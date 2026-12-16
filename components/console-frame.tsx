"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import {
  ChatsCircleIcon,
  CubeIcon,
  KeyIcon,
  ListChecksIcon,
  MoonIcon,
  RobotIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SquaresFourIcon,
  TicketIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react"

import { signOut } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

const groups = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Overview", icon: SquaresFourIcon },
      { href: "/sandboxes", label: "Sandboxes", icon: CubeIcon },
      { href: "/tasks", label: "Tasks", icon: ListChecksIcon },
      { href: "/threads", label: "Threads", icon: ChatsCircleIcon },
      { href: "/agents", label: "Agents", icon: RobotIcon },
    ],
  },
  {
    label: "Access",
    items: [
      { href: "/credentials", label: "Credentials", icon: KeyIcon },
      { href: "/namespaces", label: "Namespaces", icon: UsersThreeIcon },
      { href: "/tokens", label: "Tokens", icon: TicketIcon },
    ],
  },
  {
    label: "Admin",
    items: [{ href: "/admin", label: "Admin", icon: ShieldCheckIcon }],
  },
]

export function ThemeMenu() {
  const { setTheme } = useTheme()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
        <MoonIcon data-icon="inline-start" />
        Theme
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => setTheme("light")}>
            Light
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme("dark")}>
            Dark
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme("system")}>
            System
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ConsoleFrame({
  user,
  namespace,
  role,
  children,
}: {
  user: string
  namespace: string
  role?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  return (
    <SidebarProvider>
      <Sidebar variant="inset">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" render={<Link href="/" />}>
                <SquaresFourIcon />
                <span>Buddy Sandboxes</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          {groups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const active =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`)
                    const Icon = item.icon
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          render={<Link href={item.href} />}
                          isActive={active}
                        >
                          <Icon />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter>
          <div className="flex flex-col gap-3 px-2 py-1">
            <div className="grid min-w-0">
              <span className="truncate text-sm font-medium">{user}</span>
              <span className="truncate text-xs text-muted-foreground">
                {namespace}, {role || "member"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <ThemeMenu />
              <form action={signOut}>
                <Button type="submit" variant="outline" size="sm">
                  <SignOutIcon data-icon="inline-start" />
                  Sign out
                </Button>
              </form>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<a href="#main-content" />}
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to content
        </Button>
        <header className="flex h-14 items-center gap-2 px-4">
          <SidebarTrigger />
        </header>
        <main
          id="main-content"
          className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6"
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
