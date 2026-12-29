import type { ReactNode } from 'react'
import { RichText } from '@payloadcms/richtext-lexical/react'

type ContentBlock = {
  blockType?: string
  body?: unknown
  question?: string
  answer?: string
  text?: string
  type?: string
  title?: string
  code?: string
  language?: string
  caption?: string
  items?: Record<string, unknown>[]
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function renderInlineMarkdown(value: string): ReactNode {
  if (!value.includes('[') && !value.includes('**')) return value
  const tokenRe = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+?)\*\*/g
  const nodes: ReactNode[] = []
  let last = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = tokenRe.exec(value)) !== null) {
    if (match.index > last) {
      nodes.push(value.slice(last, match.index).replace(/\*\*/g, ''))
    }
    if (match[1] !== undefined && match[2] !== undefined) {
      const label = match[1]
      const href = match[2]
      const isSafe = href.startsWith('/') || href.startsWith('https://') || href.startsWith('http://')
      if (isSafe) {
        const isExternal = href.startsWith('http://') || href.startsWith('https://')
        nodes.push(
          <a
            key={`md-a-${key++}`}
            href={href}
            {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {label}
          </a>,
        )
      } else {
        nodes.push(label)
      }
    } else if (match[3] !== undefined) {
      nodes.push(<strong key={`md-b-${key++}`}>{match[3]}</strong>)
    }
    last = tokenRe.lastIndex
  }

  if (last < value.length) {
    nodes.push(value.slice(last).replace(/\*\*/g, ''))
  }

  return nodes
}

function renderBlock(block: ContentBlock, index: number): ReactNode {
  switch (block.blockType) {
    case 'richText':
      return (
        <div className="prose" key={index}>
          {block.body && typeof block.body === 'object' ? (
            <RichText
              data={block.body as Parameters<typeof RichText>[0]['data']}
              disableContainer
            />
          ) : null}
        </div>
      )
    case 'directAnswer':
      return (
        <section className="card" key={index}>
          <h2>{block.question}</h2>
          <p>{renderInlineMarkdown(text(block.answer))}</p>
        </section>
      )
    case 'steps':
      return (
        <section key={index}>
          {block.title ? <h2>{block.title}</h2> : null}
          <ol>
            {block.items?.map((item, itemIndex) => (
              <li key={itemIndex}>
                <strong>{text(item.title)}</strong>
                <p>{renderInlineMarkdown(text(item.description))}</p>
              </li>
            ))}
          </ol>
        </section>
      )
    case 'callout':
      return (
        <aside className={`callout callout-${block.type ?? 'info'}`} key={index}>
          {renderInlineMarkdown(text(block.text))}
        </aside>
      )
    case 'code':
      return (
        <figure key={index}>
          <pre>
            <code data-language={block.language}>{block.code}</code>
          </pre>
          {block.caption ? <figcaption>{block.caption}</figcaption> : null}
        </figure>
      )
    case 'faq':
      return (
        <section className="article-faq" key={index}>
          <span className="section-kicker">Perguntas frequentes</span>
          <h2>FAQ</h2>
          {block.items?.map((item, itemIndex) => (
            <details key={itemIndex} open>
              <summary>{text(item.question)}</summary>
              <p>{renderInlineMarkdown(text(item.answer))}</p>
            </details>
          ))}
        </section>
      )
    case 'sources':
      return (
        <section className="article-sources" key={index}>
          <span className="section-kicker">Evidências consultadas</span>
          <h2>Fontes</h2>
          <ul>
            {block.items?.map((item, itemIndex) => (
              <li key={itemIndex}>
                <a href={text(item.url)} rel="noopener noreferrer">
                  {text(item.title)}
                </a>
                {item.publisher ? ` (${text(item.publisher)})` : ''}
              </li>
            ))}
          </ul>
        </section>
      )
    default:
      return null
  }
}

function splitLexicalBody(body: unknown): [unknown, unknown] | null {
  if (!body || typeof body !== 'object') return null
  const root = (body as { root?: { children?: Array<{ type?: string }> } }).root
  if (!root || !Array.isArray(root.children) || root.children.length < 2) return null

  const children = root.children
  const midpoint = Math.floor(children.length / 2)
  let splitIdx = -1
  let bestDist = Infinity

  for (let i = 1; i < children.length - 1; i++) {
    if (children[i]?.type === 'heading') {
      const dist = Math.abs(i - midpoint)
      if (dist < bestDist) {
        bestDist = dist
        splitIdx = i
      }
    }
  }

  if (splitIdx === -1) splitIdx = Math.max(1, midpoint)
  if (splitIdx < 1 || splitIdx >= children.length) return null

  return [
    { ...body, root: { ...root, children: children.slice(0, splitIdx) } },
    { ...body, root: { ...root, children: children.slice(splitIdx) } },
  ]
}

export function ArticleContent({
  content,
  inArticleAd,
}: {
  content: unknown
  inArticleAd?: ReactNode
}) {
  if (!Array.isArray(content)) return null
  const blocks = content as ContentBlock[]

  if (!inArticleAd) {
    return <div className="article-content">{blocks.map(renderBlock)}</div>
  }

  let injected = false
  const rendered: ReactNode[] = []

  blocks.forEach((block, index) => {
    if (!injected && block.blockType === 'richText') {
      const split = splitLexicalBody(block.body)
      if (split) {
        injected = true
        rendered.push(
          <div className="prose" key={`${index}-part1`}>
            <RichText
              data={split[0] as Parameters<typeof RichText>[0]['data']}
              disableContainer
            />
          </div>,
        )
        rendered.push(
          <div className="nxp-in-article-ad-wrap" key="in-article-ad">
            {inArticleAd}
          </div>,
        )
        rendered.push(
          <div className="prose" key={`${index}-part2`}>
            <RichText
              data={split[1] as Parameters<typeof RichText>[0]['data']}
              disableContainer
            />
          </div>,
        )
        return
      }
    }
    rendered.push(renderBlock(block, index))
  })

  if (!injected && rendered.length > 1) {
    rendered.splice(1, 0, <div className="nxp-in-article-ad-wrap" key="in-article-ad">{inArticleAd}</div>)
  }

  return <div className="article-content">{rendered}</div>
}
