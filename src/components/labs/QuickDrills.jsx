import { useEffect, useState } from 'react'
import { drawOrder, makeAngle, makeCasualty, makeDraw, makeSpatter, TAGS } from '../../lib/labs/drills.js'
import { Done, Round, useRounds, Verdict } from './shared.jsx'

export function OrderOfDraw({ onFinish, onExit }) {
  const rounds = useRounds(6, () => makeDraw(), onFinish)
  if (rounds.finished) return <Done title="Order of Draw" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  return <Round title="Order of Draw" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}><Draw key={rounds.index} tubes={rounds.item} onNext={rounds.next} /></Round>
}
function Draw({ tubes, onNext }) {
  const [filled, setFilled] = useState([])
  const correct = drawOrder(tubes)
  const isDone = filled.length === tubes.length
  const right = isDone && filled.every((tube, index) => tube.id === correct[index].id)
  return (
    <>
      <h2 className="st-question">Tap the tubes in the order you would fill them</h2>
      <div className="lb-tubes">{tubes.map((tube) => { const at = filled.indexOf(tube); return <button type="button" key={tube.id} disabled={at >= 0} className={at >= 0 ? 'full' : ''} onClick={() => setFilled([...filled, tube])}><i style={{ background: tube.color }} /><b>{at >= 0 ? at + 1 : ''}</b><span>{tube.name}</span><small>{tube.use}</small></button> })}</div>
      {filled.length > 0 && !isDone && <button type="button" className="st-link" onClick={() => setFilled([])}>Start over</button>}
      {isDone && <Verdict right={right} onNext={() => onNext(right)}>The order is {correct.map((tube) => tube.name).join(', ')}. This keeps additives from carrying into the next tube.</Verdict>}
    </>
  )
}

export function Triage({ onFinish, onExit }) {
  const rounds = useRounds(12, () => makeCasualty(), onFinish)
  if (rounds.finished) return <Done title="Triage Rush" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  return <Round title="Triage Rush" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}><Casualty key={rounds.index} person={rounds.item} onNext={rounds.next} /></Round>
}
function Casualty({ person, onNext }) {
  const [tag, setTag] = useState(null)
  const [left, setLeft] = useState(15)
  useEffect(() => {
    if (tag) return undefined
    const tick = setTimeout(() => (left > 1 ? setLeft(left - 1) : setTag('late')), 1000)
    return () => clearTimeout(tick)
  }, [left, tag])
  const right = tag === person.tag
  return (
    <>
      <div className="lb-countdown"><span style={{ width: `${(left / 15) * 100}%` }} /></div>
      <h2 className="st-question">{person.note}</h2>
      {!person.walks && <dl className="lb-facts"><div><dt>Breathing</dt><dd>{person.breathing || 'None'}{person.breathing ? '/min' : ''}</dd></div><div><dt>Capillary refill</dt><dd>{person.breathing ? `${person.refill}s` : '–'}</dd></div><div><dt>Follows commands</dt><dd>{person.follows ? 'Yes' : 'No'}</dd></div></dl>}
      <div className="lb-tags">{TAGS.map(([id, label]) => <button type="button" key={id} className={id} disabled={Boolean(tag)} onClick={() => setTag(id)}>{label}</button>)}</div>
      {tag && <Verdict right={right} onNext={() => onNext(right)}>{tag === 'late' && 'Out of time. '}{person.why}</Verdict>}
    </>
  )
}

export function JointAngles({ onFinish, onExit }) {
  const rounds = useRounds(10, () => makeAngle(), onFinish)
  if (rounds.finished) return <Done title="Joint Angles" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  return <Round title="Joint Angles" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}><Angle key={rounds.index} joint={rounds.item} onNext={rounds.next} /></Round>
}
function Angle({ joint, onNext }) {
  const [guess, setGuess] = useState(45)
  const [checked, setChecked] = useState(false)
  const right = Math.abs(guess - joint.degrees) <= 10
  const turn = (degrees) => { const r = ((degrees - 90) * Math.PI) / 180; return [110 + 82 * Math.cos(r), 110 + 82 * Math.sin(r)] }
  const [x, y] = turn(joint.degrees)
  return (
    <>
      <h2 className="st-question">{joint.name}: how many degrees?</h2>
      <svg className="lb-joint" viewBox="0 0 220 220" role="img" aria-label="A joint bent to an angle"><line x1="110" y1="110" x2="110" y2="28" stroke="#9db4c4" strokeWidth="16" strokeLinecap="round" strokeDasharray="1 20" /><line x1="110" y1="110" x2="110" y2="196" stroke="#095786" strokeWidth="20" strokeLinecap="round" /><line x1="110" y1="110" x2={x} y2={y} stroke="#0d6fa8" strokeWidth="18" strokeLinecap="round" /><circle cx="110" cy="110" r="13" fill="#ae0000" /></svg>
      <p className="st-muted">The dotted line is 0 degrees. Estimate how far the limb has moved from it.</p>
      <label className="lb-slider"><input type="range" min="0" max="180" step="5" value={guess} disabled={checked} onChange={(e) => setGuess(Number(e.target.value))} /><strong>{guess}°</strong></label>
      {!checked && <button type="button" className="btn btn-p" onClick={() => setChecked(true)}>Check</button>}
      {checked && <Verdict right={right} onNext={() => onNext(right)}>It was <b>{joint.degrees}°</b>. The normal maximum for {joint.name.toLowerCase()} is about {joint.max}°.</Verdict>}
    </>
  )
}

export function Spatter({ onFinish, onExit }) {
  const rounds = useRounds(6, () => makeSpatter(), onFinish)
  if (rounds.finished) return <Done title="Spatter Angles" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  return <Round title="Spatter Angles" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}><Drop key={rounds.index} drop={rounds.item} onNext={rounds.next} /></Round>
}
function Drop({ drop, onNext }) {
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const right = Math.abs(Number(text) - drop.answer) <= 2
  return (
    <>
      <h2 className="st-question">At what angle did this drop hit?</h2>
      <svg className="lb-joint" viewBox="0 0 220 120" role="img" aria-label={`Bloodstain ${drop.width} mm wide and ${drop.length} mm long`}><ellipse cx="110" cy="60" rx="90" ry={(90 * drop.width) / drop.length} fill="#7a0b0b" transform="scale(1 .62) translate(0 37)" /></svg>
      <p className="st-big">Width {drop.width} mm · Length {drop.length} mm</p>
      <form className="lb-answer" onSubmit={(e) => { e.preventDefault(); setChecked(true) }}><input className="st-input" inputMode="decimal" autoFocus aria-label="Angle in degrees" disabled={checked} value={text} onChange={(e) => setText(e.target.value)} /><span>degrees</span>{!checked && <button type="submit" className="btn btn-p" disabled={!text}>Check</button>}</form>
      {checked && <Verdict right={right} onNext={() => onNext(right)}><ol className="lb-steps"><li>Width ÷ length = {drop.width} ÷ {drop.length} = {(drop.width / drop.length).toFixed(3)}</li><li>Inverse sine = about {drop.answer} degrees</li></ol></Verdict>}
    </>
  )
}
