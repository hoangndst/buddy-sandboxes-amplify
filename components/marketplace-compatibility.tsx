import { HarnessIcon } from "@/components/harness-icon"
import { harnessNames } from "@/lib/harness-names"

export function MarketplaceCompatibility({ ids }: { ids: string[] }) {
  return (
    <ul
      className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs"
      aria-label="Compatibility"
    >
      {ids.map((id) => (
        <li
          key={id}
          className="flex min-w-0 items-center gap-1.5 wrap-anywhere"
        >
          <HarnessIcon id={id} />
          {Object.hasOwn(harnessNames, id) ? harnessNames[id] : id}
        </li>
      ))}
    </ul>
  )
}
