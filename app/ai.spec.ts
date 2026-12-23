import assert from 'node:assert/strict'
import { test } from 'node:test'
import Anthropic from '@anthropic-ai/sdk'
import { answerer, costOf } from './ai.ts'

const other = { AI_BASE_URL: 'https://other.test/api', AI_API_KEY: 'other-key', AI_MODEL: 'maker/model' }

async function sent(env: Record<string, string>) {
  process.env.ANTHROPIC_API_KEY = 'claude-key'
  const ai = answerer('claude-x', env)
  let seen: { url: string, headers: Headers } | undefined
  const fetch = async (url: unknown, init?: RequestInit) => {
    seen = { url: String(url), headers: new Headers(init?.headers) }
    return new Response('{"content":[]}', { headers: { 'content-type': 'application/json' } })
  }
  await new Anthropic({ ...ai.options, fetch: fetch as typeof globalThis.fetch }).messages.create({ model: ai.model, max_tokens: 1, messages: [{ role: 'user', content: 'hi' }] })
  delete process.env.ANTHROPIC_API_KEY
  return { ...seen!, model: ai.model }
}

test('with nothing set, Claude is asked with the Claude key', async () => {
  const s = await sent({})
  assert.equal(s.url, 'https://api.anthropic.com/v1/messages')
  assert.match(`${s.headers.get('x-api-key')} ${s.headers.get('authorization')}`, /claude-key/)
  assert.equal(s.model, 'claude-x')
})

test('another company gets its own key and model, and never the Claude key', async () => {
  const s = await sent(other)
  assert.equal(s.url, 'https://other.test/api/v1/messages')
  assert.equal(s.headers.get('authorization'), 'Bearer other-key')
  s.headers.forEach(v => assert.ok(!v.includes('claude-key')))
  assert.equal(s.model, 'maker/model')
})

test('a half-made setting is refused', () => {
  assert.throws(() => answerer('claude-x', { ...other, AI_API_KEY: '' }), /all three/)
  assert.throws(() => answerer('claude-x', { ...other, AI_MODEL: '' }), /all three/)
})

test('the daily budget counts what was charged, or the tokens at the known price', () => {
  const price = { input: 1, output: 2, cacheWrite: 3, cacheRead: 4 }
  assert.equal(costOf({ input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 1 }, price), 7)
  assert.equal(costOf({ input_tokens: 1, output_tokens: 1, cost: 0.5 }, price), 0.5)
})
