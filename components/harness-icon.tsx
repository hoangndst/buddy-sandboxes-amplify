"use client"

import Image from "next/image"
import { CubeIcon } from "@phosphor-icons/react"

const logos: Record<string, string> = {
  codex: "/assets/codex.svg",
  claude: "/assets/claude.svg",
  "claude-code": "/assets/claude.svg",
  opencode: "/assets/opencode.svg",
  hermes: "/assets/hermes.svg",
}

export function HarnessIcon({ id }: { id: string }) {
  const src = logos[id.toLowerCase()]
  if (!src) {
    return <CubeIcon aria-hidden className="size-[18px]" />
  }
  return (
    <Image
      src={src}
      alt=""
      width={18}
      height={18}
      unoptimized
      className={
        id === "claude-code"
          ? "size-[18px] shrink-0 object-contain"
          : "size-[18px] shrink-0 object-contain dark:invert"
      }
    />
  )
}
