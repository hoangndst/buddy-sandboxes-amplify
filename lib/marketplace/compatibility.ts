import "server-only"

import { buddyParsed, load } from "@/lib/buddy"
import { builtinHarnessChoices } from "@/lib/form-choices"
import { harnessNames } from "@/lib/harness-names"
import { harnessListSchema } from "@/lib/schemas"

export async function marketplaceHarnesses(sourceId?: string) {
  const result = await load(() =>
    buddyParsed("admin/harnesses", harnessListSchema)
  )
  if ("data" in result) {
    return (result.data.items ?? [])
      .filter((item) => item.enabled !== false)
      .map((item) => ({
        id: item.id,
        name: item.name || harnessNames[item.id] || item.id,
        provider: item.provider,
      }))
  }
  const choices = builtinHarnessChoices.map((item) => ({
    id: item.value,
    name: item.label,
  }))
  if (sourceId && !choices.some((choice) => choice.id === sourceId))
    choices.push({ id: sourceId, name: sourceId })
  return choices
}
