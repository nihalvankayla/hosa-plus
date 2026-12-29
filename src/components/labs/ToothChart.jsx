import { useState } from 'react'
import { makeTooth, TEETH } from '../../lib/labs/teeth.js'
import { Choices, Done, Round, useRounds, Verdict } from './shared.jsx'

const SIDES = ['Upper teeth, patient’s right', 'Upper teeth, patient’s left', 'Lower teeth, patient’s left', 'Lower teeth, patient’s right']
// Drawn the way a dentist sees it, so the patient's right is on the left.
function placeOf({ number, back, place }) {
  const upper = number <= 16
  const turn = ((((number - 1) % 16) + 0.5) / 16) * Math.PI
  const r = place > 5 ? 15 : back ? 12.5 : 11
  return { r, x: 200 + (upper ? -1 : 1) * 152 * Math.cos(turn), y: upper ? 196 - 162 * Math.sin(turn) : 236 + 162 * Math.sin(turn) }
}
function Mouth({ onPick, lit, right, wrong, numbers }) {
  return (
    <svg className="tc-mouth" viewBox="0 0 400 432" role="group" aria-label="Tooth chart">
      <text x="200" y="150">Upper</text><text x="200" y="292">Lower</text>
      <text x="4" y="219" className="tc-side">Patient’s right</text><text x="396" y="219" className="tc-side end">Patient’s left</text>
      <line x1="200" y1="66" x2="200" y2="126" /><line x1="200" y1="306" x2="200" y2="366" />
      {TEETH.map((tooth) => {
        const { x, y, r } = placeOf(tooth)
        const state = tooth === right ? 'right' : tooth === wrong ? 'wrong' : tooth === lit ? 'lit' : ''
        const press = onPick && { role: 'button', tabIndex: 0, onClick: () => onPick(tooth), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(tooth) } } }
        return <g key={tooth.number} className={`tc-tooth ${state}`} aria-label={numbers ? `Tooth ${tooth.number}` : `${SIDES[tooth.quadrant]}, ${tooth.place} from the middle`} {...press}><rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={tooth.back ? 7 : 9} />{numbers && <text x={x} y={y + 4}>{tooth.number}</text>}</g>
      })}
    </svg>
  )
}

export default function ToothChart({ onFinish, onExit }) {
  const [quiz, setQuiz] = useState(false)
  const [tooth, setTooth] = useState(TEETH[2])
  if (quiz) return <Quiz onFinish={onFinish} onExit={onExit} />
  return (
    <div className="st-panel lb-round">
      <div className="st-session-top"><div className="ph-eye">Tooth Chart</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
      <h2>Tap a tooth to learn it</h2>
      <div className="tc-learn">
        <Mouth numbers lit={tooth} onPick={setTooth} />
        <div className="tc-card" role="status">
          <strong>Tooth {tooth.number}</strong>
          <p>{tooth.name[0].toUpperCase() + tooth.name.slice(1)}</p>
          <dl><div><dt>FDI number</dt><dd>{tooth.fdi}</dd></div><div><dt>Biting surface</dt><dd>{tooth.back ? 'Occlusal' : 'Incisal'}</dd></div><div><dt>Outer surface</dt><dd>{tooth.back ? 'Buccal' : 'Labial'}</dd></div></dl>
          <p className="st-muted">Universal numbers start at the patient’s upper right wisdom tooth, go across the top to 16, drop to 17, and come back along the bottom to 32.</p>
          <button type="button" className="btn btn-p" onClick={() => setQuiz(true)}>Quiz me</button>
        </div>
      </div>
    </div>
  )
}
function Quiz({ onFinish, onExit }) {
  const rounds = useRounds(12, () => makeTooth(), onFinish)
  if (rounds.finished) return <Done title="Tooth Chart" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  return <Round title="Tooth Chart" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}><Question key={rounds.index} item={rounds.item} onNext={rounds.next} /></Round>
}
function Question({ item, onNext }) {
  const [picked, setPicked] = useState(null)
  const answer = item.kind === 'find' ? item.target : item.answer
  const right = picked === answer
  const over = picked !== null
  return (
    <>
      <h2 className="st-question">{item.q}</h2>
      <div className="tc-ask">
        {(item.kind === 'find' || item.lit) && <Mouth numbers={over} lit={item.lit && !over ? item.target : null} right={over ? item.target : null} wrong={item.kind === 'find' && over && !right ? picked : null} onPick={item.kind === 'find' && !over ? setPicked : null} />}
        <div>
          {item.kind === 'choice' && <Choices options={item.options} answer={item.answer} picked={picked} onPick={setPicked} />}
          {over && <Verdict right={right} onNext={() => onNext(right)}>{item.kind === 'find' && !right && `You tapped tooth ${picked.number}. `}{item.why}</Verdict>}
        </div>
      </div>
    </>
  )
}
