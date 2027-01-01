import assert from 'node:assert/strict'
import test from 'node:test'
import { notifyIndexNowHook } from '../src/hooks/notifyIndexNowHook.ts'

test('IndexNow envia as edições publicadas e aguarda a resposta', async (t) => {
  const previousEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  t.after(() => {
    if (previousEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previousEnv
  })
  const requests = []
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    requests.push(JSON.parse(options.body))
    return new Response(null, { status: 200 })
  })
  const localized = {
    id: 1, _status: 'published',
    slug: { pt: 'guia', en: 'guide', es: 'guia-es' },
    title: { pt: 'Guia', en: 'Guide', es: 'Guía' },
    translationStatus: { en: 'published', es: 'published' },
  }
  const req = {
    locale: 'pt', context: {},
    payload: { findByID: async (options) => {
      assert.equal(options.locale, 'all')
      assert.equal(options.fallbackLocale, false)
      assert.equal(options.req, req)
      return localized
    } },
  }
  const doc = { id: 1, _status: 'published' }
  await notifyIndexNowHook({ doc, req })
  assert.deepEqual(requests.pop().urlList, [
    'https://pratiguide.com/pt/guia',
    'https://pratiguide.com/en/guide',
    'https://pratiguide.com/es/guia-es',
  ])

  localized.translationStatus.en = 'draft'
  localized.slug.es = undefined
  await notifyIndexNowHook({ doc, req })
  assert.deepEqual(requests.pop().urlList, ['https://pratiguide.com/pt/guia'])

  localized.localOnly = true
  localized.originLocale = 'en'
  await notifyIndexNowHook({ doc, req })
  assert.deepEqual(requests.pop().urlList, ['https://pratiguide.com/en/guide'])

  await notifyIndexNowHook({ doc: { ...doc, seo: { noIndex: true } }, req })
  await notifyIndexNowHook({ doc: { ...doc, _status: 'draft' }, req })
  await notifyIndexNowHook({ doc, req: { ...req, context: { skipIndexNow: true } } })
  assert.equal(requests.length, 0)

  let finishRequest
  t.mock.method(globalThis, 'fetch', () => new Promise((resolve) => { finishRequest = resolve }))
  let finished = false
  const pending = notifyIndexNowHook({ doc, req }).then(() => { finished = true })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(finished, false)
  finishRequest(new Response(null, { status: 200 }))
  await pending

  const warnings = t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async () => new Response('Rate limited', { status: 429 }))
  await notifyIndexNowHook({ doc, req })
  assert.equal(warnings.mock.calls.length, 1)
  assert.equal(warnings.mock.calls[0].arguments[1].status, 429)
})
