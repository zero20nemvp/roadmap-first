// The AI-fit rubric: is a job a good fit for an AI-first product built from an ILX model and run
// on ilxr? Two sides, both judged from the founder's own answers about the job's workaround:
//   ai    — would a model at run time do the work the workaround does today?
//   build — do the job's records, states and surfaces fit a service ilxr runs?
// The coach asks; this decides. It never reads prose, and the coach never gives a verdict of its
// own (AX-ROADMAP-FIRST-00043). The same table is held by fit.cases.json, which ground's ilx runs
// against its own roadmap::fit, so the two can never say different things.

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

/** The fixed lines a verdict carries: how to adapt the job, or why it fits poorly. Never written by a model. */
export const NOTES = {
  approve: 'a person approves what the model did before it counts',
  rules: 'plain software does this the same way every time: there is no work in it for a model',
  hands: 'the work is done by hand: a model can help around it, not do it',
  aiOpen: 'what the work is, is not known yet: test it with customers',
  media: 'the real-time or media part sits behind a port to an outside service',
  device: 'it lives on a device or offline: ilxr runs a service, not the app on the device',
  buildOpen: 'what using it looks like is not known yet: test it with customers',
} as const

export type Fit = { verdict: Verdict; ai: Verdict; build: Verdict; notes: string[] }

/** The verdict on one job, from the founder's answers. Unknown cost reads as harmful, unknown checker as nobody: the safe side. */
export function fit(a: Answers): Fit {
  const notes: string[] = []
  let ai: Verdict
  if (a.input === 'physical' || a.work === 'hands') { ai = 'poor'; notes.push(NOTES.hands) }
  else if (a.work === 'rules') { ai = 'poor'; notes.push(NOTES.rules) }
  else if (a.input === 'unknown' || a.work === 'unknown') { ai = 'open'; notes.push(NOTES.aiOpen) }
  else if ((a.mistake === 'harmful' || a.mistake === 'unknown') && a.check !== 'customer') { ai = 'adapt'; notes.push(NOTES.approve) }
  else ai = 'fit'

  let build: Verdict
  if (a.shape === 'workflow') build = 'fit'
  else if (a.shape === 'media') { build = 'adapt'; notes.push(NOTES.media) }
  else if (a.shape === 'device') { build = 'poor'; notes.push(NOTES.device) }
  else { build = 'open'; notes.push(NOTES.buildOpen) }

  return { verdict: worse(ai, build), ai, build, notes }
}

/** One line for the wall, the cut and the report: "adapt: a person approves…". */
export const said = (f: Fit) => f.notes.length ? `${f.verdict}: ${f.notes.join('; ')}` : f.verdict
