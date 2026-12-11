import { useState } from 'react'

/** Design mockups for the Pro portal (beta), kept as plain HTML in web/public/pro. Fake data; nothing here talks to Pro. */
const SCREENS = [
  { id: 'product', label: 'PRODUCT PAGE', file: 'pro/product.html', note: 'Smart’s at-a-glance layout (flow graph, System Info, history chart, Components) on top, Pro’s own sections below.' },
  { id: 'settings', label: 'SETTINGS', file: 'pro/settings.html', note: 'Smart’s block order: battery settings at the top, time of use in the middle, registers at the bottom.' },
  { id: 'compare', label: 'COMPARE', file: 'pro/compare.html', note: 'The 72 Compare parameters in 9 category tabs, with tabs or list view and plotting. Solar is red, generator is yellow.' },
] as const

export default function ProPage() {
  const [id, setId] = useState<(typeof SCREENS)[number]['id']>('product')
  const screen = SCREENS.find((s) => s.id === id)!
  return (
    <section className="pro-page">
      <h1 className="pro-title">PRO</h1>
      <p className="pro-lead">Mockups for the Pro portal (beta), made to match what Smart does today. Demo values only, served by a small fake backend that runs inside the page (open the DEMO BACKEND button in a mockup to see each call). Reads work. Saving a setting or sending a command is refused with a 403, as in the beta. Nothing is connected to Pro or to a real system.</p>
      <div className="pro-tabs" role="tablist" aria-label="Pro mockups">
        {SCREENS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={s.id === id} className={`pro-tab ${s.id === id ? 'current' : ''}`} onClick={() => setId(s.id)}>
            {s.label}
          </button>
        ))}
        <a className="pro-open" href={screen.file} target="_blank" rel="noreferrer">
          OPEN FULL SIZE ›
        </a>
      </div>
      <p className="pro-note">{screen.note}</p>
      <iframe key={screen.id} className="pro-frame" title={`Pro mockup: ${screen.label}`} src={screen.file} />
    </section>
  )
}
