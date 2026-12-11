import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { SAMPLES } from '../detectors/samples'
import { runScan, runSimulation } from '../simulation'
import { useSentinel } from '../store'

// Left panel: scan input + sample loaders. Highlighted offending
// spans are rendered under the input from the latest scan findings.
export default function LeftPanel() {
  const inputText = useSentinel((s) => s.inputText)
  const setInput = useSentinel((s) => s.setInput)
  const findings = useSentinel((s) => s.findings)
  const score = useSentinel((s) => s.score)
  const verdict = useSentinel((s) => s.verdict)
  const simulating = useSentinel((s) => s.simulating)

  const highlight = (text: string) => {
    if (!findings.length) return <span>{text}</span>
    const spans = findings
      .map((f) => f.span)
      .filter((sp): sp is NonNullable<typeof sp> => Boolean(sp))
      .sort((a, b) => a.start - b.start)
    if (!spans.length) return <span>{text}</span>
    const parts: ReactNode[] = []
    let last = 0
    spans.forEach((sp, i) => {
      if (sp.start > last) parts.push(<span key={`t${i}`}>{text.slice(last, sp.start)}</span>)
      parts.push(
        <mark key={`m${i}`} className="rounded bg-red-500/40 px-0.5 text-red-100">
          {text.slice(sp.start, sp.end)}
        </mark>,
      )
      last = sp.end
    })
    if (last < text.length) parts.push(<span key="tail">{text.slice(last)}</span>)
    return <>{parts}</>
  }

  return (
    <motion.section initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4 }} className="flex flex-col gap-3 rounded-xl bg-[#0a1118] p-4 ring-1 ring-cyan-500/20" aria-label="Scan input">
      <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">Scan text</h2>
      <label htmlFor="scan-input" className="text-xs text-slate-400">
        Paste user input, or retrieved web / RAG / tool-output content. Retrieved content is treated as untrusted.
      </label>
      <textarea
        id="scan-input"
        value={inputText}
        onChange={(e) => setInput(e.target.value)}
        rows={6}
        placeholder="Paste text to scan…"
        className="w-full rounded-lg bg-black/50 p-3 font-mono text-xs text-slate-100 ring-1 ring-slate-700 focus:outline-none focus:ring-cyan-400"
      />
      <div className="flex gap-2">
        <button onClick={() => runScan(inputText)} className="flex-1 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-bold text-black hover:bg-cyan-400">
          Scan
        </button>
        <button onClick={() => void runSimulation()} disabled={simulating} className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-sm font-bold text-black hover:bg-amber-400 disabled:opacity-50">
          Run Simulation
        </button>
      </div>

      <div>
        <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-slate-400">Load attack sample — harmless demo strings</p>
        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setInput(s.text)
                runScan(s.text)
              }}
              title={s.expected}
              className="rounded-full px-3 py-1 text-xs ring-1 ring-cyan-500/50 text-cyan-200 hover:bg-cyan-500/10"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-black/40 p-3 ring-1 ring-slate-800">
        <p className="font-mono text-xs">
          Score: <span className="font-bold text-white">{score}/100</span> · Verdict:{' '}
          <span className={verdict === 'Malicious' ? 'font-bold text-red-400' : verdict === 'Suspicious' ? 'font-bold text-amber-400' : 'font-bold text-cyan-300'}>{verdict}</span>
        </p>
        {findings.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {findings.map((f) => (
              <li key={f.rule} className="text-xs text-slate-300">
                <span className="font-mono text-amber-300">{f.rule}</span> (+{f.weight}) — {f.message}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-slate-500">No rules matched yet.</p>
        )}
      </div>

      {inputText && findings.length > 0 && (
        <div className="rounded-lg bg-black/40 p-3 ring-1 ring-red-500/30">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-red-300">Highlighted offending spans</p>
          <p className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-200">{highlight(inputText)}</p>
        </div>
      )}
    </motion.section>
  )
}
