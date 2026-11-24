import { useEffect, useRef, useState } from 'react'
import { BATTERY_COLUMNS, MAX_BATTERIES, MAX_INVERTERS, describe, sizeOf, visibility } from './systemBuilder'
import { RUNTIME_URL, SCENE_URL } from './systemBuilderScene'

/** The small part of the Spline runtime this page uses. */
interface SceneObject {
  visible: boolean
}
interface SplineApp {
  load: (url: string) => Promise<void>
  findObjectByName: (name: string) => SceneObject | undefined
  dispose?: () => void
}

/** A number with minus and plus buttons, kept between 1 and its maximum. */
function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (delta: number) => void }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= 1} onClick={() => onChange(-1)}>
        &minus;
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(1)}>
        +
      </button>
    </div>
  )
}

/** The flat diagram: the inverters in a row and the batteries in a grid. It shows the size when the 3D scene is not available. */
function Diagram({ inverters, batteries }: { inverters: number; batteries: number }) {
  return (
    <div className="sys-diagram" role="img" aria-label={`Diagram of ${describe(inverters, batteries)}`}>
      <div className="sys-row">
        {Array.from({ length: inverters }, (_, i) => (
          <div key={i} className="sys-inv">
            Inverter {i + 1}
          </div>
        ))}
      </div>
      <div className="sys-grid" style={{ gridTemplateColumns: `repeat(${BATTERY_COLUMNS}, 1fr)` }}>
        {Array.from({ length: batteries }, (_, i) => (
          <div key={i} className="sys-bat">
            Battery {i + 1}
          </div>
        ))}
      </div>
    </div>
  )
}

/** The System builder page: pick how many inverters and batteries, and see the system. */
export default function SystemBuilder() {
  const [inverters, setInverters] = useState(1)
  const [batteries, setBatteries] = useState(1)
  const size = sizeOf(inverters, batteries)
  const canvas = useRef<HTMLCanvasElement>(null)
  const app = useRef<SplineApp | null>(null)
  const [state, setState] = useState<'off' | 'loading' | 'ready' | 'failed'>(SCENE_URL ? 'loading' : 'off')

  // Load the 3D scene once, only when this page is open and a scene address is set.
  useEffect(() => {
    if (!SCENE_URL || !canvas.current) return
    let gone = false
    const el = canvas.current
    ;(async () => {
      try {
        const mod = (await import(/* @vite-ignore */ RUNTIME_URL)) as { Application: new (c: HTMLCanvasElement) => SplineApp }
        const a = new mod.Application(el)
        await a.load(SCENE_URL)
        if (gone) {
          a.dispose?.()
          return
        }
        app.current = a
        setState('ready')
      } catch {
        if (!gone) setState('failed')
      }
    })()
    return () => {
      gone = true
      app.current?.dispose?.()
      app.current = null
    }
  }, [])

  // Show or hide the numbered parts whenever the size changes, and once the scene has loaded.
  useEffect(() => {
    if (state !== 'ready' || !app.current) return
    for (const p of visibility(size.inverters, size.batteries)) {
      const o = app.current.findObjectByName(p.name)
      if (o) o.visible = p.visible
    }
  }, [state, size.inverters, size.batteries])

  return (
    <div className="notes">
      <h1 className="qr-title">System builder</h1>
      <p className="lead">Pick how many inverters and batteries, from 1 x 1 up to {MAX_INVERTERS} x {MAX_BATTERIES}, and see the system change.</p>
      <div className="sys-controls">
        <Stepper label="Inverters" value={size.inverters} max={MAX_INVERTERS} onChange={(d) => setInverters((v) => sizeOf(v + d, 1).inverters)} />
        <Stepper label="Batteries" value={size.batteries} max={MAX_BATTERIES} onChange={(d) => setBatteries((v) => sizeOf(1, v + d).batteries)} />
      </div>
      <p className="sys-size">{describe(size.inverters, size.batteries)}</p>
      {SCENE_URL && <canvas ref={canvas} className="sys-canvas" hidden={state !== 'ready'} aria-label="3D view of the system" />}
      {state === 'loading' && <p className="lead">Loading the 3D view&hellip;</p>}
      {state === 'failed' && <p className="lead">The 3D view could not be loaded, so the flat diagram is shown instead.</p>}
      {state !== 'ready' && <Diagram inverters={size.inverters} batteries={size.batteries} />}
      {state === 'off' && <p className="sys-note">The 3D view is not connected yet. This diagram shows the size only. Part sizes and wiring are not shown until they are added from the manual.</p>}
    </div>
  )
}
