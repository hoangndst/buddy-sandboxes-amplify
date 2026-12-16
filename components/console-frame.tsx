"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import {
  CaretUpDownIcon,
  ChatsCircleIcon,
  CubeIcon,
  DesktopIcon,
  HouseIcon,
  KeyIcon,
  ListChecksIcon,
  MoonIcon,
  SignOutIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
  SunIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react"

import { signOut } from "@/app/actions/auth"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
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
  useSidebar,
} from "@/components/ui/sidebar"

const platform = [
  { href: "/", label: "Overview", icon: HouseIcon },
  { href: "/sandboxes", label: "Sandboxes", icon: CubeIcon },
  { href: "/tasks", label: "Tasks", icon: ListChecksIcon },
  { href: "/threads", label: "Threads", icon: ChatsCircleIcon },
  { href: "/agents", label: "Agents", icon: SlidersHorizontalIcon },
  { href: "/credentials", label: "Credentials", icon: KeyIcon },
  { href: "/namespaces", label: "Namespaces", icon: UsersThreeIcon },
]

function active(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`)
}

export function ThemeMenu() {
  const { setTheme } = useTheme()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label="Theme" />}
      >
        <MoonIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => setTheme("light")}>
            <SunIcon />
            Light
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme("dark")}>
            <MoonIcon />
            Dark
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme("system")}>
            <DesktopIcon />
            System
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function UserMenu({
  user,
  namespace,
  role,
}: {
  user: string
  namespace: string
  role?: string
}) {
  const { isMobile } = useSidebar()
  const { theme, setTheme } = useTheme()
  const initial = user.slice(0, 1).toUpperCase() || "B"
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
            <Avatar>
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{user}</span>
              <span className="truncate text-xs text-muted-foreground">
                {namespace}
              </span>
            </span>
            <CaretUpDownIcon className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={isMobile ? "bottom" : "right"}
            align="end"
            className="min-w-56"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-2 py-1.5 text-left text-sm">
                  <Avatar>
                    <AvatarFallback>{initial}</AvatarFallback>
                  </Avatar>
                  <span className="grid min-w-0">
                    <span className="truncate font-medium">{user}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {namespace}
                      {role ? `, ${role}` : ""}
                    </span>
                  </span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={theme ?? "system"}
              onValueChange={(value) => setTheme(value)}
            >
              <DropdownMenuLabel>Appearance</DropdownMenuLabel>
              <DropdownMenuRadioItem value="light">
                <SunIcon />
                Light
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <MoonIcon />
                Dark
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <DesktopIcon />
                System
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/tokens" />}>
              <KeyIcon />
              Tokens and sessions
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                void signOut()
              }}
            >
              <SignOutIcon />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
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
  const groups = [
    { label: "Platform", items: platform },
    ...(role === "admin"
      ? [
          {
            label: "Administration",
            items: [{ href: "/admin", label: "Admin", icon: SquaresFourIcon }],
          },
        ]
      : []),
  ]
  return (
    <SidebarProvider>
      <Sidebar variant="inset">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                render={<Link href="/" aria-label="Buddy Sandboxes home" />}
              >
                <Image
                  src="/assets/buddy.svg"
                  width={32}
                  height={32}
                  alt=""
                  aria-hidden="true"
                  unoptimized
                  className="shrink-0 object-contain"
                />
                <span className="text-sm font-medium">Buddy Sandboxes</span>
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
                    const current = active(pathname, item.href)
                    const Icon = item.icon
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          render={
                            <Link
                              href={item.href}
                              aria-current={current ? "page" : undefined}
                            />
                          }
                          isActive={current}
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
          <UserMenu user={user} namespace={namespace} role={role} />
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
        <header className="flex h-16 shrink-0 items-center gap-3 px-4">
          <SidebarTrigger />
        </header>
        <main
          id="main-content"
          className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col px-4 py-6 lg:px-6"
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
