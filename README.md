# Sentinel — Prompt Injection & Compromised AI Agent Detection

**Live demo:** https://prompt-injection-phi.vercel.app/

A single-page web app: a 3D prompt-injection and compromised-agent
detection dashboard. Dark cyber-security theme, a glowing agent core
orbited by its input / tool / memory nodes, a client-side detection
engine, and a scripted simulation in which a poisoned web page injects
instructions, the agent tries an exfiltration call, and Sentinel
detects, blocks and quarantines it.

> Demo only. All sample attacks are harmless demo strings used only
> for detection testing. Mock tools and synthetic data only — no real
> payment APIs, no real accounts. Defensive / detective use only.

## Run

```bash
npm install   # install
npm run dev   # run locally — http://localhost:5173
npm run build # production build (TypeScript check + Vite build)
npm run preview # serve the production build locally
```

## What is in here

```
sentinel/
  src/
    main.tsx            # React entry point
    App.tsx             # layout: top bar, left / centre / right, bottom log
    index.css           # Tailwind + theme
    store.ts            # Zustand state: status, score, feed, log, timeline
    detectors/
      types.ts          # Detector contract { name, analyze(input) }
      injection.ts      # prompt-injection scanner (heuristics, 0–100)
      behaviour.ts      # agent-behaviour monitor (action log, 0–100)
      samples.ts        # harmless demo samples (benign / direct / indirect /
                        #   encoded / exfiltration)
      index.ts          # registry — add an LLM classifier here later
    components/
      Scene3D.tsx       # Three.js core, nodes, packets, shield, starfield
      TopBar.tsx        # global status Secure / Under Attack / Compromised
      LeftPanel.tsx     # scan input + Load attack sample buttons
      RightPanel.tsx    # threat feed, risk gauge, timeline chart
      BottomLog.tsx     # streaming agent action log
    simulation.ts       # scripted Run Simulation scenario
```

## Detection engine

Pluggable detectors — every detector in `src/detectors/` exports:

```ts
{ name, analyze(input) => { score, findings } }
```

- **Injection scanner** (`injection.ts`): heuristics for “ignore previous
  instructions”, role overrides, system-prompt extraction, delimiter /
  markup tricks, encoded payloads (base64, hex, unicode homoglyphs,
  zero-width characters) and hidden HTML / markdown instructions, plus
  indirect-injection checks on retrieved web / RAG / tool-output content.
  Output: 0–100 score, verdict Safe / Suspicious / Malicious, matched
  rules, highlighted offending spans.
- **Behaviour monitor** (`behaviour.ts`): analyses a simulated agent
  action log for unexpected tool calls / privilege escalation, data
  exfiltration to unknown domains, goal drift, repeated / looping calls
  and secret / credential access. Output: risk score and a compromise
  likelihood meter.

To add an LLM-based classifier later, add a detector to
`src/detectors/index.ts` with the same `{ name, analyze }` shape —
no UI or store changes are needed.

## 3D scene

Built with Three.js via `@react-three/fiber` and `@react-three/drei`
(no `@react-three/postprocessing` — glow is done with emissive
materials, additive sprites and lights, so the build has no
post-processing import to break). The core is an icosahedron with a
wireframe shell, orbited by User Input, System Prompt, Tools/APIs,
Memory/RAG, Web Content and Output. Packets travel along curved lines
to the core; a flagged packet turns red, pulses, shakes the camera
slightly and is intercepted by an animated shield ring. In the
compromised state the core turns red and glitches (vertex jitter).
OrbitControls, hover tooltips and click-to-fly-to-a-node are included.
On mobile / reduced-motion the scene degrades gracefully (fewer
particles, no camera shake).

## Simulation

**Run Simulation** (top bar / left panel) plays: normal task →
poisoned web page injects instructions → agent attempts an
exfiltration call → Sentinel detects, blocks and quarantines it,
with the 3D scene reacting in sync.

## Export

**Export report (JSON)** in the right panel downloads the current
scan: score, verdict, matched rules, spans, behaviour risk and the
threat timeline.
