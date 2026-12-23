// Which company answers. Claude, unless AI_BASE_URL names another service that speaks the same
// Messages format; then AI_MODEL is asked there, with that company's own key in AI_API_KEY. All
// three go together: a half-made setting stops the server at boot, so the Claude key never goes to
// another company and Claude never answers in its place.
import type { ClientOptions } from '@anthropic-ai/sdk'

export type Answerer = { other: boolean, options: ClientOptions, model: string }

export function answerer(claude: string, env: Record<string, string | undefined> = process.env): Answerer {
  const baseURL = env.AI_BASE_URL?.trim(), authToken = env.AI_API_KEY?.trim(), model = env.AI_MODEL?.trim()
  if (!baseURL) return { other: false, options: {}, model: claude }
  if (!authToken || !model) throw new Error('AI_BASE_URL is set without AI_API_KEY and AI_MODEL: set all three, or none')
  return { other: true, options: { baseURL, authToken, apiKey: null }, model }
}

type Usage = { input_tokens: number, output_tokens: number, cache_creation_input_tokens?: number | null, cache_read_input_tokens?: number | null, cost?: number | null }
type Price = { input: number, output: number, cacheWrite: number, cacheRead: number }

/** What a reply cost, for the daily budget: what the other company says it charged, else at `price`. */
export const costOf = (u: Usage, price: Price): number => typeof u.cost === 'number' ? u.cost :
  u.input_tokens * price.input + u.output_tokens * price.output +
  (u.cache_creation_input_tokens ?? 0) * price.cacheWrite + (u.cache_read_input_tokens ?? 0) * price.cacheRead
