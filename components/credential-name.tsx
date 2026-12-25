import Image from "next/image"

type CredentialBinding = {
  credentialName?: string | null
  credentialService?: string | null
}

export function CredentialName({
  binding,
  id,
  fallback = "",
}: {
  binding: CredentialBinding
  id?: string | null
  fallback?: string
}) {
  const service = binding.credentialService?.trim().toLowerCase()
  const name =
    binding.credentialName?.trim() || (id ? "Unnamed credential" : fallback)
  if (!name) return null
  const logo =
    service === "openai"
      ? "/assets/openai.svg"
      : service === "anthropic"
        ? "/assets/claude.svg"
        : null
  return (
    <span className="inline-flex min-w-0 items-center gap-2" title={name}>
      {logo ? (
        <Image
          src={logo}
          alt=""
          width={16}
          height={16}
          unoptimized
          className={service === "openai" ? "dark:invert" : ""}
        />
      ) : null}
      <span className="min-w-0 break-words">{name}</span>
    </span>
  )
}
