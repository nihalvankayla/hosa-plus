import { useState } from 'react'
import { loadDeck } from '../../data/decks.js'
import { SQT1_EVENTS } from '../../data/events.js'
import { makeQuiz } from '../../lib/studyEngine.js'
import { PaperQuizzes } from '../study/PrintSheet.jsx'

// Paper quizzes for meetings without phones: one for each event that has members.
export default function QuizPack({ students }) {
  const count = (id) => students.filter((student) => student.event_id === id).length
  const events = SQT1_EVENTS.filter((event) => count(event.id))
  const [skipped, setSkipped] = useState(() => new Set())
  const [size, setSize] = useState(10)
  const [state, setState] = useState({})
  const chosen = events.filter((event) => !skipped.has(event.id))
  async function print() {
    setState({ busy: true })
    try {
      const quizzes = await Promise.all(chosen.map(async (event) => {
        const cards = await loadDeck(event)
        return { event, label: `${count(event.id)} ${count(event.id) === 1 ? 'member' : 'members'}`, questions: makeQuiz(cards, event.plan, size) }
      }))
      setState({ quizzes })
    } catch (error) {
      console.error(error)
      setState({ error: 'The quizzes did not load. Check your connection and try again.' })
    }
  }
  return (
    <section className="st-panel">
      {state.quizzes && <PaperQuizzes quizzes={state.quizzes} onDone={() => setState({})} />}
      <h3>Paper quizzes</h3>
      <p className="st-muted">Meeting without phones? Print a quiz for each event in your chapter. Answer keys come out last, on their own pages, and the questions change every time.</p>
      {events.length ? (
        <>
          <ul className="qp-list">{events.map((event) => <li key={event.id}><label><input type="checkbox" checked={!skipped.has(event.id)} onChange={() => setSkipped((current) => { const next = new Set(current); if (!next.delete(event.id)) next.add(event.id); return next })} /><span>{event.name}</span><small>{count(event.id)}</small></label></li>)}</ul>
          <label className="st-label">Questions in each<select className="st-input" value={size} onChange={(e) => setSize(Number(e.target.value))}>{[10, 20, 50].map((value) => <option key={value}>{value}</option>)}</select></label>
          {state.error && <p className="st-error" role="alert">{state.error}</p>}
          <button type="button" className="btn btn-p" disabled={state.busy || !chosen.length} onClick={print}>{state.busy ? 'Getting them ready...' : `Print ${chosen.length} ${chosen.length === 1 ? 'quiz' : 'quizzes'}`}</button>
        </>
      ) : <p>Quizzes appear here once members choose their events.</p>}
    </section>
  )
}
