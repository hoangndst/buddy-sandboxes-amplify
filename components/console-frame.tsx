"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import type { ComponentProps } from "react"
import {
  CaretRightIcon,
  CaretUpDownIcon,
  ChatsCircleIcon,
  ChatsIcon,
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
  StorefrontIcon,
  UserCircleIcon,
} from "@phosphor-icons/react"

import { signOut } from "@/app/actions/auth"
import { BreadcrumbOverrideProvider } from "@/components/breadcrumb-override"
import { ConsoleCommandMenu } from "@/components/console-command-menu"
import { RouteBreadcrumb } from "@/components/route-breadcrumb"
import {
  NamespaceSwitcher,
  type NamespaceItem,
} from "@/components/namespace-switcher"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { Skeleton } from "@/components/ui/skeleton"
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

type SidebarIdentity = {
  role?: string
  user: string
  userImageUrl?: string | null
  namespace: string
  namespaceRole?: string
  namespaceLabel: string
  namespaces: NamespaceItem[]
  ownedNamespaces?: number
  effectiveMaxOwnedNamespaces?: number
}

function IdentitySkeleton() {
  return (
    <div className="flex h-12 items-center gap-2 p-2">
      <Skeleton className="size-8 shrink-0" />
      <div className="grid flex-1 gap-1 group-data-[collapsible=icon]:hidden">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  )
}

function active(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`)
}

function isFullWidth(pathname: string) {
  return (
    pathname === "/threads" ||
    /^\/executions\/[^/]+$/.test(pathname) ||
    /^\/sandboxes\/[^/]+\/terminal$/.test(pathname) ||
    /^\/sandboxes\/[^/]+\/sessions\/[^/]+$/.test(pathname) ||
    /^\/threads\/[^/]+$/.test(pathname)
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

function ConsoleUserMenu({
  user,
  userImageUrl,
  namespace,
}: {
  user: string
  userImageUrl?: string | null
  namespace: string | null
}) {
  const { isMobile, setOpenMobile } = useSidebar()
  const { theme, setTheme } = useTheme()
  const initial = user.slice(0, 1).toUpperCase() || "B"
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
            <Avatar>
              <AvatarImage src={userImageUrl ?? undefined} alt="" />
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{user}</span>
              {namespace === null ? (
                <Skeleton className="h-4 w-20" />
              ) : (
                <span className="truncate text-xs text-muted-foreground">
                  {namespace}
                </span>
              )}
            </div>
            <CaretUpDownIcon className="ml-auto size-4" aria-hidden="true" />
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
                    <AvatarImage src={userImageUrl ?? undefined} alt="" />
                    <AvatarFallback>{initial}</AvatarFallback>
                  </Avatar>
                  <div className="grid min-w-0">
                    <span className="truncate font-medium">{user}</span>
                    {namespace === null ? (
                      <Skeleton className="h-4 w-20" />
                    ) : (
                      <span className="truncate text-xs text-muted-foreground">
                        {namespace}
                      </span>
                    )}
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={theme}
              onValueChange={(value) => setTheme(value)}
            >
              <DropdownMenuLabel>Appearance</DropdownMenuLabel>
              <DropdownMenuRadioItem value="light">
                <SunIcon weight="regular" aria-hidden="true" />
                Light
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <MoonIcon weight="regular" aria-hidden="true" />
                Dark
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <DesktopIcon weight="regular" aria-hidden="true" />
                System
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={
                <Link
                  onNavigate={() => setOpenMobile(false)}
                  href="/account/settings"
                />
              }
            >
              <UserCircleIcon aria-hidden="true" />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem
              render={
                <Link
                  onNavigate={() => setOpenMobile(false)}
                  href="/namespace/settings"
                />
              }
            >
              <GearIcon aria-hidden="true" />
              Namespace settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={
                <Link onNavigate={() => setOpenMobile(false)} href="/tokens" />
              }
            >
              <KeyIcon aria-hidden="true" />
              Tokens & sessions
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                void signOut()
              }}
            >
              <SignOutIcon aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function ConsoleSidebar({
  identity,
  pending,
  publicOnly = false,
  ...props
}: ComponentProps<typeof Sidebar> & {
  identity?: SidebarIdentity
  pending?: boolean
  publicOnly?: boolean
}) {
  const pathname = usePathname()
  const { state, isMobile, setOpenMobile } = useSidebar()
  const inAdmin = pathname.startsWith("/admin/")
  const marketplaceChrome = pathname.startsWith("/marketplace")
  const workspaceItems = (
    marketplaceChrome
      ? [
          {
            title: "Overview",
            url: "/",
            icon: <HouseIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Sandboxes",
            url: "/sandboxes",
            icon: <CubeIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Tasks",
            url: "/tasks",
            icon: <ListChecksIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Credentials",
            url: "/credentials",
            icon: <KeyIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Threads",
            url: "/threads",
            icon: <ChatsCircleIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Skills",
            url: "/skills",
            icon: <ScrollIcon aria-hidden="true" />,
          },
          {
            title: "Agents",
            url: "/agents",
            icon: <RobotIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Marketplace",
            url: "/marketplace",
            icon: <StorefrontIcon weight="regular" aria-hidden="true" />,
          },
        ]
      : [
          {
            title: "Overview",
            url: "/",
            icon: <HouseIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Sandboxes",
            url: "/sandboxes",
            icon: <CubeIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Agents",
            url: "/agents",
            icon: <RobotIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Threads",
            url: "/threads",
            icon: <ChatsIcon aria-hidden="true" />,
          },
          {
            title: "Skills",
            url: "/skills",
            icon: <ScrollIcon aria-hidden="true" />,
          },
          {
            title: "Tasks",
            url: "/tasks",
            icon: <ListChecksIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Credentials",
            url: "/credentials",
            icon: <KeyIcon weight="regular" aria-hidden="true" />,
          },
          {
            title: "Marketplace",
            url: "/marketplace",
            icon: <StorefrontIcon weight="regular" aria-hidden="true" />,
          },
        ]
  )
    .filter((item) => !publicOnly || item.url === "/marketplace")
    .map((item) => ({
      ...item,
      isActive: active(pathname, item.url),
    }))
  const canViewAudit =
    identity?.namespaceRole === "owner" || identity?.namespaceRole === "admin"
  const namespaceItems = [
    {
      title: "Settings",
      url: "/namespace/settings",
      icon: <GearIcon weight="regular" aria-hidden="true" />,
      isActive: pathname === "/namespace/settings",
    },
    ...(canViewAudit
      ? [
          {
            title: "Audit log",
            url: "/namespace/audit-log",
            icon: <ScrollIcon weight="regular" aria-hidden="true" />,
            isActive: pathname === "/namespace/audit-log",
          },
        ]
      : []),
  ]
  const adminItems = [
    { title: "Platform resources", url: "/admin/resources" },
    { title: "Runtimes", url: "/admin/runtimes" },
    { title: "Audit log", url: "/admin/audit-log" },
    { title: "Settings", url: "/admin/settings" },
  ]

  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        {identity ? (
          <NamespaceSwitcher
            key={identity.namespace}
            pending={pending}
            activeNamespace={identity.namespace}
            label={identity.namespaceLabel}
            activeRole={identity.namespaceRole}
            items={identity.namespaces}
            ownedCount={identity.ownedNamespaces}
            maxOwned={identity.effectiveMaxOwnedNamespaces}
          />
        ) : publicOnly ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                tooltip="Buddy Sandboxes"
                render={<Link href="/marketplace" />}
              >
                <span className="flex size-8 shrink-0 items-center justify-center">
                  <Image
                    src="/assets/buddy.svg"
                    width={28}
                    height={28}
                    alt=""
                    aria-hidden="true"
                    unoptimized
                    className="object-contain"
                  />
                </span>
                <span className="min-w-0 truncate font-medium group-data-[collapsible=icon]:hidden">
                  Buddy Sandboxes
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : (
          <IdentitySkeleton />
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu>
            {workspaceItems.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  tooltip={item.title}
                  render={
                    <Link
                      onNavigate={() => setOpenMobile(false)}
                      href={item.url}
                      aria-current={item.isActive ? "page" : undefined}
                    />
                  }
                  isActive={item.isActive}
                >
                  {item.icon}
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {!publicOnly ? (
          <SidebarGroup>
            <SidebarGroupLabel>Namespace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {namespaceItems.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      size="sm"
                      tooltip={item.title}
                      render={
                        <Link
                          onNavigate={() => setOpenMobile(false)}
                          href={item.url}
                          aria-current={item.isActive ? "page" : undefined}
                        />
                      }
                      isActive={item.isActive}
                    >
                      {item.icon}
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
        {identity?.role === "admin" ? (
          <SidebarGroup className="mt-auto">
            <SidebarMenu>
              <SidebarMenuItem>
                {!isMobile && state === "collapsed" ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <SidebarMenuButton
                          aria-label="Administration"
                          isActive={inAdmin}
                        />
                      }
                    >
                      <ShieldCheckIcon aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="right" align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Administration</DropdownMenuLabel>
                        {adminItems.map(({ title, url }) => (
                          <DropdownMenuItem
                            key={url}
                            render={
                              <Link
                                href={url}
                                aria-current={
                                  pathname === url ? "page" : undefined
                                }
                              />
                            }
                          >
                            {title}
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
                      <ShieldCheckIcon aria-hidden="true" />
                      <span>Administration</span>
                      <CaretRightIcon
                        aria-hidden="true"
                        className="ml-auto group-aria-expanded/admin:rotate-90"
                      />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {adminItems.map(({ title, url }) => (
                          <SidebarMenuSubItem key={url}>
                            <SidebarMenuSubButton
                              isActive={pathname === url}
                              render={
                                <Link
                                  href={url}
                                  aria-current={
                                    pathname === url ? "page" : undefined
                                  }
                                  onNavigate={() => setOpenMobile(false)}
                                />
                              }
                            >
                              <span>{title}</span>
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
        {identity ? (
          <ConsoleUserMenu
            user={identity.user}
            userImageUrl={identity.userImageUrl}
            namespace={identity.namespaceLabel}
          />
        ) : publicOnly ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  <Link href={`/login?next=${encodeURIComponent(pathname)}`} />
                }
              >
                <UserCircleIcon aria-hidden="true" />
                <span>Sign in</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : (
          <IdentitySkeleton />
        )}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function ConsoleMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const fullWidth = isFullWidth(pathname)
  const marketplaceChrome = pathname.startsWith("/marketplace")
  return (
    <SidebarInset
      className={
        fullWidth
          ? "flex h-[calc(100svh-1rem)] min-h-0 min-w-0 flex-col overflow-hidden"
          : marketplaceChrome
            ? "flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background"
            : "flex min-h-svh min-w-0 flex-col"
      }
    >
      <Button
        nativeButton={false}
        variant="outline"
        size="sm"
        render={<a href="#main-content" />}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </Button>
      {marketplaceChrome ? (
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
      ) : (
        <>
          <header className="flex h-12 min-w-0 shrink-0 items-center justify-between gap-2 px-4">
            <div className="no-scrollbar flex min-w-0 items-center gap-3 overflow-x-auto">
              <SidebarTrigger className="-ml-1 shrink-0" />
              <Separator
                orientation="vertical"
                className="data-vertical:h-4 data-vertical:self-auto"
              />
              <RouteBreadcrumb />
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ConsoleCommandMenu />
            </div>
          </header>
          <Separator />
        </>
      )}
      <div
        id="main-content"
        tabIndex={-1}
        className={
          fullWidth
            ? "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-4 py-3 lg:px-6"
            : marketplaceChrome
              ? "mx-auto min-h-0 w-full max-w-[1680px] min-w-0 flex-1 overflow-y-auto px-4 py-6 lg:px-8 2xl:px-10"
              : "mx-auto w-full max-w-[1680px] min-w-0 flex-1 px-4 py-6 lg:px-8 2xl:px-10"
        }
      >
        {children}
      </div>
    </SidebarInset>
  )
}

export function ConsoleFrame({
  user,
  userImageUrl,
  namespace,
  namespaceLabel,
  namespaceRole,
  namespaces,
  ownedCount,
  maxOwned,
  role,
  pending,
  publicOnly = false,
  children,
}: {
  user?: string
  userImageUrl?: string | null
  namespace?: string
  namespaceLabel?: string
  namespaceRole?: string
  namespaces?: NamespaceItem[]
  ownedCount?: number
  maxOwned?: number
  role?: string
  pending?: boolean
  publicOnly?: boolean
  children: React.ReactNode
}) {
  const identity: SidebarIdentity | undefined =
    publicOnly || !user || !namespace
      ? undefined
      : {
          user,
          userImageUrl,
          role,
          namespace,
          namespaceRole,
          namespaceLabel: namespaceLabel || namespace,
          namespaces: namespaces ?? [],
          ownedNamespaces: ownedCount,
          effectiveMaxOwnedNamespaces: maxOwned,
        }
  const pathname = usePathname()
  const marketplaceChrome = pathname.startsWith("/marketplace")
  return (
    <BreadcrumbOverrideProvider>
      <SidebarProvider
        className={
          marketplaceChrome ? undefined : "h-auto min-h-svh overflow-visible"
        }
      >
        <ConsoleSidebar
          identity={identity}
          pending={pending}
          publicOnly={publicOnly || !identity}
        />
        <ConsoleMain>{children}</ConsoleMain>
      </SidebarProvider>
    </BreadcrumbOverrideProvider>
  )
}
