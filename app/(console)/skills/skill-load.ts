import { z } from "zod"

import { buddyParsed, load } from "@/lib/buddy"
import type { Skill } from "./skill-types"

export const skillSchema = z.object({
  id: z.string(),
  name: z.string(),
  namespace: z.string().optional(),
  description: z.string().optional(),
  content: z.string().optional(),
  enabled: z.boolean(),
  sourceType: z.string().optional(),
  connectorSlug: z.string().optional(),
  defaultForNamespace: z.boolean().optional(),
  sourceRepo: z.string().optional(),
  pinnedCommitSha: z.string().optional(),
  subpath: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string(),
})

export const skillListSchema = z.object({
  skills: z.array(skillSchema).nullish(),
})

export async function loadSkill(name: string) {
  const encoded = encodeURIComponent(name)
  const direct = await load(() => buddyParsed(`skills/${encoded}`, skillSchema))
  if ("data" in direct && direct.data.id) return direct
  const listed = await load(() => buddyParsed("skills", skillListSchema))
  if ("error" in listed) return listed
  const match = (listed.data.skills ?? []).find((skill) => skill.name === name)
  if (!match) return { error: "Skill not found", status: 404 as const }
  return { data: match as Skill }
}
