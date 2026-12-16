"use client"

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react"

const BreadcrumbOverrideContext = createContext<{
  override: ReactNode | null
  setOverride: (node: ReactNode | null) => void
} | null>(null)

export function BreadcrumbOverrideProvider({
  children,
}: {
  children: ReactNode
}) {
  const [override, setOverride] = useState<ReactNode | null>(null)
  return (
    <BreadcrumbOverrideContext.Provider value={{ override, setOverride }}>
      {children}
    </BreadcrumbOverrideContext.Provider>
  )
}

export function useBreadcrumbOverride() {
  return useContext(BreadcrumbOverrideContext)
}

export function BreadcrumbOverride({ children }: { children: ReactNode }) {
  const ctx = useBreadcrumbOverride()
  useLayoutEffect(() => {
    if (!ctx) return
    ctx.setOverride(children)
    return () => ctx.setOverride(null)
  }, [children, ctx])
  return null
}
