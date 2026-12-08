import fs from 'node:fs'
import pg from 'pg'

function getDbUri() {
  if (process.env.DATABASE_URI) return process.env.DATABASE_URI
  if (fs.existsSync('.env')) {
    const line = fs
      .readFileSync('.env', 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('DATABASE_URI='))
    if (line) {
      return line
        .slice('DATABASE_URI='.length)
        .trim()
        .replace(/^["']|["']$/g, '')
        .replace('@db:', '@127.0.0.1:')
    }
  }
  throw new Error('DATABASE_URI not set')
}

function stripBoldMarkers(str) {
  if (typeof str !== 'string' || !str.includes('**')) return str
  return str.replace(/\*\*/g, '')
}

function cleanLexicalChildren(children, stats) {
  if (!Array.isArray(children)) return children
  const out = []
  for (const node of children) {
    if (!node || typeof node !== 'object') {
      out.push(node)
      continue
    }

    // Preserve inline code nodes (format bit 16) and code blocks untouched
    if (node.type === 'code' || node.type === 'code-highlight') {
      out.push(node)
      continue
    }

    if (node.type === 'text' && typeof node.text === 'string' && node.text.includes('**')) {
      const fmt = typeof node.format === 'number' ? node.format : 0
      if ((fmt & 16) !== 0) {
        // Inline code: do not touch (e.g. **kwargs, **/*.ts)
        out.push(node)
        continue
      }

      // First convert matched **bold** pairs into real Lexical bold nodes
      const text = node.text
      const pairRegex = /\*\*([^*]+?)\*\*/g
      let lastIdx = 0
      let match
      const segments = []
      while ((match = pairRegex.exec(text)) !== null) {
        if (match.index > lastIdx) {
          segments.push({ text: text.slice(lastIdx, match.index), bold: false })
        }
        segments.push({ text: match[1], bold: true })
        lastIdx = pairRegex.lastIndex
      }
      if (lastIdx < text.length) {
        segments.push({ text: text.slice(lastIdx), bold: false })
      }

      for (const seg of segments) {
        const cleaned = seg.text.replace(/\*\*/g, '')
        if (!cleaned) continue
        out.push({
          ...node,
          text: cleaned,
          format: seg.bold ? fmt | 1 : fmt,
        })
      }
      stats.textNodesCleaned++
      continue
    }

    if (Array.isArray(node.children)) {
      out.push({
        ...node,
        children: cleanLexicalChildren(node.children, stats),
      })
      continue
    }

    out.push(node)
  }
  return out
}

function cleanLexicalDoc(doc, stats) {
  if (!doc || typeof doc !== 'object') return doc
  if (doc.root && Array.isArray(doc.root.children)) {
    return {
      ...doc,
      root: {
        ...doc.root,
        children: cleanLexicalChildren(doc.root.children, stats),
      },
    }
  }
  return doc
}

async function main() {
  const apply = process.argv.includes('--apply')
  const client = new pg.Client({ connectionString: getDbUri() })
  await client.connect()

  // 1. Clean articles_locales.answer_direct_answer & answer_speakable_summary
  const locRows = await client.query(`
    SELECT id, _parent_id, _locale, answer_direct_answer, answer_speakable_summary
    FROM articles_locales
    WHERE answer_direct_answer LIKE '%**%' OR answer_speakable_summary LIKE '%**%'
  `)

  let localesUpdated = 0
  if (apply) {
    for (const r of locRows.rows) {
      await client.query(
        `UPDATE articles_locales
         SET answer_direct_answer = $1, answer_speakable_summary = $2
         WHERE id = $3`,
        [stripBoldMarkers(r.answer_direct_answer), stripBoldMarkers(r.answer_speakable_summary), r.id],
      )
      localesUpdated++
    }
  }

  // 2. Clean articles_blocks_rich_text.body
  const rtRows = await client.query(`
    SELECT id, _parent_id, _locale, body
    FROM articles_blocks_rich_text
    WHERE body::text LIKE '%**%'
  `)

  const stats = { textNodesCleaned: 0, richTextBlocksUpdated: 0 }
  for (const r of rtRows.rows) {
    const beforeStr = JSON.stringify(r.body)
    const cleaned = cleanLexicalDoc(r.body, stats)
    const afterStr = JSON.stringify(cleaned)
    if (beforeStr !== afterStr) {
      if (apply) {
        await client.query(`UPDATE articles_blocks_rich_text SET body = $1::jsonb WHERE id = $2`, [
          afterStr,
          r.id,
        ])
      }
      stats.richTextBlocksUpdated++
    }
  }

  // 3. Verify remaining counts
  const remLoc = await client.query(`
    SELECT COUNT(*)::int AS n
    FROM articles_locales
    WHERE answer_direct_answer LIKE '%**%' OR answer_speakable_summary LIKE '%**%'
  `)
  const remRt = await client.query(`
    SELECT COUNT(*)::int AS n
    FROM articles_blocks_rich_text
    WHERE body::text LIKE '%**%'
  `)

  console.log(
    JSON.stringify(
      {
        mode: apply ? 'APPLY' : 'DRY_RUN',
        localesMatched: locRows.rows.length,
        localesUpdated,
        richTextBlocksMatched: rtRows.rows.length,
        richTextBlocksUpdated: stats.richTextBlocksUpdated,
        textNodesCleaned: stats.textNodesCleaned,
        remainingLocalesWithAsterisks: remLoc.rows[0].n,
        remainingRichTextWithAsterisks: remRt.rows[0].n,
      },
      null,
      2,
    ),
  )

  await client.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
