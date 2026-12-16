"use client"

import Image from "next/image"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  credentialLabel,
  type CredentialBinding,
  type ProviderCredential,
} from "@/lib/credential-label"

function serviceIcon(service: string | undefined) {
  if (service === "openai") return { src: "/assets/openai.svg", invert: true }
  if (service === "anthropic")
    return { src: "/assets/claude.svg", invert: false }
  return { src: "/assets/globe.svg", invert: false }
}

type Props = {
  id: string
  value: string
  onChange: (id: string) => void
  credentials: ProviderCredential[]
  defaultLabel?: string
  binding?: CredentialBinding
  defaultBinding?: CredentialBinding
  className?: string
}

export function CredentialSelect({
  id,
  value,
  onChange,
  credentials,
  defaultLabel,
  binding,
  defaultBinding,
  className,
}: Props) {
  const options = credentials.map((item) => ({
    value: item.id,
    label: item.name,
    service: item.service,
    model: item.defaultModel,
  }))
  const selected = options.find((item) => item.value === value)
  const label = value
    ? selected?.label ||
      (binding && credentialLabel(binding)) ||
      "Unavailable credential"
    : defaultLabel
  const displayService = value
    ? selected?.service
    : defaultBinding?.credentialService
  const icon = serviceIcon(displayService)

  return (
    <Select
      value={value || (defaultLabel ? "" : null)}
      onValueChange={(next) => onChange(next ?? "")}
    >
      <SelectTrigger
        id={id}
        className={className ?? "w-full"}
        aria-required={!defaultLabel}
        disabled={!defaultLabel && !options.length}
      >
        <SelectValue
          className="min-w-0"
          placeholder={
            options.length ? "Select a credential" : "No credentials available"
          }
        >
          {displayService ? (
            <Image
              src={icon.src}
              alt=""
              width={16}
              height={16}
              unoptimized
              className={icon.invert ? "dark:invert" : ""}
            />
          ) : null}
          {label ? (
            <span className="truncate" title={label}>
              {label}
            </span>
          ) : null}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {defaultLabel ? (
            <SelectItem value="">{defaultLabel}</SelectItem>
          ) : null}
          {options.map((item) => {
            const optionIcon = serviceIcon(item.service)
            return (
              <SelectItem key={item.value} value={item.value}>
                <span className="inline-flex min-w-0 items-center gap-2">
                  <Image
                    src={optionIcon.src}
                    alt=""
                    width={16}
                    height={16}
                    unoptimized
                    className={optionIcon.invert ? "dark:invert" : ""}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.model ? (
                  <span className="text-muted-foreground"> ({item.model})</span>
                ) : null}
              </SelectItem>
            )
          })}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
