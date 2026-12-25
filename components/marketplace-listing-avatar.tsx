import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

function listingInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase()
}

export function MarketplaceListingAvatar({
  name,
  src,
  className,
}: {
  name: string
  src?: string | null
  className?: string
}) {
  return (
    <Avatar className={className ?? "size-10 shrink-0"}>
      <AvatarImage src={src ?? undefined} alt="" />
      <AvatarFallback className="font-mono text-xs">
        {listingInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
