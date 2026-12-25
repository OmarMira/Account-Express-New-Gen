import { reserveAiCall, settleAiCall } from '@/lib/ai-quota';

/** A missing or partial usage report is unknown, never proof of zero spend. */
export function reportedAiTokens(payload: unknown): number | null {
  const usage = (payload as { usage?: Record<string, unknown> } | null)?.usage;
  if (!usage || typeof usage !== 'object') return null;
  const valid = (value: unknown): value is number =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  if (valid(usage.total_tokens)) return usage.total_tokens;
  for (const [input, output] of [['prompt_tokens', 'completion_tokens'], ['input_tokens', 'output_tokens']]) {
    const first = usage[input], second = usage[output];
    if (valid(first) && valid(second) && Number.isSafeInteger(first + second)) return first + second;
  }
  return null;
}

/** Reserve immediately before each actual provider call, including retries.
 * Account for a usage report even on a rejected response or invalid suggestion.
 * Unknown usage after dispatch retains the conservative reservation.
 */
export async function fetchWithAiQuota<T extends RequestInit>(
  companyId: string,
  send: (input: string, init?: T) => Promise<Response>,
  input: string,
  init?: T,
): Promise<Response> {
  const reservation = await reserveAiCall(companyId);
  const response = await send(input, init);
  let payload: unknown;
  try { payload = await response.clone().json(); }
  catch { /* A network or decoding failure is not a zero-usage report. */ }
  const tokens = reportedAiTokens(payload);
  if (tokens === 0) await settleAiCall(reservation, 0, true);
  else await settleAiCall(reservation, tokens ?? 0);
  return response;
}
