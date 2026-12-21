import { useCallback, useEffect, useState } from 'react'
import { SQT1_EVENTS } from '../../data/events.js'
import { clearReports, loadReports } from '../../lib/chapter.js'

export default function Reports() {
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => loadReports().then((found) => { setReports(found); setError('') })
    .catch((problem) => { console.error(problem); setError('The reports did not load. Check your connection and try again.') }), [])
  useEffect(() => { load() }, [load])

  async function clear(cardId) {
    if (!window.confirm('Clear the reports for this card? Do this once it is fixed or you have checked it is right.')) return
    try {
      await clearReports(cardId)
      load()
    } catch (problem) {
      console.error(problem)
      setError('That did not save. Please try again.')
    }
  }

  // Several students may flag the same card.
  const cards = new Map()
  reports?.forEach((report) => cards.set(report.card_id, [...(cards.get(report.card_id) || []), report]))

  return (
    <section className="st-panel">
      <h3>Reported cards</h3>
      <p className="st-muted">Students flag cards that look wrong. Check each one against the official guidelines or a textbook, then pass real mistakes to whoever updates the app.</p>
      {error && <p className="st-error" role="alert">{error} <button type="button" className="st-link" onClick={load}>Reload</button></p>}
      {!reports && !error && <p className="st-muted">Loading...</p>}
      {reports && !reports.length && <p className="st-muted">No reports. Nice!</p>}
      <ul className="bd-list">
        {[...cards].map(([id, list]) => (
          <li key={id}>
            <small>{SQT1_EVENTS.find((event) => event.id === list[0].event_id)?.name || list[0].event_id} · {list.length} {list.length === 1 ? 'report' : 'reports'}</small>
            <p><strong>{list[0].card_text}</strong></p>
            {list.map((report) => <p key={report.id}>“{report.note}”</p>)}
            <div><button type="button" className="st-link" onClick={() => clear(id)}>Clear</button></div>
          </li>
        ))}
      </ul>
    </section>
  )
}
