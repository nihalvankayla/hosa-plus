import { useState } from 'react'
import { distance, LADDER, makeGel, makeTransfer, PIPETTES, windowDigits } from '../../lib/labs/gel.js'
import { Choices, Done, Round, useRounds, Verdict } from './shared.jsx'

const make = (index) => (index % 2 ? { type: 'gel', gel: makeGel() } : { type: 'pipette', job: makeTransfer() })

export default function BiotechBench({ onFinish, onExit }) {
  const rounds = useRounds(10, make, onFinish)
  if (rounds.finished) return <Done title="Biotech Bench" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  return (
    <Round title="Biotech Bench" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}>
      {rounds.item.type === 'gel' ? <Gel key={rounds.index} gel={rounds.item.gel} onNext={rounds.next} /> : <Pipette key={rounds.index} job={rounds.item.job} onNext={rounds.next} />}
    </Round>
  )
}

function Gel({ gel, onNext }) {
  const [picked, setPicked] = useState(null)
  const right = picked === gel.answer
  return (
    <>
      <h2 className="st-question">{gel.q}</h2>
      <div className="lb-gel" role="img" aria-label={`Gel with ${gel.lanes.length} lanes. ${gel.lanes.map((lane, i) => `${gel.labels?.[i] || `Lane ${i + 1}`}: ${lane.length} ${lane.length === 1 ? 'band' : 'bands'}`).join('. ')}`}>
        <span className="pole top">− wells</span><span className="pole bottom">+</span>
        <Lane label="Std" sizes={LADDER} faint />
        {gel.lanes.map((sizes, index) => <Lane key={index} label={gel.labels?.[index] || index + 1} sizes={sizes} />)}
        <div className="lb-scale">{LADDER.map((size) => <small key={size} style={{ top: `${distance(size)}%` }}>{size.toLocaleString()}</small>)}</div>
      </div>
      <Choices options={gel.options} answer={gel.answer} picked={picked} onPick={setPicked} show={gel.show} />
      {picked !== null && <Verdict right={right} onNext={() => onNext(right)}>{gel.why}</Verdict>}
    </>
  )
}
function Lane({ label, sizes, faint }) {
  return <div className={`lb-lane${faint ? ' faint' : ''}`}><b>{label}</b><div>{sizes.map((size, index) => <i key={index} style={{ top: `${distance(size)}%` }} />)}</div></div>
}

function Pipette({ job, onNext }) {
  const [tool, setTool] = useState(null)
  const [digits, setDigits] = useState([0, 0, 0])
  const [checked, setChecked] = useState(false)
  const want = windowDigits(job.tool, job.volume)
  const right = tool === job.tool && digits.join('') === want
  const turn = (place, by) => setDigits((current) => current.map((digit, index) => (index === place ? (digit + by + 10) % 10 : digit)))
  return (
    <>
      <h2 className="st-question">Set up to transfer {job.volume} µL.</h2>
      <p className="st-muted">Choose the pipette, then dial its window.</p>
      <div className="lb-choices three">{PIPETTES.map(({ name, min, max }) => <button type="button" key={name} disabled={checked} aria-pressed={tool === name} onClick={() => setTool(name)}><b>{name}</b><small>{min} to {max} µL</small></button>)}</div>
      <div className="lb-dial" aria-label="Volume window">
        {digits.map((digit, place) => (
          <div key={place}><button type="button" aria-label={`Digit ${place + 1} up`} disabled={checked} onClick={() => turn(place, 1)}>▲</button><strong className={(tool === 'P20' && place === 2) || (tool === 'P1000' && place === 0) ? 'red' : ''}>{digit}</strong><button type="button" aria-label={`Digit ${place + 1} down`} disabled={checked} onClick={() => turn(place, -1)}>▼</button></div>
        ))}
      </div>
      {!checked && <button type="button" className="btn btn-p" disabled={!tool} onClick={() => setChecked(true)}>Check</button>}
      {checked && <Verdict right={right} onNext={() => onNext(right)}>{right ? '' : `Use the ${job.tool} and set the window to ${want.split('').join(' ')}. `}{job.tool === 'P20' ? 'On a P20, the last digit is tenths.' : job.tool === 'P200' ? 'A P200 reads straight across in µL.' : 'On a P1000, the first digit is thousands, so 500 µL reads 0 5 0.'}</Verdict>}
    </>
  )
}
