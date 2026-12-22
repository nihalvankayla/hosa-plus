import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStudy } from '../contexts/StudyContext.jsx'
import { COMPETITION } from '../lib/competition.js'
import { readingState, saveBook } from '../lib/reading.js'

export default function Books() {
  const { event, stats, today, status, saveChecks } = useStudy()
  if (event.id !== 'medical-reading') return <Navigate to="/dashboard" replace />
  const saved = stats.checks.books?.done || []
  const state = readingState(saved, today)
  const update = (id, total, at) => saveChecks('books', saveBook(saved, id, total, at, today))
  return (
    <div id="v-books" className="view active st">
      <div className="ph"><div><div className="ph-eye">Medical Reading</div><h1 className="ph-title">Reading Tracker</h1><div className="ph-sub">All 50 questions come from these five books, 10 from each. Nothing else you do matters as much as reading them.</div></div></div>
      {status === 'loading' ? <p className="st-muted" role="status">Loading your books...</p> : (
        <>
          <section className="st-hero">
            {state.known ? <div><h2>{state.left ? `${state.goal} pages a day` : 'You finished every book you added'}</h2><p>{state.left ? `${state.left.toLocaleString()} pages left in ${state.known} ${state.known === 1 ? 'book' : 'books'}. This pace finishes with two weeks to review before ${COMPETITION.dateLabel}.${state.known < 5 ? ` Add the page counts for the other ${5 - state.known} to see your real pace.` : ''}` : 'Now quiz yourself on the small details: names, numbers, places, and dates.'}</p></div>
              : <div><h2>How many pages is your copy?</h2><p>Type the page count for each book below, and you&apos;ll get a daily goal that finishes them all in time.</p></div>}
            {state.known > 0 && <div className="st-hero-stat"><strong>{state.percent}%</strong><span>read</span></div>}
          </section>
          <div className="bk-list">{state.books.map((book) => <Book key={book.id} book={book} onSave={update} />)}</div>
          <Notes />
        </>
      )}
    </div>
  )
}

function Book({ book, onSave }) {
  const [total, setTotal] = useState(book.total || '')
  const [at, setAt] = useState(book.at || '')
  const change = (nextTotal, nextAt) => { if (Number(nextTotal) > 0) onSave(book.id, Number(nextTotal), Math.min(Number(nextTotal), Number(nextAt) || 0)) }
  return (
    <section className={`st-panel bk-book${book.done ? ' done' : ''}`}>
      <div><h3>{book.title}</h3><p className="st-muted">{book.author}</p></div>
      <label className="st-label">I&apos;m on page<input type="number" inputMode="numeric" min="0" max={book.total || undefined} className="st-input" disabled={!Number(total)} value={at} onChange={(event) => setAt(event.target.value)} onBlur={() => Number(at || 0) !== book.at && change(total, at)} /></label>
      <label className="st-label">Pages in my copy<input type="number" inputMode="numeric" min="1" max="2000" className="st-input" value={total} onChange={(event) => setTotal(event.target.value)} onBlur={() => Number(total) !== book.total && change(total, at)} /></label>
      <div className="bk-bar"><div className="pb-track"><i style={{ width: `${book.total ? (book.at / book.total) * 100 : 0}%` }} /></div><small>{book.done ? 'Finished' : book.total ? `${book.left} pages left` : 'Add your page count'}</small></div>
    </section>
  )
}

// Questions a student writes while reading become cards they're quizzed on.
function Notes() {
  const { customCards, saveCustomCards } = useStudy()
  const navigate = useNavigate()
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [note, setNote] = useState('')
  function add(event) {
    event.preventDefault()
    saveCustomCards([...customCards, { id: `custom-card-${crypto.randomUUID()}`, term: answer.trim(), definition: question.trim() }])
    setQuestion('')
    setAnswer('')
    setNote('Saved. It will come up in your study sessions.')
  }
  return (
    <form className="st-panel" onSubmit={add}>
      <h3>Write a question while you read</h3>
      <p className="st-muted">The test asks about small details. When something specific comes up, like a name, year, or number, turn it into a question. You&apos;ll be quizzed on it later.</p>
      <label className="st-label">Question<textarea className="st-input" rows={2} maxLength={400} value={question} onChange={(event) => setQuestion(event.target.value)} /></label>
      <label className="st-label">Answer<input className="st-input" maxLength={120} value={answer} onChange={(event) => setAnswer(event.target.value)} /></label>
      {note && <p className="pf-pass" role="status">{note}</p>}
      <div className="st-actions"><button type="submit" className="btn btn-p" disabled={!question.trim() || !answer.trim()}>Save question</button>{customCards.length > 0 && <button type="button" className="btn btn-o" onClick={() => navigate('/study?start=topic%3AMy%20Cards')}>Quiz me on my {customCards.length}</button>}</div>
    </form>
  )
}
