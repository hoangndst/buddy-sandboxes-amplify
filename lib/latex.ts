const CODE_SEGMENT_RE = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/g
const DISPLAY_MATH_RE = /\\\[([\s\S]*?)\\\]/g
const INLINE_MATH_RE = /\\\(([\s\S]*?)\\\)/g

export function normalizeLatexDelimiters(markdown: string): string {
  if (!markdown.includes("\\[") && !markdown.includes("\\(")) return markdown

  return markdown
    .split(CODE_SEGMENT_RE)
    .map((segment, index) => {
      if (index % 2 === 1) return segment
      return segment
        .replace(DISPLAY_MATH_RE, (_, expression: string) => {
          const trimmed = expression.trim()
          return trimmed ? `\n$$\n${trimmed}\n$$\n` : ""
        })
        .replace(INLINE_MATH_RE, (_, expression: string) => {
          const trimmed = expression.trim()
          return trimmed ? `$${trimmed}$` : ""
        })
    })
    .join("")
}
