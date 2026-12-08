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

async function main() {
  const apply = process.argv.includes('--apply')
  const keepArg = process.argv.find((a) => a.startsWith('--keep='))
  const keepCount = keepArg ? Math.max(1, Number.parseInt(keepArg.split('=')[1], 10) || 2) : 2

  const client = new pg.Client({ connectionString: getDbUri() })
  await client.connect()

  const beforeSize = await client.query(
    'SELECT pg_size_pretty(pg_database_size(current_database())) AS pretty, pg_database_size(current_database()) AS bytes',
  )
  const totalVersions = await client.query('SELECT COUNT(*)::int AS n FROM _articles_v')

  // Never delete the latest version (latest = true) and always keep the N most recent versions per article
  const candidates = await client.query(
    `
    WITH ranked AS (
      SELECT
        id,
        parent_id,
        latest,
        ROW_NUMBER() OVER (PARTITION BY parent_id ORDER BY updated_at DESC, id DESC) AS rn
      FROM _articles_v
    )
    SELECT id FROM ranked WHERE rn > $1 AND COALESCE(latest, false) = false
    `,
    [keepCount],
  )

  console.log(
    JSON.stringify(
      {
        mode: apply ? 'APPLY' : 'DRY_RUN',
        keepPerArticle: keepCount,
        dbSizeBefore: beforeSize.rows[0].pretty,
        totalArticleVersions: totalVersions.rows[0].n,
        versionsToDelete: candidates.rows.length,
        versionsRemaining: totalVersions.rows[0].n - candidates.rows.length,
      },
      null,
      2,
    ),
  )

  if (apply && candidates.rows.length > 0) {
    const ids = candidates.rows.map((r) => r.id)
    await client.query('DELETE FROM _articles_v WHERE id = ANY($1::int[])', [ids])
    await client.query('VACUUM (ANALYZE) _articles_v')
    const afterSize = await client.query(
      'SELECT pg_size_pretty(pg_database_size(current_database())) AS pretty, pg_database_size(current_database()) AS bytes',
    )
    console.log('PRUNED_OK:', {
      deleted: ids.length,
      dbSizeAfter: afterSize.rows[0].pretty,
    })
  } else if (!apply) {
    console.log('Dry-run only. Re-run with --apply to delete old revisions.')
  }

  await client.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
