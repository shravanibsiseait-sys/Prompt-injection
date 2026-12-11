// Detector registry. The UI and store call detectors through this
// list only. To add an LLM-based classifier later, export a detector
// with the same { name, analyze } shape and add it here — no UI or
// store changes are needed.
import { behaviourDetector } from './behaviour'
import { injectionDetector } from './injection'

export { analyseBehaviour, behaviourDetector } from './behaviour'
export type { AgentAction, BehaviourInput } from './behaviour'
export { scanInjection, scanRetrievedContent, injectionDetector } from './injection'
export { SAMPLES } from './samples'
export type { Sample } from './samples'
export type { Analysis, Detector, Finding, Verdict } from './types'
export { verdictFor } from './types'

export const detectors = [injectionDetector, behaviourDetector]
