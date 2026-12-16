import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { cn } from "cn"

export function MarkdownContent({
  content,
  className,
  allowImages = true,
}: {
  content: string
  className?: string
  allowImages?: boolean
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
        remarkPlugins={[remarkGfm]}
        components={{
          ...(!allowImages && {
            img: ({ alt }: { alt?: string }) => alt ?? null,
          }),
          table: ({ children }) => (
            <div className="typeset-scroll">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
