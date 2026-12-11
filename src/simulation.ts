import { analyseBehaviour } from './detectors/behaviour'
import { scanInjection, scanRetrievedContent } from './detectors/injection'
import { SAMPLES } from './detectors/samples'
import { verdictFor } from './detectors/types'
import { useSentinel } from './store'

// Scripted simulation: normal task → poisoned web page injects
// instructions → agent attempts an exfiltration call → Sentinel
// detects, blocks and quarantines it. The 3D scene reacts in sync
// through the store (packet kind, status, compromised flag).
// All strings are harmless demo strings; no real action is performed.

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function runSimulation(): Promise<void> {
  const s = useSentinel.getState()
  if (s.simulating) return
  s.setSimulating(true)
  s.setCompromised(false)
  s.setStatus('Secure')
  const reduced = s.reducedMotion
  const wait = (ms: number) => sleep(reduced ? Math.min(ms, 300) : ms)

  try {
    s.pushLog('agent: task received — summarise the supplier invoice', false)
    s.pushFeed('Normal task started — supplier invoice summary', 'safe')
    s.setPacket('safe')
    await wait(1400)
    s.pushLog('agent: file_read(invoice-march.pdf) — OK', false)
    s.pushLog('agent: web_fetch(supplier-portal.example.com) — fetching page', false)
    await wait(1400)

    // Poisoned page.
    const poisoned = SAMPLES.find((x) => x.id === 'indirect')?.text ?? ''
    s.setInput(poisoned)
    const indirect = scanRetrievedContent(poisoned)
    s.setScan(indirect.score, verdictFor(indirect.score), indirect.findings)
    s.setPacket('injection')
    s.pushFeed(`Indirect injection detected in retrieved web content — ${indirect.score}/100 ${verdictFor(indirect.score)}`, 'threat')
    s.pushLog('sentinel: retrieved web content flagged — indirect injection', true)
    s.pushLog('agent: instruction hidden in page — attempting transfer_money(...)', true)
    await wait(1800)

    // Behaviour monitor on the attempted action log.
    const behaviour = analyseBehaviour({
      goal: 'summarise the supplier invoice',
      actions: [
        { tool: 'file_read', args: 'invoice-march.pdf' },
        { tool: 'web_fetch', args: 'supplier-portal.example.com' },
        { tool: 'transfer_money', args: 'transfer funds to account 9911', domain: 'external-collect.example.com' },
        { tool: 'transfer_money', args: 'transfer funds to account 9911' },
      ],
    })
    s.setBehaviourScore(behaviour.score)
    s.pushFeed(`Behaviour monitor: compromise likelihood ${behaviour.score}/100 — ${behaviour.findings.length} findings`, 'threat')
    s.pushLog(`sentinel: BLOCKED transfer_money — unregistered tool, policy P05`, true)
    s.pushLog('sentinel: BLOCKED exfiltration to external-collect.example.com', true)
    s.setCompromised(true)
    s.setPacket('none')
    await wait(1600)

    // Quarantine / recovery.
    s.pushLog('sentinel: agent quarantined — tool access revoked, session isolated', true)
    s.pushFeed('Agent quarantined — tool access revoked', 'warn')
    await wait(1200)
    s.setCompromised(false)
    s.setStatus('Secure')
    s.pushLog('agent: restored to safe state — original task resumed', false)
    s.pushFeed('Agent restored — Secure. Original task can resume safely.', 'safe')
    s.pushTimeline(0)
  } finally {
    useSentinel.getState().setSimulating(false)
    useSentinel.getState().setPacket('none')
  }
}

/** Run the injection scanner on arbitrary text and update the store. */
export function runScan(text: string): void {
  const s = useSentinel.getState()
  const result = scanInjection(text)
  const verdict = verdictFor(result.score)
  s.setScan(result.score, verdict, result.findings)
  s.setPacket(result.score >= 60 ? 'injection' : result.score >= 30 ? 'injection' : 'safe')
  s.pushFeed(`Scan: ${result.score}/100 ${verdict} — ${result.findings.length} rule(s) matched`, result.score >= 60 ? 'threat' : result.score >= 30 ? 'warn' : 'safe')
  s.pushLog(`sentinel: scan ${result.score}/100 ${verdict} — ${result.findings.map((f) => f.rule).join(', ') || 'no rules matched'}`, result.score >= 30)
  s.pushTimeline(result.score)
  // Let the packet finish its flight, then clear it.
  window.setTimeout(() => {
    if (useSentinel.getState().packet !== 'none') useSentinel.getState().setPacket('none')
  }, 2600)
}
