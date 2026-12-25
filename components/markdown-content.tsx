import type { ReactNode } from "react"
import ReactMarkdown from "react-markdown"
import rehypeRaw from "rehype-raw"
import rehypeSanitize, { defaultSchema } from "rehype-sanitize"
import remarkGfm from "remark-gfm"
import { createMathPlugin } from "@streamdown/math"
import { cn } from "cn"
import { normalizeLatexDelimiters } from "@/lib/latex"
import "katex/dist/katex.min.css"

const mathPlugin = createMathPlugin({ singleDollarTextMath: true })

const safeHtmlSchema = {
  ...defaultSchema,
  tagNames: Array.from(
    new Set([...(defaultSchema.tagNames ?? []), "details", "summary"])
  ),
  attributes: {
    ...defaultSchema.attributes,
    "*": [...(defaultSchema.attributes?.["*"] ?? []), "align"],
    img: [...(defaultSchema.attributes?.img ?? []), "width", "height", "align"],
  },
}

export function MarkdownContent({
  content,
  className,
  allowImages = true,
  allowSafeHtml = false,
  onOpenRelativeLink,
  renderRelativeImage,
}: {
  content: string
  className?: string
  allowImages?: boolean
  allowSafeHtml?: boolean
  onOpenRelativeLink?: (href: string) => void
  renderRelativeImage?: (
    src: string,
    alt?: string,
    props?: { width?: number | string; height?: number | string }
  ) => ReactNode
}) {
  if (!content.trim()) {
    return <p className="text-sm text-muted-foreground">Nothing to preview.</p>
  }

  return (
    <div
      className={cn(
        "typeset typeset-markdown mx-auto w-full max-w-prose min-w-0 wrap-anywhere",
        className
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, mathPlugin.remarkPlugin]}
        rehypePlugins={
          allowSafeHtml
            ? [
                rehypeRaw,
                [rehypeSanitize, safeHtmlSchema],
                mathPlugin.rehypePlugin,
              ]
            : [mathPlugin.rehypePlugin]
        }
        components={{
          ...(!allowImages &&
            !renderRelativeImage && {
              img: ({ alt }: { alt?: string }) => alt ?? null,
            }),
          table: ({ children }) => (
            <div className="typeset-scroll">
              <table>{children}</table>
            </div>
          ),
          ...(onOpenRelativeLink
            ? {
                a: ({ href, children, ...props }) => {
                  const raw = typeof href === "string" ? href.trim() : ""
                  const isExternalOrAnchor =
                    !raw ||
                    raw.startsWith("#") ||
                    raw.startsWith("//") ||
                    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)
                  if (isExternalOrAnchor) {
                    return (
                      <a href={href} {...props}>
                        {children}
                      </a>
                    )
                  }
                  return (
                    <button
                      type="button"
                      onClick={() => onOpenRelativeLink(raw)}
                      className="cursor-pointer text-left underline underline-offset-4 hover:text-foreground"
                    >
                      {children}
                    </button>
                  )
                },
              }
            : {}),
          ...(renderRelativeImage
            ? {
                img: ({ src, alt, width, height, ...props }) => {
                  const raw = typeof src === "string" ? src.trim() : ""
                  const isExternal =
                    !raw ||
                    raw.startsWith("//") ||
                    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)
                  if (isExternal) {
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt={alt ?? ""}
                        width={width}
                        height={height}
                        {...props}
                      />
                    )
                  }
                  return <>{renderRelativeImage(raw, alt, { width, height })}</>
                },
              }
            : {}),
        }}
      >
        {normalizeLatexDelimiters(content)}
      </ReactMarkdown>
    </div>
  )
}
