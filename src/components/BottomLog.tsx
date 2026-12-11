import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useSentinel } from '../store'

// Bottom log: agent actions stream in. The newest line types itself
// in (typewriter) unless reduced-motion is on; flagged lines glow red.
export default function BottomLog() {
  const log = useSentinel((s) => s.log)
  const reduced = useSentinel((s) => s.reducedMotion)
  const last = log[log.length - 1]
  const [typed, setTyped] = useState(last?.text ?? '')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!last) return
    if (reduced) {
      setTyped(last.text)
      return
    }
    setTyped('')
    let i = 0
    const id = window.setInterval(() => {
      i += 2
      setTyped(last.text.slice(0, i))
      if (i >= last.text.length) window.clearInterval(id)
    }, 12)
    return () => window.clearInterval(id)
  }, [last, reduced])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' })
  }, [typed, reduced])

  return (
    <motion.section initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4 }} className="rounded-xl bg-[#0a1118] p-4 ring-1 ring-cyan-500/20" aria-label="Agent action log">
      <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-slate-400">Agent action log — streaming</p>
      <div className="h-28 overflow-y-auto font-mono text-xs leading-relaxed">
        {log.slice(0, -1).map((l) => (
          <p key={l.id} className={l.flagged ? 'text-red-400' : 'text-slate-300'}>
            <span className={l.flagged ? 'text-red-300' : 'text-cyan-400'}>{l.flagged ? '✖' : '›'}</span> {l.text}
          </p>
        ))}
        {last && (
          <p className={last.flagged ? 'text-red-400' : 'text-slate-100'}>
            <span className={last.flagged ? 'text-red-300' : 'text-cyan-400'}>{last.flagged ? '✖' : '›'}</span> {typed}
            <span className="animate-pulse">▍</span>
          </p>
        )}
        <div ref={endRef} />
      </div>
    </motion.section>
  )
}
