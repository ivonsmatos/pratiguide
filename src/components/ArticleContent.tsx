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
          <p>{block.answer}</p>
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
                <p>{text(item.description)}</p>
              </li>
            ))}
          </ol>
        </section>
      )
    case 'callout':
      return (
        <aside className={`callout callout-${block.type ?? 'info'}`} key={index}>
          {block.text}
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
              <p>{text(item.answer)}</p>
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

export function ArticleContent({ content }: { content: unknown }) {
  if (!Array.isArray(content)) return null
  return (
    <div className="article-content">
      {(content as ContentBlock[]).map(renderBlock)}
    </div>
  )
}
