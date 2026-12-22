import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { clock } from '../../lib/clock.js'

// Covers the whole screen, above the menu.
const Stage = ({ label, tone = '', children }) => createPortal(<div className={`pb-stage${tone}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div>, document.body)

// Plays a storyboard in real time, so a team can feel the pace before filming.
export function StoryPlayer({ shots, onClose }) {
  const total = shots.reduce((sum, shot) => sum + (Number(shot.seconds) || 0), 0)
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [voice, setVoice] = useState(false)
  const spoken = useRef(-1)
  let left = at
  let index = 0
  while (index < shots.length - 1 && left >= (Number(shots[index].seconds) || 0)) { left -= Number(shots[index].seconds) || 0; index += 1 }
  const shot = shots[index]
  const over = at >= total

  useEffect(() => {
    if (!playing || over) return undefined
    let last = performance.now()
    const timer = setInterval(() => { const now = performance.now(); const gone = (now - last) / 1000; last = now; setAt((current) => Math.min(total, current + gone)) }, 100)
    return () => clearInterval(timer)
  }, [over, playing, total])
  useEffect(() => {
    if (!voice || !playing || over || spoken.current === index || !('speechSynthesis' in window)) return
    spoken.current = index
    window.speechSynthesis.cancel()
    if (shot.say) window.speechSynthesis.speak(new SpeechSynthesisUtterance(shot.say))
  }, [index, over, playing, shot, voice])
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  return (
    <Stage label="Storyboard playback">
      <div className="pb-stagetop"><span>Shot {index + 1} of {shots.length}</span><strong role="timer">{clock(Math.floor(at))} / {clock(total)}</strong><button type="button" onClick={onClose}>Close</button></div>
      <div className="pb-shot" key={index}><p>{shot.see || '(What do we see?)'}</p>{shot.say && <blockquote>{shot.say}</blockquote>}</div>
      <div className="pb-parts" aria-hidden="true">{shots.map((item, i) => <i key={item.id || i} style={{ flexGrow: Number(item.seconds) || 0.1 }}><b style={{ width: `${i < index || over ? 100 : i === index ? (left / (Number(item.seconds) || 1)) * 100 : 0}%` }} /></i>)}</div>
      <div className="pb-stagebtns">
        <button type="button" onClick={() => { if (over) { spoken.current = -1; setAt(0); setPlaying(true) } else setPlaying(!playing) }}>{over ? 'Play again' : playing ? 'Pause' : 'Play'}</button>
        {'speechSynthesis' in window && <button type="button" aria-pressed={voice} onClick={() => { spoken.current = -1; setVoice(!voice); window.speechSynthesis.cancel() }}>{voice ? 'Voice on' : 'Read the words aloud'}</button>}
      </div>
    </Stage>
  )
}

// Shows one notecard at a time and measures how long you really spend on each.
export function CardPlayer({ cards, limit, onDone, onClose }) {
  const [index, setIndex] = useState(0)
  const [used, setUsed] = useState(() => cards.map(() => 0))
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const at = useRef(0)
  useEffect(() => { at.current = index }, [index])
  useEffect(() => {
    if (!running) return undefined
    let last = performance.now()
    const timer = setInterval(() => { const now = performance.now(); const gone = (now - last) / 1000; last = now; setUsed((list) => list.map((value, i) => (i === at.current ? value + gone : value))) }, 200)
    return () => clearInterval(timer)
  }, [running])
  const total = used.reduce((sum, value) => sum + value, 0)
  const left = limit - total
  const card = cards[index]
  const planned = Number(card.seconds) || 0

  function next() {
    if (index < cards.length - 1) { setIndex(index + 1); return }
    setRunning(false)
    setFinished(true)
    onDone(Math.round(total))
  }

  if (finished) {
    const diff = used.map((value, i) => Math.round(value - (Number(cards[i].seconds) || 0)))
    return (
      <Stage label="Rehearsal result">
        <div className="pb-result">
          <small>{total > limit ? 'Judges would have stopped you' : 'You finished in time'}</small>
          <h2>{clock(Math.round(total))}</h2>
          <p>{total > limit ? `${Math.round(total - limit)} seconds over the limit. Cut the cards that ran longest.` : `${clock(Math.round(left))} to spare.${total < limit * 0.5 ? ' Under half the time, so this one doesn\'t count as a rehearsal.' : left > limit * 0.2 ? ' You have room for a stronger example.' : ''}`}</p>
          <ul>{cards.map((item, i) => <li key={item.id || i}><span>{item.title || `Card ${i + 1}`}</span><b>{Math.round(used[i])}s</b><em className={diff[i] > 5 ? 'long' : ''}>{Math.abs(diff[i]) <= 5 ? 'on plan' : diff[i] > 0 ? `${diff[i]}s longer than planned` : `${-diff[i]}s shorter`}</em></li>)}</ul>
          <div className="pb-stagebtns"><button type="button" onClick={onClose}>Done</button></div>
        </div>
      </Stage>
    )
  }
  return (
    <Stage label="Rehearse with notecards" tone={left <= 0 ? ' over' : left <= 60 && running ? ' soon' : ''}>
      <div className="pb-stagetop"><span>Card {index + 1} of {cards.length}{card.who ? ` · ${card.who}` : ''}</span><strong role="timer">{left < 0 ? '+' : ''}{clock(Math.abs(Math.round(left)))}{running && left <= 60 && left > 0 ? ' · 1 minute card' : ''}</strong><button type="button" onClick={onClose}>Close</button></div>
      <button type="button" className="pb-card" onClick={() => (running ? next() : setRunning(true))}>
        <strong>{card.title || `Card ${index + 1}`}</strong>
        <p>{card.notes}</p>
        <span>{running ? (index < cards.length - 1 ? 'Tap for the next card' : 'Tap to finish') : 'Tap to start talking'}</span>
      </button>
      <div className="pb-track"><i className={used[index] > planned ? 'late' : ''} style={{ width: `${planned ? Math.min(100, (used[index] / planned) * 100) : 0}%` }} /></div>
    </Stage>
  )
}
