import type { ReactNode } from 'react'

function inlineBold(text: string) {
  const parts = text.split(/\*\*(.+?)\*\*/g)
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      <span key={index}>{part}</span>
    ),
  )
}

type Block =
  | { kind: 'p'; text: string }
  | { kind: 'h3'; text: string }
  | { kind: 'ol'; items: string[] }
  | { kind: 'ul'; items: string[] }
  | { kind: 'tip'; text: string }

function parseHelpMarkdown(source: string): Block[] {
  const lines = source.split('\n')
  const blocks: Block[] = []
  let listKind: 'ol' | 'ul' | null = null
  let listItems: string[] = []

  const flushList = () => {
    if (!listKind || listItems.length === 0) return
    blocks.push({ kind: listKind, items: listItems })
    listKind = null
    listItems = []
  }

  for (const line of lines) {
    const h3 = line.match(/^## (.+)/)
    if (h3) {
      flushList()
      blocks.push({ kind: 'h3', text: h3[1] })
      continue
    }
    const h4 = line.match(/^### (.+)/)
    if (h4) {
      flushList()
      blocks.push({ kind: 'h3', text: h4[1] })
      continue
    }
    const ol = line.match(/^\d+\.\s+(.+)/)
    if (ol) {
      if (listKind !== 'ol') {
        flushList()
        listKind = 'ol'
      }
      listItems.push(ol[1])
      continue
    }
    const ul = line.match(/^-\s+(.+)/)
    if (ul) {
      if (listKind !== 'ul') {
        flushList()
        listKind = 'ul'
      }
      listItems.push(ul[1])
      continue
    }
    const tip = line.match(/^>\s+(.+)/)
    if (tip) {
      flushList()
      blocks.push({ kind: 'tip', text: tip[1] })
      continue
    }
    if (line.trim()) {
      flushList()
      blocks.push({ kind: 'p', text: line.trim() })
    }
  }
  flushList()
  return blocks
}

export function HelpArticleBody({ markdown }: { markdown: string }) {
  const blocks = parseHelpMarkdown(markdown)
  return (
    <MotionArticle className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      {blocks.map((block, index) => {
        if (block.kind === 'h3') {
          return (
            <h3 key={index} className="pt-2 text-base font-semibold text-foreground">
              {block.text}
            </h3>
          )
        }
        if (block.kind === 'tip') {
          return (
            <p
              key={index}
              className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-foreground"
            >
              {inlineBold(block.text)}
            </p>
          )
        }
        if (block.kind === 'ol') {
          return (
            <ol key={index} className="list-decimal space-y-2 pl-5">
              {block.items.map((item) => (
                <li key={item.slice(0, 24)}>{inlineBold(item)}</li>
              ))}
            </ol>
          )
        }
        if (block.kind === 'ul') {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-5">
              {block.items.map((item) => (
                <li key={item.slice(0, 24)}>{inlineBold(item)}</li>
              ))}
            </ul>
          )
        }
        return <p key={index}>{inlineBold(block.text)}</p>
      })}
    </MotionArticle>
  )
}

function MotionArticle({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <article className={className}>{children}</article>
}