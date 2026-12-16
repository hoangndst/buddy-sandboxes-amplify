"use client"

import { useEffect, useRef } from "react"

import { toast } from "@/components/ui/toast"

export function ToastOnMount({
  title,
  description,
  type = "error",
}: {
  title: string
  description?: string
  type?: "error" | "success" | "info" | "warning"
}) {
  const shown = useRef(false)
  useEffect(() => {
    if (shown.current) return
    shown.current = true
    toast.add({ title, description, type })
  }, [description, title, type])
  return null
}
