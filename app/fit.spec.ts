import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fit, worse, ANSWERS, type Answers } from './fit.ts'

const { cases } = JSON.parse(readFileSync(new URL('./fit.cases.json', import.meta.url), 'utf8')) as {
  cases: { name: string; answers: Answers; expect: ReturnType<typeof fit> }[]
}

test('fit: the rubric gives exactly the verdicts in fit.cases.json', () => {
  assert.ok(cases.length >= 10)
  for (const c of cases) assert.deepEqual(fit(c.answers), c.expect, c.name)
})

test('fit: a verdict is the worse of ai and build', () => {
  for (const c of cases) assert.equal(c.expect.verdict, worse(c.expect.ai, c.expect.build), c.name)
})

test('fit: every value a founder can give is covered by some case', () => {
  for (const [field, values] of Object.entries(ANSWERS)) {
    for (const v of values) assert.ok(cases.some(c => c.answers[field as keyof Answers] === v), `${field}=${v} has no case`)
  }
})
