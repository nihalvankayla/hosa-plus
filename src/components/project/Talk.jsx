import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { planFor } from '../../data/starters.js'
import { EMPTY, sumSeconds } from '../../lib/project.js'
import { shuffle } from '../../lib/studyEngine.js'
import { Drafts } from './Drafts.jsx'
import { CardPlayer } from './Player.jsx'
import { listTools, MoveButtons, SaveNote, TimeBar } from './shared.jsx'
import { StartPlan, Tip } from './Starter.jsx'
import { useSection } from './useSection.js'

export default function Talk({ event, project, space, patch }) {
  const { drafts, rubrics, skills, stats, saveDraft, recordRun, flush, status } = useStudy()
  const [data, save, state] = useSection('talk', EMPTY.talk, space, patch)
  const [playing, setPlaying] = useState(false)
  const { cards } = data
  const list = listTools(cards, (next) => save({ ...data, cards: next }))
  const limit = project.talk * 60
  const beats = planFor(event.id, 'talk')
  const usePlan = () => save({ ...data, cards: beats.map(([title, seconds]) => ({ id: crypto.randomUUID().slice(0, 8), beat: title, title, notes: '', who: '', seconds })) })
  const runs = stats.runs.filter((run) => run.skill === 'rehearse')
  const last = runs.at(-1)
  const questions = skills.find((skill) => skill.id.endsWith('questions'))?.prompts || []
  const spoken = drafts.filter((draft) => draft.minutes)

  function finished(seconds) {
    // Clicking through quickly isn't a rehearsal.
    if (seconds < limit * 0.5) return
    recordRun({ skill: 'rehearse', done: seconds <= limit ? 1 : 0, total: 1, seconds })
    flush()
  }
  return (
    <>
      {playing && <CardPlayer cards={cards} limit={limit} onDone={finished} onClose={() => setPlaying(false)} />}
      <section className="st-panel pb-head">
        <div><p className="st-muted">Judges allow notecards, even on a phone or tablet. Write key words, not sentences. Rehearsing times each card, so you find out exactly which part runs long.</p><TimeBar seconds={sumSeconds(cards)} limit={limit} label="planned" /></div>
        <div className="pb-go"><button type="button" className="btn btn-p" disabled={!cards.length} onClick={() => setPlaying(true)}>▶ Rehearse</button>{last && <small>Rehearsed {runs.length}x, last {Math.floor(last.seconds / 60)}:{String(last.seconds % 60).padStart(2, '0')}</small>}</div>
      </section>
      {!cards.length && <StartPlan beats={beats} word="card" onStart={usePlan} />}
      <ol className="pb-shots">
        {cards.map((card, index) => (
          <li key={card.id} className="st-panel">
            <b>{index + 1}</b>
            <div>
              <Tip beats={beats} beat={card.beat} />
              <label className="st-label">Point<input className="st-input" maxLength={80} value={card.title || ''} onChange={(e) => list.set(index, { title: e.target.value })} /></label>
              <label className="st-label">Key words<textarea className="st-input" rows={3} maxLength={600} value={card.notes || ''} onChange={(e) => list.set(index, { notes: e.target.value })} /></label>
              {event.team && <label className="st-label">Who speaks<input className="st-input" maxLength={40} value={card.who || ''} onChange={(e) => list.set(index, { who: e.target.value })} /></label>}
            </div>
            <div className="pb-side"><label>Seconds<input className="st-input" type="number" inputMode="numeric" min="0" max={limit} value={card.seconds} onChange={(e) => list.set(index, { seconds: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)) })} /></label>
              <MoveButtons index={index} count={cards.length} onMove={list.move} onRemove={list.remove} name={`card ${index + 1}`} /></div>
          </li>
        ))}
      </ol>
      <div className="st-actions"><button type="button" className={cards.length ? 'btn btn-o' : 'btn btn-p'} disabled={cards.length >= 30} onClick={() => list.add({ title: '', notes: '', who: '', seconds: 45 })}>Add a card</button></div>
      <SaveNote state={state} />
      {event.team && cards.some((card) => card.who) && <Share cards={cards} />}
      {questions.length > 0 && <QuickFire questions={questions} />}
      {spoken.length > 0 && (
        <details className="st-panel pj-guide pb-script">
          <summary>Write a full script (only you can see this)</summary>
          {status === 'loading' ? <p className="st-muted">Loading your saved work...</p>
            : <><Drafts event={event} drafts={spoken} rubrics={rubrics} saved={Object.fromEntries(spoken.map((draft) => [draft.id, stats.drafts[`${event.id}:${draft.id}`]]))} onSave={saveDraft} /><p className="st-muted">Then open the <Link className="st-link" to="/speech">Speech Coach</Link> to record it with a teleprompter.</p></>}
        </details>
      )}
    </>
  )
}

// Judges want every member to take an equal part.
function Share({ cards }) {
  const totals = {}
  cards.forEach((card) => { const who = card.who?.trim(); if (who) totals[who] = (totals[who] || 0) + (Number(card.seconds) || 0) })
  const list = Object.entries(totals).sort((a, b) => b[1] - a[1])
  if (list.length < 2) return null
  const uneven = list[0][1] > list.at(-1)[1] * 1.8
  return (
    <section className="st-panel">
      <h3>Who talks how long</h3>
      <ul className="wr-bars">{list.map(([who, seconds]) => <li key={who}><span>{who}</span><div><i style={{ width: `${Math.max(1, (seconds / list[0][1]) * 100)}%` }} /><b>{seconds}s</b></div></li>)}</ul>
      <p className={uneven ? 'pb-warn' : 'st-muted'}>{uneven ? `${list[0][0]} talks much more than ${list.at(-1)[0]}. Judges score teamwork, so even it out.` : 'Nicely balanced. Judges score teamwork.'}</p>
    </section>
  )
}

function QuickFire({ questions }) {
  const [order, setOrder] = useState(null)
  const [at, setAt] = useState(0)
  const [tip, setTip] = useState(false)
  if (!order) return <section className="st-panel pb-head"><div><h3>Judge questions</h3><p className="st-muted">{questions.length} questions a judge could ask about your project. Answer out loud in under a minute, then check the tip.</p></div><button type="button" className="btn btn-o" onClick={() => setOrder(shuffle(questions))}>Ask me</button></section>
  const question = order[at % order.length]
  return (
    <section className="st-panel">
      <h3>Judge questions</h3>
      <p className="st-big">{question.q}</p>
      {tip && <p className="st-answer">{question.a}</p>}
      <div className="st-actions">{!tip && <button type="button" className="btn btn-p" onClick={() => setTip(true)}>I answered. Show the tip</button>}<button type="button" className="btn btn-o" onClick={() => { setTip(false); setAt(at + 1) }}>Next question</button></div>
    </section>
  )
}
