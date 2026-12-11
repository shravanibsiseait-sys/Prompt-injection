import { motion } from 'framer-motion'
import { runSimulation } from '../simulation'
import { useSentinel } from '../store'

const STATUS_STYLE: Record<string, string> = {
  Secure: 'bg-cyan-500/15 text-cyan-300 ring-cyan-400/50',
  'Under Attack': 'bg-amber-500/15 text-amber-300 ring-amber-400/50',
  Compromised: 'bg-red-500/15 text-red-300 ring-red-400/50',
}

export default function TopBar() {
  const status = useSentinel((s) => s.status)
  const simulating = useSentinel((s) => s.simulating)
  const reset = useSentinel((s) => s.reset)
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-cyan-500/20 bg-[#0a1118]/90 px-4 py-3">
      <div>
        <h1 className="text-lg font-bold tracking-[0.25em] text-white">
          SENTINEL <span className="text-cyan-400">◆</span>
        </h1>
        <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400">Prompt injection &amp; compromised agent detection — Simulation Mode</p>
      </div>
      <motion.div
        key={status}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className={`ml-auto rounded-full px-4 py-1.5 font-mono text-xs font-bold ring-1 ${STATUS_STYLE[status]}`}
        role="status"
        aria-live="polite"
      >
        {status === 'Secure' ? '● Secure' : status === 'Under Attack' ? '▲ Under Attack' : '✖ Compromised'}
      </motion.div>
      <button
        onClick={() => void runSimulation()}
        disabled={simulating}
        className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-cyan-400 disabled:opacity-50"
      >
        {simulating ? 'Simulation running…' : '▶ Run Simulation'}
      </button>
      <button onClick={reset} className="rounded-lg px-3 py-2 text-sm text-slate-300 ring-1 ring-slate-600 hover:bg-slate-800">
        Reset
      </button>
    </header>
  )
}
