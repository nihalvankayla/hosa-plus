import { useEffect, useRef } from 'react'
import { downloadCanvas, drawBars } from '../../lib/chartImage.js'
import { EMPTY, savingsOf } from '../../lib/project.js'
import { SaveNote } from './shared.jsx'
import { useSection } from './useSection.js'

const money = (value) => `$${Math.round(value).toLocaleString()}`
const amount = (value) => Number(String(value).replace(/[$,\s]/g, '')) || 0

function Picture({ chart, name, children }) {
  const canvas = useRef(null)
  useEffect(() => { drawBars(canvas.current, chart) })
  return (
    <section className="st-panel">
      <canvas ref={canvas} className="wr-canvas" role="img" aria-label={`${chart.title}. ${chart.bars.map((bar) => `${bar.label}: ${bar.texts[0]}`).join('; ')}`} />
      {children}
      <div className="st-actions"><button type="button" className="btn btn-p" onClick={() => downloadCanvas(canvas.current, name)}>Download for your slide</button></div>
    </section>
  )
}

/* ── Medical Innovation: what the idea could save ── */
export function Savings({ space, patch }) {
  const [data, save, state] = useSection('savings', EMPTY.savings, space, patch)
  const set = (key) => (event) => save({ ...data, [key]: event.target.value })
  const result = savingsOf(data)
  const field = (key, label, hint, mark) => <label className="st-label">{label}<div className="pb-money">{mark === '$' && <i>$</i>}<input className="st-input" inputMode="decimal" maxLength={14} placeholder={hint} value={data[key]} onChange={set(key)} />{mark === '%' && <i>%</i>}</div></label>
  return (
    <div className="st-grid two">
      <section className="st-panel">
        <h3>How much could your idea save?</h3>
        <p className="st-muted">Two of your slides must show how the innovation lowers healthcare costs. Fill in four numbers you can back up.</p>
        {field('people', 'People with this problem each year', '20,000')}
        {field('reach', 'How many of them could use your idea', '5', '%')}
        {field('now', 'What care costs one person today', '400', '$')}
        {field('later', 'What it would cost with your idea', '150', '$')}
        <label className="st-label">Where these numbers come from<textarea className="st-input" rows={3} maxLength={1500} placeholder="CDC, 2025. Price list from our local clinic." value={data.source} onChange={set('source')} /></label>
        <SaveNote state={state} />
      </section>
      {result.ready ? (
        <div>
          <Picture name="Cost for one person" chart={{ title: result.each > 0 ? `${money(result.each)} saved for each person` : 'Cost for each person', note: 'Our estimate, using the sources on our reference slide.', bars: [['Today', result.now], ['With our idea', result.later]].map(([label, value]) => ({ label, values: [value], texts: [money(value)] })) }}>
            <div className="wr-facts"><div><strong>{result.helped.toLocaleString()}</strong><span>people helped a year</span></div><div><strong>{money(result.year)}</strong><span>saved a year</span></div></div>
          </Picture>
          <section className="st-panel"><h3>Be ready for these</h3><ul className="wr-warn">
            {result.each <= 0 && <li>Your idea costs more than care today. That can still win if you show it prevents something more expensive.</li>}
            {!data.source.trim() && <li>Add your sources. A judge&apos;s first question is &quot;Where did that number come from?&quot;</li>}
            <li>What does it cost to make one? What about training people to use it?</li><li>Why did you pick {data.reach || 'that'}% and not 50%?</li><li>Call it an estimate. Don&apos;t promise it.</li>
          </ul></section>
        </div>
      ) : <section className="st-panel"><p className="st-muted">Fill in the numbers and your chart appears here, ready for your slide.</p></section>}
    </div>
  )
}

/* ── Health Career Display: entry-level pay, compared ── */
export function Salary({ space, patch }) {
  const [data, save, state] = useSection('pay', EMPTY.pay, space, patch)
  const set = (index, part) => save({ ...data, rows: data.rows.map((row, at) => (at === index ? { ...row, ...part } : row)) })
  // An amount under $500 must be an hourly wage: 40 hours a week for 52 weeks.
  const yearly = (value) => (amount(value) > 0 && amount(value) < 500 ? amount(value) * 2080 : amount(value))
  const ready = data.rows.filter((row) => amount(row.amount))
  const career = data.career.trim() || 'this career'
  return (
    <div className="st-grid two">
      <section className="st-panel">
        <h3>Entry-level pay</h3>
        <p className="st-muted">Judges want entry-level pay, not the average for people with 20 years of experience. In the data, look for the 10th percentile. Type a yearly salary or an hourly wage.</p>
        <label className="st-label">Career<input className="st-input" maxLength={60} placeholder="Respiratory therapist" value={data.career} onChange={(e) => save({ ...data, career: e.target.value })} /></label>
        {data.rows.map((row, index) => (
          <div className="wr-pair" key={index}>
            <label className="st-label">{row.place}<div className="pb-money"><i>$</i><input className="st-input" inputMode="decimal" maxLength={12} value={row.amount} onChange={(e) => set(index, { amount: e.target.value })} /></div></label>
            {amount(row.amount) > 0 && amount(row.amount) < 500 && <p className="st-muted">Hourly, about {money(yearly(row.amount))} a year for full-time work.</p>}
            <label className="st-label">Source and year<input className="st-input" maxLength={200} placeholder="U.S. Bureau of Labor Statistics, 2025" value={row.source} onChange={(e) => set(index, { source: e.target.value })} /></label>
          </div>
        ))}
        <SaveNote state={state} />
        <p className="st-muted">Find numbers at the <a className="st-link" href="https://www.bls.gov/oes/current/oes_stru.htm" target="_blank" rel="noreferrer">Bureau of Labor Statistics</a> (state and national) and <a className="st-link" href="https://www.careeronestop.org/toolkit/wages/find-salary.aspx" target="_blank" rel="noreferrer">CareerOneStop</a> (your area).</p>
      </section>
      {ready.length > 0 ? (
        <Picture name={`Entry-level pay for ${career}`} chart={{ title: `Entry-level pay: ${career}`, note: ready.map((row) => row.source.trim()).filter(Boolean).join('; ') || 'Add your sources', bars: ready.map((row) => ({ label: row.place, values: [yearly(row.amount)], texts: [money(yearly(row.amount))] })) }}>
          {ready.some((row) => !row.source.trim()) && <p className="pb-warn">Add a source for every number. Judges check.</p>}
          <p className="st-muted">Put this on your board too. It&apos;s easier to read from three feet away than a paragraph.</p>
        </Picture>
      ) : <section className="st-panel"><p className="st-muted">Type your first number and your chart appears here, ready for your slide and board.</p></section>}
    </div>
  )
}
