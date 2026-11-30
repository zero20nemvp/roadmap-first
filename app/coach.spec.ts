import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { check } from '../web/report.ts'
import { renderRoadmap } from '../web/roadmap.ts'
import { apply, CUT_SCHEMA, CUT_SYSTEM, cutPrompt, DONE, emptyWall, FIT, FEATURES, fromCut, gaps, GROUND_ZERO, jobFit, live, migrate, settle, summary, SYSTEM, toReport, TOOLS, trash, untrash } from './coach.ts'

test('every enum in a tool schema matches its declared type, or the API refuses every turn', () => {
  const walk = (n: any, at: string) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n.enum)) {
      assert.equal(typeof n.type, 'string', `${at}: an enum needs one type; write a nullable one as anyOf`)
      for (const v of n.enum) assert.equal(typeof v, n.type === 'integer' ? 'number' : n.type, `${at}: ${v} is not a ${n.type}`)
    }
    for (const [k, v] of Object.entries(n)) if (k !== 'enum') walk(v, `${at}.${k}`)
  }
  for (const t of TOOLS) walk(t.input_schema, t.name)
})

test('the end of a conversation renders as the roadmap website, in v2 words only', () => {
  const template = readFileSync(new URL('../web/roadmap.template.html', import.meta.url), 'utf8')
  assert.doesNotMatch(template, /stage 1|pieces/i)
  const w = walked()
  const { report } = fromCut(w, {
    pitch: 'Ticketing where the promoter keeps the data',
    stories: [{ id: 'S1', feature: 'F1', text: 'A buyer can pay for a ticket', done: 'a test payment lands' }],
    releases: [{ id: 'GZ', month: '2026-11', completes: ['J1'], stories: ['S1'], price: null }],
  }, { name: 'Ada', email: 'ada@example.com' })
  const html = renderRoadmap(template, report, { unknowns: w.unknowns, chat: [] }, '<script src="/roadmap-vendor.js"></script>')
  assert.match(html, /<title>Doorlist Roadmap<\/title>/)
  assert.match(html, /<script src="\/roadmap-vendor.js"><\/script>/)
  assert.doesNotMatch(html, /__021_/)
  assert.doesNotMatch(html, /ada@example\.com/, 'the email stays off the page')
})

test('a cut flight plan becomes a checked report: Ground Zero next, the rest planned', () => {
  const w = walked()
  const founder = { name: 'Ada', email: 'ada@example.com' }
  const good = fromCut(w, {
    pitch: 'Doorlist sells tickets for independent promoters, who keep their buyers.',
    stories: [{ id: 'S1', feature: 'F1', text: 'A buyer can pay for a ticket', done: 'a test payment lands' }],
    releases: [{ id: 'GZ', month: '2026-11', completes: ['J1'], stories: ['S1'], price: 'they pay 10% per ticket today' }],
  }, founder)
  assert.deepEqual(good.errors, [])
  assert.equal(good.report.releases[0].status, 'Next')
  assert.equal(good.report.releases[0].price, 'they pay 10% per ticket today')
  assert.equal(good.report.product.pitch.startsWith('Doorlist'), true)

  const bad = fromCut(w, { pitch: '', stories: [], releases: [{ id: 'GZ', month: 'soon', completes: ['J9'], stories: [], price: null }] }, founder)
  assert.ok(bad.errors.length >= 2, 'a bad month and an unknown job are caught')
  assert.equal('price' in bad.report.releases[0], false)
})

test('the cut starts next month and its schema is strict', () => {
  assert.match(cutPrompt(walked(), new Date('2026-12-15')), /Ground Zero can start in 2027-01/)
  const walk = (s: Record<string, unknown>): void => {
    if (s.type === 'object') { assert.equal(s.additionalProperties, false); assert.deepEqual(s.required, Object.keys(s.properties as object)); Object.values(s.properties as object).forEach(walk) }
    if (s.type === 'array') walk(s.items as Record<string, unknown>)
  }
  walk(CUT_SCHEMA as unknown as Record<string, unknown>)
})

function walked() {
  const w = emptyWall()
  apply(w, 'set_product', { name: 'Doorlist', who: 'independent promoters' })
  apply(w, 'add_problem', { text: 'The platform keeps the guest list' })
  apply(w, 'add_workaround', { problem: 'P1', text: 'Pay a big platform and export what they allow', pays: '10% per ticket' })
  apply(w, 'add_job', { when: 'I announce an event', want: 'to sell tickets', so: 'I keep the buyers', from: 'W1' })
  assess(w, 'J1')
  apply(w, 'add_feature', { job: 'J1', name: 'Ticket checkout' })
  return w
}

const FITS = { input: 'language', work: 'judgement', mistake: 'cheap', check: 'customer', shape: 'workflow' }
/** Answers every fit question for a job at once: a job that fits, unless told otherwise. */
function assess(w: ReturnType<typeof emptyWall>, job: string, answers: Partial<typeof FITS> = {}) {
  return apply(w, 'assess', { job, ...FITS, ...answers, words: null })
}

test('steps open in order, and only when the one before is done', () => {
  const w = emptyWall()
  assert.equal(apply(w, 'go_to_step', { step: 1 }).ok, false)
  apply(w, 'set_product', { name: 'Doorlist', who: 'promoters' })
  assert.equal(apply(w, 'go_to_step', { step: 1 }).ok, true)
  apply(w, 'add_problem', { text: 'slow door' })
  assert.equal(apply(w, 'go_to_step', { step: 3 }).ok, false, 'a problem without a workaround holds step 2')
  apply(w, 'add_workaround', { problem: 'P1', text: 'a printed list', pays: null })
  assert.equal(apply(w, 'go_to_step', { step: 3 }).ok, true)
  apply(w, 'add_job', { when: 'guests arrive', want: '', so: 'the queue moves', from: null })
  assert.deepEqual(gaps(w, 3), ['J1 needs all three parts: when, want and so.'])
  assert.equal(apply(w, 'go_to_step', { step: 4 }).ok, false)
  apply(w, 'revise', { id: 'J1', text: null, when: null, want: 'to check them in', so: null, pays: null })
  assert.equal(apply(w, 'go_to_step', { step: FIT }).ok, true)
  assert.equal(apply(w, 'go_to_step', { step: FEATURES }).ok, false, 'a job not assessed holds the features')
  assess(w, 'J1')
  assert.equal(apply(w, 'go_to_step', { step: FEATURES }).ok, true)
  assert.equal(apply(w, 'go_to_step', { step: GROUND_ZERO }).ok, false, 'a job with no feature holds the end')
  apply(w, 'add_feature', { job: 'J1', name: 'QR scan' })
  assert.equal(apply(w, 'go_to_step', { step: GROUND_ZERO }).ok, true)
  assert.equal(apply(w, 'go_to_step', { step: 2 }).ok, true, 'going back is always allowed')
})

test('links must point at something that exists', () => {
  const w = emptyWall()
  assert.equal(apply(w, 'add_workaround', { problem: 'P9', text: 'x', pays: null }).ok, false)
  assert.equal(apply(w, 'add_feature', { job: 'J1', name: 'x' }).ok, false)
  assert.equal(apply(w, 'add_job', { when: 'a', want: 'b', so: 'c', from: 'W3' }).ok, false)
})

test('a paid workaround is flagged as billable', () => {
  const w = emptyWall()
  apply(w, 'add_problem', { text: 'p' })
  const r = apply(w, 'add_workaround', { problem: 'P1', text: 'an agency', pays: '£400 a month' })
  assert.ok(r.ok && r.note.includes('billable'))
})

test('nothing on the wall is deleted: remove puts it in the trash with what hangs off it', () => {
  const w = walked()
  const r = apply(w, 'remove', { id: 'J1' })
  assert.ok(r.ok && r.note.includes('J1, F1'))
  assert.equal(w.jobs.length, 1, 'still on the wall, set aside')
  assert.ok(w.jobs[0].trashed && w.jobs[0].trashed === w.features[0].trashed, 'stamped alike')
  assert.equal(live(w).jobs.length, 0)
  assert.equal(live(w).features.length, 0)
  assert.equal(apply(w, 'add_feature', { job: 'J1', name: 'x' }).ok, false, 'nothing hangs from the trash')
  assert.equal(apply(w, 'revise', { id: 'J1', text: null, when: 'x', want: null, so: null, pays: null }).ok, false)
  apply(w, 'add_job', { when: 'a', want: 'b', so: 'c', from: null })
  assert.equal(w.jobs[1].id, 'J2', 'ids are never reused')
})

test('untrash brings back exactly what went with it', () => {
  const w = walked()
  apply(w, 'add_workaround', { problem: 'P1', text: 'a spreadsheet', pays: null })
  trash(w, 'W2', '2026-10-24T08:00:00.000Z')
  trash(w, 'P1', '2026-10-24T09:00:00.000Z')
  assert.deepEqual(w.workarounds.map(x => x.trashed), ['2026-10-24T09:00:00.000Z', '2026-10-24T08:00:00.000Z'])
  assert.equal(untrash(w, 'W1').ok, false, 'its problem is in the trash')
  assert.ok(untrash(w, 'P1').ok)
  assert.equal(w.problems[0].trashed, undefined)
  assert.equal(w.workarounds[0].trashed, undefined, 'W1 went with P1, so it comes back with it')
  assert.ok(w.workarounds[1].trashed, 'W2 was trashed on its own before, so it stays')
  assert.equal(untrash(w, 'P1').ok, false, 'not in the trash')
  assert.equal(trash(w, 'P9').ok, false)
})

test('the coach, the gates and the report see only what is not in the trash', () => {
  const w = walked()
  trash(w, 'W1')
  assert.deepEqual(gaps(w, 2), ['P1 has no workaround yet. If they put up with it, record that as the workaround; if the founder can\'t say, park it.'])
  assert.match(summary(w), /In the trash.*W1 Pay a big platform/)
  assert.doesNotMatch(summary(w), /W1 workaround/)
  const r = toReport(w, { name: 'Sam', email: 'sam@example.com' })
  assert.equal(r.workarounds.length, 0)
  assert.equal(r.jobs[0].from, undefined, 'the link to a trashed workaround is dropped from the report')
  assert.equal(w.jobs[0].from, 'W1', 'but kept on the wall, for when it comes back')
  assert.doesNotMatch(cutPrompt(w), /trash|W1/, 'the flight plan is cut from what is left')
})

test('a wall the founder changes steps back to the first step that is open again', () => {
  const w = walked()
  apply(w, 'go_to_step', { step: GROUND_ZERO })
  assert.equal(w.step, GROUND_ZERO)
  trash(w, 'F1')
  settle(w)
  assert.equal(w.step, FEATURES)
  untrash(w, 'F1')
  settle(w)
  assert.equal(w.step, FEATURES, 'moving on again is the coach\'s, with the founder')
})

test('revise clears a price with an empty string', () => {
  const w = walked()
  apply(w, 'revise', { id: 'W1', text: null, when: null, want: null, so: null, pays: '' })
  assert.equal(w.workarounds[0].pays, undefined)
})

test('the wall summary names what is still open', () => {
  const w = emptyWall()
  apply(w, 'set_product', { name: 'Doorlist', who: 'promoters' })
  apply(w, 'go_to_step', { step: 1 })
  assert.match(summary(w), /Still open on this step: No problem is recorded yet/)
})

test('a finished wall becomes a report the report run can take', () => {
  const r = toReport(walked(), { name: 'Sam', email: 'sam@example.com' })
  assert.equal(r.version, 2)
  assert.equal(r.workarounds[0].pays, '10% per ticket')
  assert.equal(r.jobs[0].from, 'W1')
  // No releases yet: the report run adds stories and releases.
  assert.deepEqual(check(r).errors, ['There are no releases: a flight plan starts at Ground Zero'])
})

test('every tool is strict, with every property required', () => {
  for (const t of TOOLS) {
    assert.equal(t.strict, true)
    assert.deepEqual(t.input_schema.required, Object.keys(t.input_schema.properties))
    assert.equal(t.input_schema.additionalProperties, false)
  }
})

test('ground zero: one job, every feature argued with a reason, at least one kept, and a month', () => {
  const w = walked()
  apply(w, 'add_feature', { job: 'J1', name: 'Accounts' })
  apply(w, 'add_job', { when: 'the doors open', want: 'to check guests in', so: 'the queue moves', from: null })
  assess(w, 'J2')
  apply(w, 'add_feature', { job: 'J2', name: 'QR scan' })
  assert.ok(apply(w, 'go_to_step', { step: GROUND_ZERO }).ok)
  assert.equal(apply(w, 'go_to_step', { step: DONE }).ok, false, 'not argued yet')
  assert.match(gaps(w, GROUND_ZERO)[0], /not chosen/)
  assert.equal(apply(w, 'choose_job', { job: 'J9' }).ok, false)
  assert.ok(apply(w, 'choose_job', { job: 'J1' }).ok)
  assert.equal(gaps(w, GROUND_ZERO).length, 3, 'F1 and F2 to argue, and the month')
  assert.equal(apply(w, 'decide', { feature: 'F3', keep: true, reason: 'x' }).ok, false, 'F3 is another job’s')
  assert.equal(apply(w, 'decide', { feature: 'F2', keep: false, reason: '' }).ok, false, 'a reason is needed')
  assert.ok(apply(w, 'decide', { feature: 'F2', keep: false, reason: 'they buy as guests the first time' }).ok)
  assert.ok(apply(w, 'decide', { feature: 'F1', keep: false, reason: 'testing' }).ok)
  assert.match(gaps(w, GROUND_ZERO).join(' '), /keeps no feature/)
  apply(w, 'decide', { feature: 'F1', keep: true, reason: 'no checkout, no sale' })
  assert.equal(apply(w, 'set_month', { month: '2001-01' }).ok, false, 'in the past')
  assert.equal(apply(w, 'set_month', { month: 'soon' }).ok, false)
  assert.ok(apply(w, 'set_month', { month: '2099-03' }).ok)
  assert.deepEqual(gaps(w, GROUND_ZERO), [])
  assert.match(summary(w), /F2 later: they buy as guests/)
  assert.ok(apply(w, 'go_to_step', { step: DONE }).ok)
  // trashing ground zero's job takes its features with it, and opens the steps again
  trash(w, 'J1'); settle(w)
  assert.equal(w.step, GROUND_ZERO)
  assert.match(gaps(w, GROUND_ZERO)[0], /not chosen/)
})

test('ground zero as argued holds the cut', () => {
  const w = walked()
  apply(w, 'add_feature', { job: 'J1', name: 'Accounts' })
  apply(w, 'choose_job', { job: 'J1' })
  apply(w, 'decide', { feature: 'F1', keep: true, reason: 'no checkout, no sale' })
  apply(w, 'decide', { feature: 'F2', keep: false, reason: 'guests first' })
  apply(w, 'set_month', { month: '2099-03' })
  assert.match(cutPrompt(w), /argued Ground Zero down: it completes J1, in 2099-03, with F1\. They moved F2/)
  const stories = [{ id: 'S1', feature: 'F1', text: 'A buyer can pay', done: 'a payment lands' }, { id: 'S2', feature: 'F2', text: 'A buyer can sign up', done: 'an account exists' }]
  const good = fromCut(w, { pitch: 'p', stories, releases: [{ id: 'GZ', month: '2099-03', completes: ['J1'], stories: ['S1'], price: null }, { id: 'R1', month: '2099-05', completes: ['J1'], stories: ['S2'], price: null }] }, { name: 'A', email: 'a@x.io' })
  assert.deepEqual(good.errors, [])
  const bad = fromCut(w, { pitch: 'p', stories, releases: [{ id: 'GZ', month: '2099-04', completes: ['J1'], stories: ['S1', 'S2'], price: null }] }, { name: 'A', email: 'a@x.io' })
  assert.ok(bad.errors.some(e => /F2 ships in Ground Zero/.test(e)))
  assert.ok(bad.errors.some(e => /2099-03, the month/.test(e)))
})

test('ground zero argued down shows on the roadmap website, in the founder’s words', () => {
  const template = readFileSync(new URL('../web/roadmap.template.html', import.meta.url), 'utf8')
  const { report } = fromCut(walked(), { pitch: 'p', stories: [{ id: 'S1', feature: 'F1', text: 'A buyer can pay', done: 'a payment lands' }], releases: [{ id: 'GZ', month: '2099-03', completes: ['J1'], stories: ['S1'], price: null }] }, { name: 'A', email: 'a@x.io' })
  const html = renderRoadmap(template, report, { argued: [{ feature: 'F1', name: 'Ticket checkout', keep: true, reason: 'no checkout, no sale' }] }, '')
  assert.match(html, /"argued":\[\{"feature":"F1","name":"Ticket checkout","keep":true,"reason":"no checkout, no sale"\}\]/)
  assert.match(html, /id="argued-rows"/)
})

test('a wall from before ground zero was argued keeps its end', () => {
  const old = walked() as Partial<ReturnType<typeof walked>>
  delete old.groundZero
  delete old.fit
  old.step = 5 as never
  const w = migrate(old as ReturnType<typeof walked>)
  assert.equal(w.step, DONE)
  assert.deepEqual(w.groundZero, { job: null, month: null, argued: {} })
  assert.deepEqual(w.fit, {})
})

test('fit: a wall from before fit keeps its end, and one still going steps back to fit', () => {
  const done = walked() as Partial<ReturnType<typeof walked>>
  delete done.fit
  done.step = 6 as never
  assert.equal(migrate(done as ReturnType<typeof walked>).step, DONE, 'finished stays finished')
  const going = walked() as Partial<ReturnType<typeof walked>>
  delete going.fit
  going.step = 5 as never // ground zero, before fit
  const w = migrate(going as ReturnType<typeof walked>)
  assert.equal(w.step, FIT, 'its job was never assessed')
  const early = walked() as Partial<ReturnType<typeof walked>>
  delete early.fit
  early.step = 2 as never
  assert.equal(migrate(early as ReturnType<typeof walked>).step, 2, 'before fit, nothing moves')
})

test('fit: every job is assessed before the features, one answer at a time', () => {
  const w = emptyWall()
  apply(w, 'add_job', { when: 'a reply comes in', want: 'to answer it well', so: 'the lead books', from: null })
  assert.match(gaps(w, FIT)[0], /J1 fit: still to ask input .* shape/)
  assert.ok(apply(w, 'assess', { job: 'J1', input: 'language', work: null, mistake: null, check: null, shape: null, words: 'they read every reply' }).ok)
  assert.match(gaps(w, FIT)[0], /still to ask work/)
  assert.doesNotMatch(gaps(w, FIT)[0], /input/)
  assert.equal(apply(w, 'assess', { job: 'J1', input: 'telepathy', work: null, mistake: null, check: null, shape: null, words: null }).ok, false, 'only the rubric\'s values')
  assert.equal(apply(w, 'assess', { job: 'J9', ...FITS, words: null }).ok, false)
  const r = apply(w, 'assess', { job: 'J1', input: null, work: 'judgement', mistake: 'harmful', check: 'nobody', shape: 'workflow', words: 'a wrong reply loses the client' })
  assert.ok(r.ok && r.note.includes('adapt: a person approves what the model did before it counts'), 'the verdict is the rubric\'s, in its words')
  assert.deepEqual(gaps(w, FIT), [])
  assert.equal(jobFit(w, 'J1')!.verdict, 'adapt')
  assert.equal(w.fit.J1.words, 'they read every reply / a wrong reply loses the client')
})

test('fit: the verdict reaches the wall, the cut and the report; a trashed job takes it out of sight', () => {
  const w = walked()
  apply(w, 'add_job', { when: 'a show sells out', want: 'to open a waitlist', so: 'no sale is lost', from: null })
  assess(w, 'J2', { mistake: 'harmful', check: 'nobody' })
  assert.match(summary(w), /J1 job[^\n]*\n  fit: fit\n/)
  assert.match(summary(w), /fit: adapt: a person approves/)
  assert.match(cutPrompt(w), /fit: adapt: a person approves/)
  assert.match(CUT_SYSTEM, /adapt note/)
  const r = toReport(w, { name: 'Sam', email: 'sam@example.com' })
  assert.equal(r.jobs[1].fit?.verdict, 'adapt')
  assert.deepEqual(r.jobs[1].fit?.answers, { ...FITS, mistake: 'harmful', check: 'nobody' })
  trash(w, 'J2')
  assert.equal(toReport(w, { name: 'Sam', email: 'sam@example.com' }).jobs.length, 1)
  assert.equal(live(w).fit.J2, undefined)
  assert.ok(w.fit.J2, 'kept on the wall, for when it comes back')
})

test('fit: the coach is told it never judges fit itself', () => {
  assert.match(SYSTEM, /You never judge fit yourself/)
  assert.match(SYSTEM, /4\. Fit:/)
  assert.match(SYSTEM, /6\. Ground Zero/)
})

test('fit: the roadmap website shows each job’s verdict and notes', () => {
  const template = readFileSync(new URL('../web/roadmap.template.html', import.meta.url), 'utf8')
  const w = walked()
  apply(w, 'assess', { job: 'J1', input: null, work: null, mistake: 'harmful', check: 'nobody', shape: null, words: null })
  const { report } = fromCut(w, { pitch: 'p', stories: [{ id: 'S1', feature: 'F1', text: 'A buyer can pay', done: 'a payment lands' }], releases: [{ id: 'GZ', month: '2099-03', completes: ['J1'], stories: ['S1'], price: null }] }, { name: 'A', email: 'a@x.io' })
  const html = renderRoadmap(template, report, {}, '')
  assert.match(html, /"fit":\{"verdict":"adapt","notes":\["a person approves what the model did before it counts"\]\}/)
  assert.match(html, / · \$\{esc\(j\.fit\.verdict\.toUpperCase\(\)\)\}/)
})
