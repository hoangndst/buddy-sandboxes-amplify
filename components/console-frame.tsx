"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import {
  CaretRightIcon,
  CaretUpDownIcon,
  ChatsCircleIcon,
  CubeIcon,
  DesktopIcon,
  GearIcon,
  HouseIcon,
  KeyIcon,
  ListChecksIcon,
  MoonIcon,
  RobotIcon,
  ScrollIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SunIcon,
  UserCircleIcon,
} from "@phosphor-icons/react"

import { signOut } from "@/app/actions/auth"
import { BreadcrumbOverrideProvider } from "@/components/breadcrumb-override"
import { RouteBreadcrumb } from "@/components/route-breadcrumb"
import {
  NamespaceSwitcher,
  type NamespaceItem,
} from "@/components/namespace-switcher"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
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
import { Separator } from "@/components/ui/separator"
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

const workspace = [
  { href: "/", label: "Overview", icon: HouseIcon },
  { href: "/sandboxes", label: "Sandboxes", icon: CubeIcon },
  { href: "/tasks", label: "Tasks", icon: ListChecksIcon },
  { href: "/threads", label: "Threads", icon: ChatsCircleIcon },
  { href: "/credentials", label: "Credentials", icon: KeyIcon },
  { href: "/agents", label: "Agents", icon: RobotIcon },
]

const adminItems = [
  { href: "/admin/resources", label: "Platform resources" },
  { href: "/admin/runtimes", label: "Runtimes" },
  { href: "/admin/audit-log", label: "Audit log" },
  { href: "/admin/settings", label: "Settings" },
]

function active(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`)
}

function isFullWidth(pathname: string) {
  return (
    /^\/executions\/[^/]+$/.test(pathname) ||
    /^\/sandboxes\/[^/]+\/terminal$/.test(pathname) ||
    /^\/sandboxes\/[^/]+\/sessions\/[^/]+$/.test(pathname)
  )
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
            <DropdownMenuItem render={<Link href="/account/settings" />}>
              <UserCircleIcon />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/namespace/settings" />}>
              <GearIcon />
              Namespace settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/tokens" />}>
              <KeyIcon />
              Tokens & sessions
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

function ConsoleSidebar({
  user,
  namespace,
  namespaceLabel,
  namespaceRole,
  namespaces,
  ownedCount,
  maxOwned,
  role,
}: {
  user: string
  namespace: string
  namespaceLabel: string
  namespaceRole?: string
  namespaces: NamespaceItem[]
  ownedCount?: number
  maxOwned?: number
  role?: string
}) {
  const pathname = usePathname()
  const { state, isMobile, setOpenMobile } = useSidebar()
  const inAdmin = pathname.startsWith("/admin")
  const canViewAudit = namespaceRole === "owner" || namespaceRole === "admin"
  const namespaceItems = [
    {
      href: "/namespace/settings",
      label: "Settings",
      icon: GearIcon,
    },
    ...(canViewAudit
      ? [
          {
            href: "/namespace/audit-log",
            label: "Audit log",
            icon: ScrollIcon,
          },
        ]
      : []),
  ]
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <NamespaceSwitcher
          activeNamespace={namespace}
          label={namespaceLabel}
          activeRole={namespaceRole}
          items={namespaces}
          ownedCount={ownedCount}
          maxOwned={maxOwned}
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {workspace.map((item) => {
                const current = active(pathname, item.href)
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      render={
                        <Link
                          href={item.href}
                          aria-current={current ? "page" : undefined}
                          onNavigate={() => setOpenMobile(false)}
                        />
                      }
                      isActive={current}
                    >
                      <Icon weight="regular" aria-hidden="true" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Namespace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {namespaceItems.map((item) => {
                const current = active(pathname, item.href)
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      render={
                        <Link
                          href={item.href}
                          aria-current={current ? "page" : undefined}
                          onNavigate={() => setOpenMobile(false)}
                        />
                      }
                      isActive={current}
                    >
                      <Icon weight="regular" aria-hidden="true" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {role === "admin" ? (
          <SidebarGroup className="mt-auto">
            <SidebarMenu>
              <SidebarMenuItem>
                {!isMobile && state === "collapsed" ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <SidebarMenuButton
                          aria-label="Administration"
                          tooltip="Administration"
                          isActive={inAdmin}
                        />
                      }
                    >
                      <ShieldCheckIcon weight="regular" aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="right" align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Administration</DropdownMenuLabel>
                        {adminItems.map((item) => (
                          <DropdownMenuItem
                            key={item.href}
                            render={
                              <Link
                                href={item.href}
                                aria-current={
                                  pathname === item.href ? "page" : undefined
                                }
                              />
                            }
                          >
                            {item.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Collapsible
                    key={inAdmin ? "admin" : "workspace"}
                    defaultOpen={inAdmin}
                  >
                    <CollapsibleTrigger
                      render={<SidebarMenuButton className="group/admin" />}
                    >
                      <ShieldCheckIcon weight="regular" aria-hidden="true" />
                      <span>Administration</span>
                      <CaretRightIcon
                        weight="regular"
                        aria-hidden="true"
                        className="ml-auto group-aria-expanded/admin:rotate-90"
                      />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {adminItems.map((item) => (
                          <SidebarMenuSubItem key={item.href}>
                            <SidebarMenuSubButton
                              isActive={pathname === item.href}
                              render={
                                <Link
                                  href={item.href}
                                  aria-current={
                                    pathname === item.href ? "page" : undefined
                                  }
                                  onNavigate={() => setOpenMobile(false)}
                                />
                              }
                            >
                              <span>{item.label}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        ) : null}
      </SidebarContent>
      <SidebarFooter>
        <UserMenu user={user} namespace={namespaceLabel} role={role} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function ConsoleMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const fullWidth = isFullWidth(pathname)
  return (
    <SidebarInset
      className={
        fullWidth
          ? "flex h-[calc(100svh-1rem)] min-h-0 min-w-0 flex-col overflow-hidden"
          : "flex min-h-0 min-w-0 flex-col overflow-hidden"
      }
    >
      <Button
        variant="outline"
        size="sm"
        nativeButton={false}
        render={<a href="#main-content" />}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </Button>
      <header className="flex h-16 min-w-0 shrink-0 items-center gap-2 overflow-x-auto">
        <div className="flex min-w-0 items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mr-2 data-vertical:h-4 data-vertical:self-auto"
          />
          <RouteBreadcrumb />
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className={
          fullWidth
            ? "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-4 py-3 lg:px-6"
            : "relative mx-auto flex min-h-0 w-full max-w-[1680px] min-w-0 flex-1 flex-col overflow-y-auto px-4 py-6 lg:px-8 2xl:px-10"
        }
      >
        {children}
      </main>
    </SidebarInset>
  )
}

export function ConsoleFrame({
  user,
  namespace,
  namespaceLabel,
  namespaceRole,
  namespaces,
  ownedCount,
  maxOwned,
  role,
  children,
}: {
  user: string
  namespace: string
  namespaceLabel: string
  namespaceRole?: string
  namespaces: NamespaceItem[]
  ownedCount?: number
  maxOwned?: number
  role?: string
  children: React.ReactNode
}) {
  return (
    <BreadcrumbOverrideProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <ConsoleSidebar
          user={user}
          namespace={namespace}
          namespaceLabel={namespaceLabel}
          namespaceRole={namespaceRole}
          namespaces={namespaces}
          ownedCount={ownedCount}
          maxOwned={maxOwned}
          role={role}
        />
        <ConsoleMain>{children}</ConsoleMain>
      </SidebarProvider>
    </BreadcrumbOverrideProvider>
  )
}
