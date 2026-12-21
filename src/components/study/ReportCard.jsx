import { useState } from 'react'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { reportCard } from '../../lib/chapter.js'

// Lets a student flag a card that looks wrong. Officers see the card and note, not who sent it.
export default function ReportCard({ card }) {
  const { event } = useStudy()
  const [state, setState] = useState('closed') // closed | open | sending | sent | failed
  const [note, setNote] = useState('')
  if (card.custom || !card.id.startsWith(`${event.id}:`)) return null
  if (state === 'sent') return <p className="st-muted" role="status">Thanks! An officer will look at it.</p>
  if (state === 'closed') return <button type="button" className="st-link st-report" onClick={() => setState('open')}>Report a mistake</button>

  async function send(submit) {
    submit.preventDefault()
    setState('sending')
    try {
      await reportCard(event.id, card, note)
      setState('sent')
    } catch (error) {
      console.error(error)
      setState('failed')
    }
  }

  return (
    <form className="st-report" onSubmit={send}>
      <label className="st-label" htmlFor={`report-${card.id}`}>What looks wrong?</label>
      <textarea id={`report-${card.id}`} className="st-input" rows={2} maxLength={500} required value={note} onChange={(e) => setNote(e.target.value)} />
      {state === 'failed' && <p className="st-error" role="alert">That didn&apos;t send. Check your connection and try again.</p>}
      <div className="st-actions">
        <button type="submit" className="btn btn-o" disabled={state === 'sending' || !note.trim()}>{state === 'sending' ? 'Sending...' : 'Send'}</button>
        <button type="button" className="st-link" onClick={() => setState('closed')}>Cancel</button>
      </div>
    </form>
  )
}
