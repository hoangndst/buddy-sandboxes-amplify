"use client"

import { useState } from "react"

import { MarkdownContent } from "@/components/markdown-content"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export function MarkdownField({
  id,
  label,
  value,
  onChange,
  rows,
  required,
  name,
  defaultValue,
  maxLength,
}: {
  id: string
  label: string
  value?: string
  onChange?: (value: string) => void
  defaultValue?: string
  rows: number
  required?: boolean
  name?: string
  maxLength?: number
}) {
  const [mode, setMode] = useState("edit")
  const [internalValue, setInternalValue] = useState(
    value ?? defaultValue ?? ""
  )
  const currentValue = value ?? internalValue

  return (
    <Field className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <ToggleGroup
          aria-label={label + " view"}
          variant="outline"
          spacing={0}
          value={[mode]}
          onValueChange={([next]) => {
            if (next) setMode(next)
          }}
        >
          <ToggleGroupItem value="edit">Edit</ToggleGroupItem>
          <ToggleGroupItem value="preview">Preview</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div hidden={mode !== "edit"}>
        <Textarea
          id={id}
          name={name}
          value={currentValue}
          onChange={(event) => {
            const nextValue = event.target.value
            if (onChange) onChange(nextValue)
            else setInternalValue(nextValue)
          }}
          rows={rows}
          maxLength={maxLength}
          required={required}
          className="field-sizing-fixed resize-y font-sans text-base leading-6 md:text-sm"
        />
      </div>
      {mode === "preview" ? (
        <Card size="sm" className="min-w-0 sm:max-h-96 sm:overflow-y-auto">
          <CardContent>
            <MarkdownContent
              allowImages={!id.startsWith("listing-")}
              content={currentValue}
            />
          </CardContent>
        </Card>
      ) : null}
    </Field>
  )
}
