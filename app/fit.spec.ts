import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fit, worse, ANSWERS, MODEL_WORK, NOTES, type Answers } from './fit.ts'

const { cases } = JSON.parse(readFileSync(new URL('./fit.cases.json', import.meta.url), 'utf8')) as {
  cases: { name: string; answers: Answers; expect: ReturnType<typeof fit> }[]
}

test('fit: the rubric gives exactly the verdicts in fit.cases.json', () => {
  assert.ok(cases.length >= 10)
  for (const c of cases) assert.deepEqual(fit(c.answers), c.expect, c.name)
})

test('fit: an ILX app is AI-first, so no job is poor or open for want of model work (AX-AGENTICS-00291)', () => {
  for (const c of cases) if (c.answers.shape === 'workflow') assert.ok(['fit', 'adapt'].includes(c.expect.verdict), c.name)
  assert.ok(cases.some(c => c.expect.model === 'none' && c.expect.verdict === 'fit'), 'a rules job fits')
})

test('fit: only a model doing the work adapts a job for an approval', () => {
  for (const c of cases) if (c.expect.notes.includes(NOTES.approve)) assert.equal(c.expect.model, 'does', c.name)
  assert.equal(worse('adapt', 'poor'), 'poor')
})

test('fit: every kind of model work is covered by some case', () => {
  for (const m of MODEL_WORK) assert.ok(cases.some(c => c.expect.model === m), `model=${m} has no case`)
})

test('fit: every value a founder can give is covered by some case', () => {
  for (const [field, values] of Object.entries(ANSWERS)) {
    for (const v of values) assert.ok(cases.some(c => c.answers[field as keyof Answers] === v), `${field}=${v} has no case`)
  }
})
