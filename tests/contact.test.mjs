import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { NextRequest, NextResponse } from 'next/server.js'
import { getSiteUrl, isLocale, uiCopy } from '../src/lib/site.ts'

// Execute the real route with isolated environment/network dependencies: no email is sent.
function loadContact({ providerKey, response, throws = false }) {
  const requests = []
  const exports = {}
  const source = ts.transpileModule(fs.readFileSync(new URL('../src/app/api/contact/route.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  vm.runInNewContext(source, {
    exports,
    require: (name) => name === 'next/server' ? { NextRequest, NextResponse } : { getSiteUrl, isLocale, uiCopy },
    process: { env: { RESEND_API_KEY: providerKey } },
    URL, console: { error() {} },
    fetch: async (...args) => { requests.push(args); if (throws) throw new Error('network'); return response },
  })
  return { post: exports.POST, requests }
}

function request(locale = 'pt', overrides = {}) {
  return new NextRequest('https://pratiguide.com/api/contact', {
    method: 'POST',
    body: new URLSearchParams({ locale, name: 'Test', email: 'test@example.com', subject: 'duvida', message: 'Controlled test message', ...overrides }),
  })
}

test('Contact only acknowledges successful provider delivery, in all three languages', async () => {
  for (const locale of ['pt', 'en', 'es']) {
    const { post, requests } = loadContact({ providerKey: 'test-only', response: { ok: true } })
    const response = await post(request(locale))
    assert.equal(response.status, 303)
    const target = new URL(response.headers.get('location'))
    assert.equal(target.pathname, `/${locale}/${uiCopy[locale].pages.contact}`)
    assert.equal(target.searchParams.get('sent'), '1')
    assert.equal(requests.length, 1)
  }
})

test('Contact missing configuration, provider rejection and network failure never return success', async () => {
  for (const options of [{}, { providerKey: 'test-only', response: { ok: false, status: 503 } }, { providerKey: 'test-only', throws: true }]) {
    const { post } = loadContact(options)
    const response = await post(request())
    const target = new URL(response.headers.get('location'))
    assert.equal(target.searchParams.get('error'), 'delivery')
    assert.equal(target.searchParams.has('sent'), false)
  }
})

test('Contact validation rejects invalid input without contacting the provider', async () => {
  const { post, requests } = loadContact({ providerKey: 'test-only' })
  const response = await post(request('pt', { email: 'invalid' }))
  assert.equal(new URL(response.headers.get('location')).searchParams.get('error'), '1')
  assert.equal(requests.length, 0)
})
