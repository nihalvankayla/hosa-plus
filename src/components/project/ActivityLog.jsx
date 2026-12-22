import { useRef, useState } from 'react'
import { call, chapterError } from '../../lib/chapterApi.js'
import { downloadCanvas, drawBars } from '../../lib/chartImage.js'

const month = (iso) => new Date(`${iso.slice(0, 7)}-15T12:00:00`).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
const add = (list, keyOf, valueOf) => Object.entries(list.reduce((sums, item) => ({ ...sums, [keyOf(item)]: (sums[keyOf(item)] || 0) + valueOf(item) }), {}))

export default function ActivityLog({ project, space, today, reload }) {
  const { log } = space
  const { types, typeName = 'Type', hours, example, proof, why } = project.log
  const [form, setForm] = useState({ date: today, title: '', kind: types[0], hours: '', people: '', note: '' })
  const [state, setState] = useState({})
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  async function run(name, args, done) {
    setState({ busy: true })
    try {
      await call(name, args)
      done?.()
      await reload()
      setState({})
    } catch (error) {
      console.error(error)
      setState({ error: chapterError(error) })
    }
  }
  const submit = (event) => {
    event.preventDefault()
    run('project_add_log', { log_date: form.date, log_title: form.title.trim(), log_category: form.kind, log_hours: Number(form.hours) || 0, log_people: Math.round(Number(form.people)) || 0, log_note: form.note },
      () => setForm((current) => ({ ...current, title: '', hours: '', people: '', note: '' })))
  }

  return (
    <>
      <div className="st-grid two">
        <section className="st-panel">
          <h3>Activity log</h3>
          {log.length === 0 && <p className="st-muted">{why}</p>}
          <ol className="wr-log">
            {log.map((entry) => (
              <li key={entry.id}>
                <time dateTime={entry.happened}>{new Date(`${entry.happened}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>
                <div><strong>{entry.title}</strong><small>{[entry.category, Number(entry.hours) > 0 && `${Number(entry.hours)} ${Number(entry.hours) === 1 ? 'hour' : 'hours'}`, entry.people > 0 && `${entry.people.toLocaleString()} ${entry.people === 1 ? 'person' : 'people'}`, `added by ${entry.by}`].filter(Boolean).join(' · ')}</small>{entry.note && <p>{entry.note}</p>}</div>
                <button type="button" className="st-link" disabled={state.busy} aria-label={`Delete ${entry.title}`} onClick={() => window.confirm(`Delete "${entry.title}"?`) && run('project_delete_log', { entry: entry.id })}>Delete</button>
              </li>
            ))}
          </ol>
        </section>
        <form className="st-panel" onSubmit={submit}>
          <h3>Log an activity</h3>
          <label className="st-label" htmlFor="wr-title">What did you do?</label>
          <input id="wr-title" className="st-input" maxLength={120} placeholder={example} value={form.title} onChange={set('title')} />
          <div className="bd-row">
            <label className="st-label">Date<input type="date" className="st-input" required value={form.date} onChange={set('date')} /></label>
            <label className="st-label">{typeName}<select className="st-input" value={form.kind} onChange={set('kind')}>{types.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
            {hours && <label className="st-label">Hours, all of you added up<input type="number" className="st-input" inputMode="decimal" min="0" max="2000" step="0.1" value={form.hours} onChange={set('hours')} /></label>}
            <label className="st-label">People reached<input type="number" className="st-input" inputMode="numeric" min="0" max="1000000" step="1" value={form.people} onChange={set('people')} /></label>
          </div>
          <label className="st-label" htmlFor="wr-note">Proof</label>
          <textarea id="wr-note" className="st-input" rows={2} maxLength={1000} placeholder={proof} value={form.note} onChange={set('note')} />
          {state.error && <p className="st-error" role="alert">{state.error}</p>}
          <button type="submit" className="btn btn-p" disabled={state.busy || !form.title.trim()}>{state.busy ? 'Saving...' : 'Add to log'}</button>
        </form>
      </div>
      {log.some((entry) => entry.people > 0) && <Impact log={log} hours={hours} />}
    </>
  )
}

function Impact({ log, hours }) {
  const canvas = useRef(null)
  const byKind = add(log, (item) => item.category || 'Other', (item) => item.people).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1])
  const byMonth = add(log, (item) => item.happened.slice(0, 7), (item) => item.people).sort((a, b) => a[0].localeCompare(b[0])).slice(-10)
  const total = byKind.reduce((sum, [, value]) => sum + value, 0)
  const mostKind = byKind[0][1]
  const mostMonth = Math.max(...byMonth.map(([, value]) => value))
  function save() {
    drawBars(canvas.current, { title: `${total.toLocaleString()} people reached`, note: `From ${log.length} logged activities. One person may be counted more than once.`, bars: byKind.map(([label, value]) => ({ label, values: [value], texts: [value.toLocaleString()] })) })
    downloadCanvas(canvas.current, 'People reached')
  }
  const time = log.reduce((sum, item) => sum + Number(item.hours), 0)
  return (
    <div className="st-grid two">
      <section className="st-panel">
        <div className="wr-facts pb-three"><div><strong>{total.toLocaleString()}</strong><span>people reached</span></div><div><strong>{log.length}</strong><span>activities</span></div>{hours && <div><strong>{time.toLocaleString()}</strong><span>hours</span></div>}</div>
        <div className="st-session-top"><h3>People reached</h3><button type="button" className="st-link" onClick={save}>Download chart</button></div>
        <ul className="wr-bars">{byKind.map(([label, value]) => <li key={label} title={`${label}: ${value.toLocaleString()} people`}><span>{label}</span><div><i style={{ width: `${Math.max(1, (value / mostKind) * 100)}%` }} /><b>{value.toLocaleString()}</b></div></li>)}</ul>
        <p className="st-muted">Someone who came to two events counts twice, so say &quot;reached&quot;, not &quot;different people&quot;.</p>
        <canvas ref={canvas} hidden />
      </section>
      <section className="st-panel">
        <h3>People reached by month</h3>
        <div className="ts-chart" role="img" aria-label={byMonth.map(([key, value]) => `${month(key)}: ${value}`).join(', ')}>{byMonth.map(([key, value]) => <div key={key} title={`${month(key)}: ${value.toLocaleString()} people`}><small>{value.toLocaleString()}</small><span style={{ height: `${Math.max(2, (value / (mostMonth || 1)) * 85)}%` }} /></div>)}</div>
        <div className="wr-months">{byMonth.map(([key]) => <span key={key}>{month(key)}</span>)}</div>
      </section>
    </div>
  )
}
