import { AnimatePresence, motion } from 'framer-motion'
import { useSentinel } from '../store'

// Right panel: live threat feed, animated radial risk gauge,
// timeline chart of threat score over time, behaviour meter,
// and JSON report export.
function RiskGauge({ score }: { score: number }) {
  const verdict = useSentinel((s) => s.verdict)
  const behaviourScore = useSentinel((s) => s.behaviourScore)
  const r = 52
  const c = 2 * Math.PI * r
  const frac = score / 100
  const color = score >= 60 ? '#ef4444' : score >= 30 ? '#f59e0b' : '#22d3ee'
  return (
    <div className="flex items-center gap-4">
      <svg width="130" height="130" viewBox="0 0 130 130" role="img" aria-label={`Risk gauge ${score} out of 100`}>
        <circle cx="65" cy="65" r={r} fill="none" stroke="#1e293b" strokeWidth="10" />
        <motion.circle
          cx="65"
          cy="65"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={false}
          animate={{ strokeDashoffset: c * (1 - frac) }}
          transition={{ duration: 0.6 }}
          transform="rotate(-90 65 65)"
        />
        <text x="65" y="62" textAnchor="middle" fill="#fff" fontSize="26" fontWeight="bold">
          {score}
        </text>
        <text x="65" y="80" textAnchor="middle" fill="#94a3b8" fontSize="10">
          / 100
        </text>
      </svg>
      <div className="text-xs text-slate-300">
        <p>
          Verdict: <span className="font-bold text-white">{verdict}</span>
        </p>
        <p className="mt-1">
          Compromise likelihood: <span className="font-bold text-white">{behaviourScore}/100</span>
        </p>
        <div className="mt-2 h-2 w-36 overflow-hidden rounded bg-slate-800">
          <motion.div className="h-full bg-red-500" initial={false} animate={{ width: `${behaviourScore}%` }} transition={{ duration: 0.5 }} />
        </div>
        <p className="mt-1 text-slate-500">Behaviour monitor — simulated action log</p>
      </div>
    </div>
  )
}

function TimelineChart({ data }: { data: number[] }) {
  const w = 260
  const h = 64
  const pts = data.map((v, i) => `${(i / Math.max(1, data.length - 1)) * w},${h - (v / 100) * h}`).join(' ')
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Threat score over time">
      <polyline points={pts} fill="none" stroke="#22d3ee" strokeWidth="2" />
      {data.map((v, i) => (
        <circle key={i} cx={(i / Math.max(1, data.length - 1)) * w} cy={h - (v / 100) * h} r="2.5" fill={v >= 60 ? '#ef4444' : v >= 30 ? '#f59e0b' : '#22d3ee'} />
      ))}
    </svg>
  )
}

export default function RightPanel() {
  const feed = useSentinel((s) => s.feed)
  const score = useSentinel((s) => s.score)
  const timeline = useSentinel((s) => s.timeline)
  const verdict = useSentinel((s) => s.verdict)
  const findings = useSentinel((s) => s.findings)
  const behaviourScore = useSentinel((s) => s.behaviourScore)

  const exportReport = () => {
    const report = {
      app: 'Sentinel',
      generatedAt: new Date().toISOString(),
      score,
      verdict,
      behaviourScore,
      findings,
      timeline,
      note: 'Demo only — mock tools and harmless sample strings.',
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sentinel-scan-report.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <motion.aside initial={{ x: 24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4 }} className="flex flex-col gap-4 rounded-xl bg-[#0a1118] p-4 ring-1 ring-cyan-500/20" aria-label="Threat feed and risk">
      <RiskGauge score={score} />
      <div>
        <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-slate-400">Threat score over time</p>
        <TimelineChart data={timeline} />
      </div>
      <div className="min-h-0 flex-1">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-slate-400">Live threat feed</p>
        <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {feed.map((e) => (
              <motion.li
                key={e.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`rounded-lg p-2 text-xs ring-1 ${e.level === 'threat' ? 'bg-red-500/10 text-red-200 ring-red-500/40' : e.level === 'warn' ? 'bg-amber-500/10 text-amber-200 ring-amber-500/40' : 'bg-cyan-500/5 text-slate-300 ring-slate-700'}`}
              >
                <span className="font-mono text-[10px] text-slate-500">{e.time}</span> — {e.text}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
      <button onClick={exportReport} className="rounded-lg px-3 py-2 text-sm font-bold text-cyan-200 ring-1 ring-cyan-500/50 hover:bg-cyan-500/10">
        ⬇ Export scan report (JSON)
      </button>
    </motion.aside>
  )
}
