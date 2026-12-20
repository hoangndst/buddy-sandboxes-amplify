import "server-only"

import { buddyParsed, load } from "@/lib/buddy"
import { choiceLabel, type Choice } from "@/lib/form-choices"
import { agentListSchema, agentSchema, sandboxListSchema } from "@/lib/schemas"
import type { z } from "zod"

export type WorkspaceAgent = z.infer<typeof agentSchema>

export async function workspaceChoices(): Promise<
  | { error: string }
  | { agents: Choice[]; agentProfiles: WorkspaceAgent[]; sandboxes: Choice[] }
> {
  const [agents, sandboxes] = await Promise.all([
    load(() => buddyParsed("agents", agentListSchema)),
    load(() => buddyParsed("sandboxes", sandboxListSchema)),
  ])
  if ("error" in agents) return { error: agents.error }
  const agentProfiles = (agents.data.agents ?? []).filter(
    (agent) => agent.enabled
  )
  return {
    agentProfiles,
    agents: agentProfiles.map((agent) => ({
      value: agent.id,
      label: choiceLabel(agent.name, agent.modelName),
    })),
    sandboxes:
      "error" in sandboxes
        ? []
        : (sandboxes.data.items ?? []).map((sandbox) => ({
            value: sandbox.name,
            label: choiceLabel(sandbox.name, sandbox.phase),
          })),
  }
}
