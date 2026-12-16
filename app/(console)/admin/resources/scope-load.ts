import "server-only"

import type { z } from "zod"

import { buddyParsed, load } from "@/lib/buddy"
import {
  agentListSchema,
  agentSchema,
  taskListSchema,
  taskSchema,
} from "@/lib/schemas"

type Agent = z.infer<typeof agentSchema>
type Task = z.infer<typeof taskSchema>

function namespaceHeader(namespace: string) {
  return { headers: { "X-Buddy-Namespace": namespace } }
}

export async function loadScopedAgents(
  namespace: string,
  namespaces: string[]
): Promise<{ data: Agent[] } | { error: string; status: number }> {
  if (namespace && namespace !== "*") {
    const result = await load(() =>
      buddyParsed("agents", agentListSchema, namespaceHeader(namespace))
    )
    if ("error" in result) return result
    return { data: result.data.agents ?? [] }
  }
  if (namespaces.length === 0) return { data: [] }
  const results = await Promise.all(
    namespaces.map((name) =>
      load(() =>
        buddyParsed("agents", agentListSchema, namespaceHeader(name))
      )
    )
  )
  if (results.every((item) => "error" in item)) {
    return results[0] ?? { error: "Request failed", status: 502 }
  }
  const merged = new Map<string, Agent>()
  for (const result of results) {
    if ("error" in result) continue
    for (const agent of result.data.agents ?? []) {
      merged.set(agent.id, agent)
    }
  }
  return { data: [...merged.values()] }
}

export async function loadScopedTasks(
  namespace: string,
  namespaces: string[]
): Promise<{ data: Task[] } | { error: string; status: number }> {
  if (namespace && namespace !== "*") {
    const result = await load(() =>
      buddyParsed("tasks", taskListSchema, namespaceHeader(namespace))
    )
    if ("error" in result) return result
    return { data: result.data.tasks ?? [] }
  }
  if (namespaces.length === 0) return { data: [] }
  const results = await Promise.all(
    namespaces.map((name) =>
      load(() => buddyParsed("tasks", taskListSchema, namespaceHeader(name)))
    )
  )
  if (results.every((item) => "error" in item)) {
    return results[0] ?? { error: "Request failed", status: 502 }
  }
  const merged = new Map<string, Task>()
  for (const result of results) {
    if ("error" in result) continue
    for (const task of result.data.tasks ?? []) {
      merged.set(task.id, task)
    }
  }
  return { data: [...merged.values()] }
}
