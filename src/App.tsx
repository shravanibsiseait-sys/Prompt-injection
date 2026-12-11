import Scene3D from './components/Scene3D'
import TopBar from './components/TopBar'
import LeftPanel from './components/LeftPanel'
import RightPanel from './components/RightPanel'
import BottomLog from './components/BottomLog'

// Sentinel layout: top status bar, left scan panel, centre 3D scene,
// right threat feed / gauge / timeline, bottom streaming action log.
// On mobile the panels stack below the scene.
export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-[#05070a] text-slate-100">
      <TopBar />
      <main className="grid flex-1 gap-3 p-3 lg:grid-cols-[320px_1fr_340px] lg:grid-rows-[minmax(420px,1fr)_auto]">
        <div className="order-2 lg:order-1">
          <LeftPanel />
        </div>
        <div className="order-1 min-h-[340px] overflow-hidden rounded-xl bg-[#05070a] ring-1 ring-cyan-500/20 lg:order-2 lg:min-h-0">
          <Scene3D />
        </div>
        <div className="order-3">
          <RightPanel />
        </div>
        <div className="order-4 lg:col-span-3">
          <BottomLog />
        </div>
      </main>
      <footer className="px-4 pb-3 font-mono text-[10px] text-slate-500">
        Sentinel — demo only. Mock tools, synthetic data, harmless sample strings. No real payment APIs. Simulation Mode.
      </footer>
    </div>
  )
}
