import { useEffect, useRef, useState } from 'react'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { makeQuestion, shuffle } from '../../lib/studyEngine.js'
import { clock } from '../../lib/clock.js'
import { Done } from './shared.jsx'

/* ── Link Up: 16 terms from your event, 4 hidden groups ── */
function dealGroups(cards) {
  const topics = new Map()
  cards.filter((card) => card.kind === 'term' && card.term.length <= 34 && !card.custom).forEach((card) => topics.set(card.topic, [...(topics.get(card.topic) || []), card]))
  const byTopic = [...topics].filter(([, list]) => list.length >= 4)
  return shuffle(byTopic).slice(0, 4).map(([topic, list]) => ({ topic, terms: shuffle(list).slice(0, 4) }))
}
export function LinkUp({ onFinish, onExit }) {
  const { cards } = useStudy()
  const [groups, setGroups] = useState(() => dealGroups(cards))
  const [tiles, setTiles] = useState(() => shuffle(groups.flatMap((group) => group.terms)))
  const [picked, setPicked] = useState([])
  const [found, setFound] = useState([])
  const [lives, setLives] = useState(4)
  const [note, setNote] = useState('')
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const over = !lives || found.length === groups.length

  function restart() {
    const fresh = dealGroups(cards)
    setGroups(fresh)
    setTiles(shuffle(fresh.flatMap((group) => group.terms)))
    setPicked([]); setFound([]); setLives(4); setNote(''); setStartedAt(Date.now())
  }
  function guess() {
    const counts = groups.map((group) => picked.filter((card) => group.terms.includes(card)).length)
    const best = Math.max(...counts)
    if (best === 4) {
      const group = groups[counts.indexOf(4)]
      const all = [...found, group]
      setFound(all)
      setTiles(tiles.filter((card) => !group.terms.includes(card)))
      setPicked([])
      setNote('')
      if (all.length === groups.length) onFinish(all.length, groups.length, Math.round((Date.now() - startedAt) / 1000))
      return
    }
    setLives(lives - 1)
    setNote(best === 3 ? 'One away!' : 'Not a group.')
    if (lives === 1) onFinish(found.length, groups.length, Math.round((Date.now() - startedAt) / 1000))
  }
  if (groups.length < 3) return <div className="st-panel lb-round"><p>Your event doesn&apos;t have enough topics for this game yet.</p><button type="button" className="btn btn-p" onClick={onExit}>Back</button></div>
  return (
    <div className="st-panel lb-round">
      <div className="st-session-top"><div className="ph-eye">Link Up</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
      <h2>Find four terms that belong together</h2>
      {found.map((group, index) => <div key={group.topic} className={`lb-found c${index}`}><strong>{group.topic}</strong>{group.terms.map((card) => card.term).join(', ')}</div>)}
      {!over && <div className="lb-link">{tiles.map((card) => <button type="button" key={card.id} aria-pressed={picked.includes(card)} onClick={() => setPicked(picked.includes(card) ? picked.filter((own) => own !== card) : picked.length < 4 ? [...picked, card] : picked)}>{card.term}</button>)}</div>}
      {!over && <p role="status">{note} Tries left: {'●'.repeat(lives)}{'○'.repeat(4 - lives)}</p>}
      {!over && <div className="st-actions"><button type="button" className="btn btn-p" disabled={picked.length !== 4} onClick={guess}>Link them</button><button type="button" className="btn btn-o" onClick={() => setTiles(shuffle(tiles))}>Shuffle</button><button type="button" className="st-link" onClick={() => setPicked([])}>Clear</button></div>}
      {over && <><h3>{found.length === groups.length ? 'You linked them all!' : 'Out of tries. Here are the groups:'}</h3>{groups.filter((group) => !found.includes(group)).map((group) => <div key={group.topic} className="lb-found"><strong>{group.topic}</strong>{group.terms.map((card) => card.term).join(', ')}</div>)}<div className="st-actions"><button type="button" className="btn btn-p" onClick={restart}>New board</button><button type="button" className="btn btn-o" onClick={onExit}>Done</button></div></>}
    </div>
  )
}

/* ── Code Blue: answer fast enough to keep the heart beating ── */
const START = 45
export function CodeBlue({ onFinish, onExit }) {
  const { cards, recordAnswer } = useStudy()
  const [run, setRun] = useState(null) // { deck, index, right, best, streak, end, question }
  const [now, setNow] = useState(0)
  const [flash, setFlash] = useState('')
  const state = useRef(null)
  useEffect(() => { state.current = run })
  const left = run ? Math.max(0, Math.ceil((run.end - now) / 1000)) : START
  const over = run && left <= 0 && now > 0

  useEffect(() => {
    if (!run || run.saved) return undefined
    const tick = setInterval(() => {
      setNow(Date.now())
      const current = state.current
      if (current && !current.saved && Date.now() >= current.end) {
        setRun({ ...current, saved: true })
        if (current.index) onFinish(current.right, current.index, Math.round((Date.now() - current.from) / 1000))
      }
    }, 200)
    return () => clearInterval(tick)
  }, [onFinish, run])

  function begin() {
    const deck = shuffle(cards)
    const from = Date.now()
    setNow(from)
    setRun({ deck, index: 0, right: 0, streak: 0, best: 0, from, end: from + START * 1000, question: makeQuestion(deck[0], cards), saved: false })
  }
  function answer(option) {
    const card = run.deck[run.index % run.deck.length]
    const right = option === run.question.answer
    recordAnswer(card, right ? 'correct' : 'wrong')
    const streak = right ? run.streak + 1 : 0
    // Right answers buy time, and streaks buy more. Misses cost time.
    const change = right ? 3000 + Math.min(3, Math.floor(streak / 3)) * 1000 : -5000
    const index = run.index + 1
    setFlash(right ? 'good' : `It was: ${run.question.answer}`)
    setTimeout(() => setFlash(''), right ? 250 : 1400)
    setRun({ ...run, index, right: run.right + (right ? 1 : 0), streak, best: Math.max(run.best, streak), end: Math.min(run.end + change, now + 60000), question: makeQuestion(run.deck[index % run.deck.length], cards) })
  }

  if (!run) return <div className="st-panel lb-round"><div className="st-session-top"><div className="ph-eye">Code Blue</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div><h2>Keep the heart beating</h2><p className="st-muted">You have {START} seconds. Right answers add time and wrong ones take it away. Build a streak to earn more. Every answer counts toward your real progress.</p><button type="button" className="btn btn-p" onClick={begin}>Start</button></div>
  if (over) return <Done title="Code Blue" done={run.right} note={`right answers in ${clock(Math.round((run.end - run.from) / 1000))} · best streak ${run.best}`} onAgain={begin} onExit={onExit} />
  return (
    <div className={`lb-code ${left <= 10 ? 'low' : ''} ${flash === 'good' ? 'good' : ''}`}>
      <div className="lb-codetop"><strong role="timer">{left}</strong><Beat fast={left <= 10} /><span>{run.right} right{run.streak >= 3 ? ` · ${run.streak} in a row` : ''}</span></div>
      <h2>{run.question.prompt}</h2>
      <div className="lb-choices">{run.question.options.map((option) => <button type="button" key={option} onClick={() => answer(option)}>{option}</button>)}</div>
      <p role="status">{flash && flash !== 'good' ? flash : '\u00a0'}</p>
      <button type="button" className="st-link" onClick={onExit}>Quit</button>
    </div>
  )
}
function Beat({ fast }) {
  return <svg className={`lb-ecg${fast ? ' fast' : ''}`} viewBox="0 0 300 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 28h40l6-6 6 6h10l4 8 7-32 7 42 5-18h15l8-8 8 8h34l6-6 6 6h10l4 8 7-32 7 42 5-18h15l8-8 8 8h54" fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>
}
