"use client"
import { useState, useMemo } from "react"
import { diffWordsWithSpace } from "diff"
import { Button } from "@/components/ui/button"
import { CardAction } from "@/components/ui/card"
import { diffRows } from "@/lib/marketplace/comparison"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

export function MarketplaceDiff({
  label,
  before,
  after,
}: {
  label: string
  before: string
  after: string
}) {
  const [expanded, setExpanded] = useState(false)
  const rows = useMemo(
    () => diffRows(before, after, expanded),
    [before, after, expanded]
  )
  const added = rows.filter((row) => row.marker === "+").length
  const removed = rows.filter((row) => row.marker === "−").length
  return (
    <Card className="min-w-0 pb-0">
      <CardHeader>
        <CardTitle>
          <h2>{label}</h2>
        </CardTitle>
        <CardAction className="flex flex-wrap gap-3 font-mono text-xs tabular-nums">
          <span
            className="text-green-600 dark:text-green-400"
            aria-label={added + " added"}
          >
            +{added}
          </span>
          <span
            className="text-red-600 dark:text-red-400"
            aria-label={removed + " removed"}
          >
            −{removed}
          </span>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        <div
          role="region"
          aria-label={label + " changes"}
          tabIndex={0}
          className="max-h-[55svh] overflow-auto overscroll-contain border-t font-mono text-[0.7rem] leading-5 sm:max-h-[32rem] sm:text-xs"
        >
          {rows.map(({ text, old, current, marker }, i) =>
            marker === "…" ? (
              <Button
                key={i}
                variant="secondary"
                className="w-full"
                onClick={() => setExpanded(true)}
              >
                Show {text}
              </Button>
            ) : (
              <div
                key={i}
                className="grid grid-cols-[3ch_3ch_2ch_minmax(0,1fr)] gap-1 px-2 data-[kind=added]:bg-primary/15 data-[kind=removed]:bg-destructive/10 data-[kind=skip]:bg-muted sm:grid-cols-[4ch_4ch_2ch_minmax(0,1fr)]"
                data-kind={
                  marker === "+"
                    ? "added"
                    : marker === "−"
                      ? "removed"
                      : marker === "…"
                        ? "skip"
                        : "context"
                }
              >
                <span
                  aria-hidden
                  className="text-right text-muted-foreground select-none"
                >
                  {old}
                </span>
                <span
                  aria-hidden
                  className="text-right text-muted-foreground select-none"
                >
                  {current}
                </span>
                <span
                  aria-hidden
                  className="text-center font-semibold select-none"
                >
                  {marker}
                </span>
                <code className="wrap-anywhere whitespace-pre-wrap">
                  <span className="sr-only">
                    {marker === "+"
                      ? "Added line " + current
                      : marker === "−"
                        ? "Removed line " + old
                        : ""}{" "}
                  </span>
                  <Line
                    text={text}
                    marker={marker}
                    adjacent={rows[marker === "+" ? i - 1 : i + 1]}
                  />
                </code>
              </div>
            )
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function Line({
  text,
  marker,
  adjacent,
}: {
  text: string
  marker: string
  adjacent?: { marker: string; text: string }
}) {
  const added = marker === "+"
  if ((!added && marker !== "−") || adjacent?.marker !== (added ? "−" : "+"))
    return text
  const parts = diffWordsWithSpace(
    added ? adjacent.text : text,
    added ? text : adjacent.text,
    { maxEditLength: 128 }
  )
  if (!parts) return text
  return parts.map((part, index) => {
    if (added ? part.removed : part.added) return null
    if (!part.removed && !part.added) return part.value
    return (
      <mark
        key={index}
        className={
          added
            ? "bg-primary/30 text-foreground"
            : "bg-destructive/25 text-foreground"
        }
      >
        {part.value}
      </mark>
    )
  })
}
