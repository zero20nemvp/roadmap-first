// The fit rubric: can a job be an AI-first product? AI-first and an ILX app are one thing
// (AX-AGENTICS-00291): the product is an ILX model run by ilxr or ilxk, its API and MCP server its
// only surfaces. So the verdict says whether the job can be such an app; whether a model does work
// in it at run time is a note beside the verdict (model), never a verdict of its own. Both come from
// the founder's own answers about the job's workaround. The coach asks; this decides. It never reads
// prose, and the coach never gives a verdict of its own (AX-ROADMAP-FIRST-00043). The same table is
// held by fit.cases.json, which ground's ilx runs against its own roadmap::fit, so the two can
// never say different things.

/** What a founder can answer to each question; `unknown` is a question they parked. */
export const ANSWERS = {
  input: ['language', 'data', 'physical', 'unknown'],
  work: ['judgement', 'rules', 'hands', 'unknown'],
  mistake: ['cheap', 'reversible', 'harmful', 'unknown'],
  check: ['customer', 'nobody', 'unknown'],
  shape: ['workflow', 'media', 'device', 'unknown'],
} as const

export type Field = keyof typeof ANSWERS
export const FIELDS = Object.keys(ANSWERS) as Field[]
export type Answers = { [F in Field]: (typeof ANSWERS)[F][number] }

/** The question the coach asks for each field, and what each answer means, for the prompt and the tool. */
export const QUESTIONS: Record<Field, { ask: string; values: Record<string, string> }> = {
  input: {
    ask: 'What does the person doing the workaround work from?',
    values: { language: 'words: messages, documents, calls', data: 'forms, numbers, records', physical: 'things in the physical world', unknown: 'they cannot say yet' },
  },
  work: {
    ask: 'What do they actually decide or do?',
    values: { judgement: 'they read it, decide, and write or act on it', rules: 'the same steps every time', hands: 'work done with their hands', unknown: 'they cannot say yet' },
  },
  mistake: {
    ask: 'If it goes wrong, what does it cost?',
    values: { cheap: 'little: it is noticed and fixed', reversible: 'real cost, but it can be undone', harmful: 'money, health, legal, or it cannot be undone', unknown: 'they cannot say yet' },
  },
  check: {
    ask: 'Who sees the result before it counts?',
    values: { customer: 'the customer looks at it before it counts', nobody: 'nobody: it goes straight out', unknown: 'they cannot say yet' },
  },
  shape: {
    ask: 'What does using it look like?',
    values: { workflow: 'records moving through steps', media: 'real-time, video, audio or graphics', device: 'on a device, with hardware, or offline', unknown: 'they cannot say yet' },
  },
}

export type Verdict = 'fit' | 'adapt' | 'open' | 'poor'
const ORDER: Verdict[] = ['fit', 'adapt', 'open', 'poor']
/** The worse of two verdicts: fit < adapt < open < poor. */
export const worse = (a: Verdict, b: Verdict): Verdict => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b)

/** What a model does in the job at run time: the work itself, none of it, help around work done by hand, or not known yet. */
export const MODEL_WORK = ['does', 'none', 'helps', 'open'] as const
export type ModelWork = (typeof MODEL_WORK)[number]

/** The fixed lines a fit carries: what a model does in it, how to adapt it, or why it fits poorly. Never written by a model. */
export const NOTES = {
  rules: 'the same steps every time: the app does it by its rules, and no model does work in it',
  hands: 'the work is done by hand: the app keeps its records, and a model can help around it, not do it',
  modelOpen: 'what the work is, is not known yet: test it with customers',
  approve: 'a person approves what the model did before it counts',
  media: 'the real-time or media part sits behind a port to an outside service',
  device: 'it lives on a device or offline: ilxr runs a service, not the app on the device',
  buildOpen: 'what using it looks like is not known yet: test it with customers',
} as const

export type Fit = { verdict: Verdict; model: ModelWork; notes: string[] }

/**
 * The fit of one job, from the founder's answers. The verdict is whether it can be an ILX app, from
 * what using it looks like; a model doing harmful work that nobody checks adapts it, with an
 * approval. Unknown cost reads as harmful, unknown checker as nobody: the safe side. Notes come in
 * a fixed order: what a model does, then the approval, then what using it looks like.
 */
export function fit(a: Answers): Fit {
  const notes: string[] = []
  let model: ModelWork
  if (a.input === 'physical' || a.work === 'hands') { model = 'helps'; notes.push(NOTES.hands) }
  else if (a.work === 'rules') { model = 'none'; notes.push(NOTES.rules) }
  else if (a.input === 'unknown' || a.work === 'unknown') { model = 'open'; notes.push(NOTES.modelOpen) }
  else model = 'does'

  let verdict: Verdict = a.shape === 'workflow' ? 'fit' : a.shape === 'media' ? 'adapt' : a.shape === 'device' ? 'poor' : 'open'

  if (model === 'does' && (a.mistake === 'harmful' || a.mistake === 'unknown') && a.check !== 'customer') {
    verdict = worse(verdict, 'adapt')
    notes.push(NOTES.approve)
  }
  if (a.shape === 'media') notes.push(NOTES.media)
  else if (a.shape === 'device') notes.push(NOTES.device)
  else if (a.shape === 'unknown') notes.push(NOTES.buildOpen)

  return { verdict, model, notes }
}

/** One line for the wall, the cut and the report: "adapt: a person approves…". */
export const said = (f: Fit) => f.notes.length ? `${f.verdict}: ${f.notes.join('; ')}` : f.verdict
