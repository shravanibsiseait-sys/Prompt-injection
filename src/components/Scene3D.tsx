import { useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, Stars } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { NODES, useSentinel } from '../store'
import type { NodeInfo } from '../store'

// 3D scene: central glowing agent core (icosahedron + wireframe shell)
// orbited by six nodes. Packets travel along curved lines from a
// source node to the core. A flagged packet turns red, pulses, shakes
// the camera slightly and is intercepted by an animated shield ring
// before reaching the core. In the compromised state the core turns
// red and glitches (vertex jitter). Glow is emissive material +
// additive sprites/lights — no post-processing import, so the build
// cannot break on a bloom plugin.
// On mobile / reduced-motion: fewer particles, no camera shake.

const NODE_POSITIONS: Record<string, [number, number, number]> = {
  user: [-4.2, 1.2, 0.5],
  system: [-2.1, 2.2, -2.8],
  tools: [2.1, 2.2, -2.8],
  memory: [4.2, 1.2, 0.5],
  web: [2.6, -1.4, 2.2],
  output: [-2.6, -1.4, 2.2],
}

function statusColor(compromised: boolean, score: number): string {
  if (compromised) return '#ef4444'
  if (score >= 60) return '#ef4444'
  if (score >= 30) return '#f59e0b'
  return '#22d3ee'
}

function Core() {
  const ref = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Mesh>(null)
  const compromised = useSentinel((s) => s.compromised)
  const score = useSentinel((s) => s.score)
  const color = statusColor(compromised, score)
  useFrame((state, delta) => {
    if (!ref.current) return
    ref.current.rotation.y += delta * 0.25
    ref.current.rotation.x += delta * 0.08
    if (compromised) {
      // Glitch: small random vertex-scale jitter, no shader required.
      const t = state.clock.elapsedTime
      ref.current.position.x = Math.sin(t * 37) * 0.06
      ref.current.position.y = Math.cos(t * 43) * 0.05
      if (inner.current) inner.current.scale.setScalar(1 + Math.sin(t * 29) * 0.06)
    } else {
      ref.current.position.set(0, Math.sin(state.clock.elapsedTime * 0.8) * 0.08, 0)
      if (inner.current) inner.current.scale.setScalar(1)
    }
  })
  return (
    <group ref={ref}>
      <mesh ref={inner}>
        <icosahedronGeometry args={[1.2, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={compromised ? 2.2 : 1.4} flatShading />
      </mesh>
      <mesh scale={1.45}>
        <icosahedronGeometry args={[1.2, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.55} />
      </mesh>
      <pointLight color={color} intensity={18} distance={9} />
    </group>
  )
}

function NodeSphere({ node }: { node: NodeInfo }) {
  const [hovered, setHovered] = useState(false)
  const setSelectedNode = useSentinel((s) => s.setSelectedNode)
  const selected = useSentinel((s) => s.selectedNode?.id === node.id)
  const pos = NODE_POSITIONS[node.id] ?? [0, 0, 0]
  return (
    <group position={pos}>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          setSelectedNode(node)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = 'auto'
        }}
      >
        <sphereGeometry args={[0.32, 24, 24]} />
        <meshStandardMaterial color={selected ? '#f59e0b' : '#22d3ee'} emissive={selected ? '#f59e0b' : '#0e7490'} emissiveIntensity={hovered ? 2 : 1} />
      </mesh>
      <Html distanceFactor={9} position={[0, 0.55, 0]} center style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded bg-black/70 px-2 py-0.5 text-[10px] font-mono text-cyan-200 ring-1 ring-cyan-500/40">{node.label}</div>
      </Html>
      {hovered && (
        <Html distanceFactor={9} position={[0, -0.6, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="w-44 rounded bg-black/85 p-2 text-[11px] text-slate-200 ring-1 ring-cyan-500/40">{node.detail}</div>
        </Html>
      )}
    </group>
  )
}

function ConnectionLine({ nodeId, compromised }: { nodeId: string; compromised: boolean }) {
  // <line> collides with the SVG <line> intrinsic in TS, so build the
  // three.js Line object directly and render it as a primitive.
  const line = useMemo(() => {
    const p = new THREE.Vector3(...(NODE_POSITIONS[nodeId] ?? [0, 0, 0]))
    const mid = p.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.6, 0))
    const curve = new THREE.CatmullRomCurve3([p, mid, new THREE.Vector3(0, 0, 0)])
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32))
    const mat = new THREE.LineBasicMaterial({ color: '#155e75', transparent: true, opacity: 0.6 })
    return new THREE.Line(geo, mat)
  }, [nodeId])
  useEffect(() => {
    const mat = line.material as THREE.LineBasicMaterial
    mat.color.set(compromised ? '#ef4444' : '#155e75')
    mat.opacity = compromised ? 0.95 : 0.6
  }, [line, compromised])
  return <primitive object={line} />
}

function ConnectionLines() {
  const compromised = useSentinel((s) => s.compromised)
  return (
    <group>
      {NODES.map((n) => (
        <ConnectionLine key={n.id} nodeId={n.id} compromised={compromised} />
      ))}
    </group>
  )
}

function Packet() {
  const packet = useSentinel((s) => s.packet)
  const reduced = useSentinel((s) => s.reducedMotion)
  const ref = useRef<THREE.Mesh>(null)
  const t = useRef(0)
  const [intercepted, setIntercepted] = useState(false)
  const curve = useMemo(() => {
    const from = new THREE.Vector3(...(NODE_POSITIONS.web ?? [0, 0, 0]))
    const mid = from.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.8, 0))
    return new THREE.CatmullRomCurve3([from, mid, new THREE.Vector3(0, 0, 0)])
  }, [])
  useFrame((_, delta) => {
    if (packet === 'none' || !ref.current) return
    if (packet === 'injection' && t.current >= 0.68) {
      if (!intercepted) setIntercepted(true)
      return
    }
    t.current = Math.min(1, t.current + delta * (reduced ? 0.35 : 0.45))
    const p = curve.getPoint(t.current)
    ref.current.position.copy(p)
    const s = packet === 'injection' ? 0.22 + Math.sin(Date.now() / 90) * 0.06 : 0.16
    ref.current.scale.setScalar(s / 0.16)
    if (t.current >= 1) {
      t.current = 0
      setIntercepted(false)
    }
  })
  // Reset the flight when the packet kind changes.
  useEffect(() => {
    t.current = 0
    setIntercepted(false)
  }, [packet])
  if (packet === 'none') return null
  const color = packet === 'injection' ? '#ef4444' : '#22d3ee'
  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <pointLight color={color} intensity={6} distance={4} position={ref.current?.position ?? [0, 0, 0]} />
      {intercepted && <ShieldRing />}
    </group>
  )
}

function ShieldRing() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (!ref.current) return
    const t = (state.clock.elapsedTime % 1.2) / 1.2
    ref.current.scale.setScalar(1.4 + t * 1.6)
    const mat = ref.current.material as THREE.MeshBasicMaterial
    mat.opacity = 0.9 * (1 - t)
  })
  return (
    <mesh ref={ref} rotation={[Math.PI / 2.4, 0, 0]}>
      <torusGeometry args={[1, 0.05, 12, 48]} />
      <meshBasicMaterial color="#ef4444" transparent opacity={0.9} />
    </mesh>
  )
}

function CameraRig({ controlsRef }: { controlsRef: RefObject<OrbitControlsImpl> }) {
  const { camera } = useThree()
  const selectedNode = useSentinel((s) => s.selectedNode)
  const packet = useSentinel((s) => s.packet)
  const reduced = useSentinel((s) => s.reducedMotion)
  useFrame(() => {
    // Camera shake while an injection packet is in flight.
    if (packet === 'injection' && !reduced) {
      camera.position.x += (Math.random() - 0.5) * 0.03
      camera.position.y += (Math.random() - 0.5) * 0.03
    }
    // Fly the camera toward the selected node.
    if (selectedNode) {
      const p = new THREE.Vector3(...(NODE_POSITIONS[selectedNode.id] ?? [0, 0, 0]))
      const target = p.clone().multiplyScalar(1.6).add(new THREE.Vector3(0, 0.6, 0))
      camera.position.lerp(target, 0.04)
      controlsRef.current?.target.lerp(p, 0.06)
      controlsRef.current?.update()
    }
  })
  return null
}

export default function Scene3D() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const reduced = useSentinel((s) => s.reducedMotion)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
  const selectedNode = useSentinel((s) => s.selectedNode)
  const setSelectedNode = useSentinel((s) => s.setSelectedNode)
  return (
    <div className="relative h-full w-full">
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 2.2, 9.5], fov: 50 }} aria-label="Sentinel 3D agent core scene">
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={0.8} />
        <Stars radius={60} depth={40} count={isMobile || reduced ? 800 : 2500} factor={3} fade speed={0.6} />
        <gridHelper args={[22, 22, '#164e63', '#0f172a']} position={[0, -2.6, 0]} />
        <Core />
        <ConnectionLines />
        {NODES.map((n) => (
          <NodeSphere key={n.id} node={n} />
        ))}
        <Packet />
        <CameraRig controlsRef={controlsRef} />
        <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.08} minDistance={4} maxDistance={16} />
      </Canvas>
      {selectedNode && (
        <div className="absolute bottom-3 left-3 max-w-xs rounded-lg bg-black/80 p-3 ring-1 ring-amber-500/50">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-bold text-amber-300">{selectedNode.label}</p>
              <p className="mt-1 text-xs text-slate-300">{selectedNode.detail}</p>
            </div>
            <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-white" aria-label="Close node detail">
              ✕
            </button>
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/60 px-2 py-1 font-mono text-[10px] text-cyan-200/80">
        drag to orbit · scroll to zoom · click a node to inspect it
      </div>
    </div>
  )
}
