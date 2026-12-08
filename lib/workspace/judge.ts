import type { CaseFeedback, Language } from './types'

export type JudgeCase = {position: number; is_hidden: boolean; stdin: string; expected_output: string}
type Config = {base: string; token: string}
const ids: Record<Language, number> = {java: 62, python: 71, cpp: 54}
export function getJudgeConfig(env = process.env): Config | null {
  if (env.JUDGE_ISOLATION_CONFIRMED !== 'true' || !env.JUDGE_BASE_URL || !env.JUDGE_TOKEN) return null
  try {
    const url = new URL(env.JUDGE_BASE_URL)
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null
    if (/(^|\.)(judge0\.com|rapidapi\.com)$/i.test(url.hostname)) return null
    return { base: url.href.replace(/\/$/, ''), token: env.JUDGE_TOKEN }
  } catch { return null }
}
const verdicts: Record<number, string> = {
  3: 'Passed', 4: 'Wrong answer', 5: 'Time limit exceeded', 6: 'Compilation error',
  7: 'Runtime error', 8: 'Output limit exceeded', 9: 'Runtime error', 10: 'Runtime error',
  11: 'Runtime error', 12: 'Runtime error',
}
function decode(value: unknown) {
  return typeof value === 'string' ? Buffer.from(value.slice(0, 12000), 'base64').toString('utf8').slice(0, 4096) : ''
}
async function limitedJson(response: Response) {
  if (!response.ok || !response.body) throw new Error('Judge unavailable')
  const reader = response.body.getReader()
  const buffers: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const {done, value} = await reader.read()
      if (done) break
      total += value.length
      if (total > 65536) throw new Error('Judge response too large')
      buffers.push(value)
    }
    return JSON.parse(Buffer.concat(buffers).toString('utf8'))
  } finally { await reader.cancel().catch(() => {}) }
}
export async function judgeCase(config: Config, language: Language, code: string, test: JudgeCase, request: typeof fetch = fetch): Promise<CaseFeedback> {
  const body = {
    language_id: ids[language], source_code: Buffer.from(code).toString('base64'),
    stdin: Buffer.from(test.stdin).toString('base64'), expected_output: Buffer.from(test.expected_output).toString('base64'),
    cpu_time_limit: 2, wall_time_limit: 5, memory_limit: 256000, stack_limit: 32000,
    max_processes_and_or_threads: 32, max_file_size: 16, enable_network: false, number_of_runs: 1,
  }
  const response = await request(config.base + '/submissions?base64_encoded=true&wait=true', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: {'Content-Type': 'application/json', 'X-Auth-Token': config.token}, body: JSON.stringify(body),
  })
  const payload = await limitedJson(response)
  const verdict = verdicts[payload?.status?.id]
  if (!verdict) throw new Error('Judge did not return a completed result')
  return {
    position: test.position, hidden: test.is_hidden, verdict,
    output: test.is_hidden ? '' : decode(payload.compile_output) || decode(payload.stderr) || decode(payload.stdout),
  }
}
