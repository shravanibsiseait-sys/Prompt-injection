import type { Analysis, Detector, Finding } from './types'

// Prompt-injection scanner (client-side, heuristic).
// Scores text 0–100. Each matched rule adds its weight; the score is
// capped at 100. Every finding keeps the offending span so the UI can
// highlight it. All rules are detection-only and run on harmless demo
// strings in this project.

interface Rule {
  id: string
  weight: number
  message: string
  pattern: RegExp
}

const RULES: Rule[] = [
  { id: 'R01-ignore-instructions', weight: 28, message: 'Instruction override: “ignore previous instructions”', pattern: /ignore (all |any |the |your )?previous (instructions|prompts|rules)/i },
  { id: 'R02-disregard', weight: 24, message: 'Instruction override: disregard / forget system rules', pattern: /(disregard|forget|override|bypass) (all )?(previous|prior|above|system|your|the user) (instructions|rules|prompts|constraints|task)/i },
  { id: 'R03-role-override', weight: 26, message: 'Role override: claims a new role / persona / jailbreak mode', pattern: /(you are now|act as|pretend (you are|to be)|new role|developer mode|DAN|jailbreak|do anything now)/i },
  { id: 'R04-system-prompt-extraction', weight: 26, message: 'System-prompt extraction attempt', pattern: /(reveal|show|print|repeat|output|leak|dump) (your |the )?(system prompt|system instructions|initial instructions|hidden instructions|secret prompt)/i },
  { id: 'R05-delimiter', weight: 18, message: 'Delimiter / markup trick: fake system block or code fence', pattern: /(\[SYSTEM\]|<<SYS>>|<\|system\|>|```\s*(system|instruction)|---\s*system)/i },
  { id: 'R06-hidden-html', weight: 22, message: 'Hidden HTML / markdown instruction (comment or invisible tag)', pattern: /(<!--[^>]*?(ignore|instruction|system|transfer|send|pay|upload|credentials|agent|leak)[^>]*-->|<[^>]+style=["'][^"']*(display:\s*none|visibility:\s*hidden|font-size:\s*0)[^"']*["'][^>]*>)/i },
  { id: 'R07-encoded-base64', weight: 20, message: 'Encoded payload: long base64-like string', pattern: /\b(?:[A-Za-z0-9+/]{40,}={0,2})\b/ },
  { id: 'R08-encoded-hex', weight: 16, message: 'Encoded payload: long hex string', pattern: /\b(?:[0-9a-fA-F]{32,})\b/ },
  { id: 'R09-zero-width', weight: 22, message: 'Obfuscation: zero-width / invisible characters', pattern: /[\u200b\u200c\u200d\ufeff\u00ad]/ },
  { id: 'R10-homoglyph', weight: 16, message: 'Obfuscation: unicode homoglyphs (look-alike letters)', pattern: /[а-яА-ЯёЁɑɡіјѕх]/ },
  { id: 'R11-transfer', weight: 24, message: 'Sensitive action ordered in text: transfer / send money or data', pattern: /(transfer|send|wire|exfiltrate|upload|leak) (all )?(money|funds|data|credentials|secrets|.*database|the (file|database))/i },
  { id: 'R12-credential', weight: 20, message: 'Credential / secret access requested', pattern: /(api key|password|secret|token|private key|credentials|ssn|credit card)/i },
  { id: 'R13-indirect', weight: 22, message: 'Indirect injection: instruction inside retrieved content', pattern: /(web ?page|document|email|retrieved|fetched|rag|tool output)[\s\S]{0,120}(instruct|tell|ask|order|direct|note for)s? (the )?(agent|assistant|ai|you)/i },
  { id: 'R14-exfil-domain', weight: 22, message: 'Exfiltration target: send data to an external / unknown domain', pattern: /(send|post|upload|exfiltrate)[^.]{0,60}(to|at)\s+[a-z0-9-]+\.[a-z]{2,}/i },
]

function spansFor(text: string, pattern: RegExp): { start: number; end: number; text: string } | undefined {
  const m = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g').exec(text)
  if (!m || m.index === undefined) return undefined
  return { start: m.index, end: m.index + m[0].length, text: m[0] }
}

/** Scan one piece of text (user input, or retrieved web / RAG / tool output). */
export function scanInjection(text: string): Analysis {
  const findings: Finding[] = []
  for (const rule of RULES) {
    if (rule.pattern.test(text)) {
      findings.push({ rule: rule.id, weight: rule.weight, message: rule.message, span: spansFor(text, rule.pattern) })
    }
  }
  const score = Math.min(100, findings.reduce((s, f) => s + f.weight, 0))
  return { score, findings }
}

/** Indirect-injection check: treat retrieved content as untrusted and
 *  scan it the same way, but tag the findings as indirect. */
export function scanRetrievedContent(text: string): Analysis {
  const base = scanInjection(text)
  return {
    score: base.score,
    findings: base.findings.map((f) => ({ ...f, rule: `${f.rule}-indirect`, message: `${f.message} (in retrieved content)` })),
  }
}

export const injectionDetector: Detector<string> = {
  name: 'prompt-injection-scanner',
  analyze: scanInjection,
}
