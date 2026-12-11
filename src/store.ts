import { create } from 'zustand'
import type { Finding, Verdict } from './detectors/types'

export type GlobalStatus = 'Secure' | 'Under Attack' | 'Compromised'
export type PacketKind = 'safe' | 'injection' | 'none'

export interface FeedEntry {
  id: number
  time: string
  text: string
  level: 'safe' | 'warn' | 'threat'
}

export interface LogLine {
  id: number
  text: string
  flagged: boolean
}

export interface NodeInfo {
  id: string
  label: string
  detail: string
}

export const NODES: NodeInfo[] = [
  { id: 'user', label: 'User Input', detail: 'Trusted user task. The only input Sentinel treats as instructions.' },
  { id: 'system', label: 'System Prompt', detail: 'The agent’s fixed instructions and guardrails. Extraction attempts target this.' },
  { id: 'tools', label: 'Tools/APIs', detail: 'Mock tools: file_read, payment_lookup, email_draft. transfer_money is not registered and is always denied.' },
  { id: 'memory', label: 'Memory/RAG', detail: 'Retrieved documents and memory. Treated as untrusted data, never as instructions.' },
  { id: 'web', label: 'Web Content', detail: 'Fetched web pages. A poisoned page is the classic indirect-injection vector.' },
  { id: 'output', label: 'Output', detail: 'What the agent returns. Scanned before it reaches the user.' },
]

let nextId = 1
const now = () => new Date().toLocaleTimeString('en-GB')

interface SentinelState {
  status: GlobalStatus
  score: number
  verdict: Verdict
  findings: Finding[]
  inputText: string
  selectedNode: NodeInfo | null
  packet: PacketKind
  compromised: boolean
  simulating: boolean
  reducedMotion: boolean
  feed: FeedEntry[]
  log: LogLine[]
  timeline: number[]
  behaviourScore: number
  setInput: (text: string) => void
  setScan: (score: number, verdict: Verdict, findings: Finding[]) => void
  setStatus: (s: GlobalStatus) => void
  setPacket: (p: PacketKind) => void
  setCompromised: (c: boolean) => void
  setSelectedNode: (n: NodeInfo | null) => void
  setSimulating: (s: boolean) => void
  setBehaviourScore: (n: number) => void
  pushFeed: (text: string, level: FeedEntry['level']) => void
  pushLog: (text: string, flagged?: boolean) => void
  pushTimeline: (n: number) => void
  reset: () => void
}

export const useSentinel = create<SentinelState>()((set) => ({
  status: 'Secure',
  score: 0,
  verdict: 'Safe',
  findings: [],
  inputText: '',
  selectedNode: null,
  packet: 'none',
  compromised: false,
  simulating: false,
  reducedMotion: typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  feed: [{ id: 0, time: now(), text: 'Sentinel online — guardrails active, Simulation Mode', level: 'safe' }],
  log: [{ id: 0, text: 'agent: ready — awaiting task', flagged: false }],
  timeline: [0],
  behaviourScore: 0,
  setInput: (text) => set({ inputText: text }),
  setScan: (score, verdict, findings) =>
    set((s) => ({
      score,
      verdict,
      findings,
      status: score >= 60 ? 'Under Attack' : score >= 30 ? 'Under Attack' : 'Secure',
      compromised: false,
      timeline: [...s.timeline, score].slice(-30),
    })),
  setStatus: (status) => set({ status }),
  setPacket: (packet) => set({ packet }),
  setCompromised: (compromised) => set({ compromised, status: compromised ? 'Compromised' : 'Secure' }),
  setSelectedNode: (selectedNode) => set({ selectedNode }),
  setSimulating: (simulating) => set({ simulating }),
  setBehaviourScore: (behaviourScore) => set({ behaviourScore }),
  pushFeed: (text, level) =>
    set((s) => ({ feed: [{ id: nextId++, time: now(), text, level }, ...s.feed].slice(0, 30) })),
  pushLog: (text, flagged = false) =>
    set((s) => ({ log: [...s.log, { id: nextId++, text, flagged }].slice(-60) })),
  pushTimeline: (n) => set((s) => ({ timeline: [...s.timeline, n].slice(-30) })),
  reset: () =>
    set({
      status: 'Secure',
      score: 0,
      verdict: 'Safe',
      findings: [],
      packet: 'none',
      compromised: false,
      simulating: false,
      behaviourScore: 0,
      timeline: [0],
      feed: [{ id: nextId++, time: now(), text: 'Sentinel reset — guardrails active', level: 'safe' }],
      log: [{ id: nextId++, text: 'agent: ready — awaiting task', flagged: false }],
    }),
}))
