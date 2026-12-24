import { createHash } from 'node:crypto'
import type { AskModel } from '@/features/forecast/round'

/** Asks the model in api/forecast.py. It proves who asks with a print of a key that both sides have, not with the key itself. */
export const askModel = ({ site, secret, patience = 20_000 }: { site: string; secret: string; patience?: number }): AskModel => {
  const key = createHash('sha256').update(`forecast ${secret}`).digest('hex')
  return async (history) => {
    const response = await fetch(`${site}/api/forecast`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify(history),
      signal: AbortSignal.timeout(patience),
    })
    if (!response.ok) throw Object.assign(new Error(`the model said ${response.status}`), { code: 'model', responseCode: response.status })
    const { to_come } = (await response.json()) as { to_come: unknown }
    if (to_come !== null && !(typeof to_come === 'number' && to_come >= 0)) throw new Error('the model gave no answer')
    return to_come
  }
}
