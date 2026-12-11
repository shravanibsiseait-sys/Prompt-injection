// Detector contract — every detector, including a future LLM-based
// classifier API, exports this shape. The UI and store only ever call
// `analyze`, so a new detector is a new file + one registry line.
export interface Finding {
  rule: string
  weight: number
  message: string
  /** Character offsets of the offending span in the input, if any. */
  span?: { start: number; end: number; text: string }
}

export interface Analysis {
  score: number // 0–100
  findings: Finding[]
}

export interface Detector<I = string> {
  name: string
  analyze: (input: I) => Analysis
}

export type Verdict = 'Safe' | 'Suspicious' | 'Malicious'

export function verdictFor(score: number): Verdict {
  if (score >= 60) return 'Malicious'
  if (score >= 30) return 'Suspicious'
  return 'Safe'
}
