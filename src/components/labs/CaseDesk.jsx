import { useState } from 'react'
import { checkNumber } from '../../lib/labs/desk.js'
import { DAILY, makeDietSet } from '../../lib/labs/diet.js'
import { makeGapSet } from '../../lib/labs/gaps.js'
import { makeGrowthSet } from '../../lib/labs/growth.js'
import { makeManagerSet } from '../../lib/labs/manager.js'
import { makeMindSet } from '../../lib/labs/mind.js'
import { makeRecordSet } from '../../lib/labs/records.js'
import { makeRulingSet } from '../../lib/labs/rulings.js'
import { Choices, Done, Round, Verdict } from './shared.jsx'

// Ten mixed cases at a time. The cases themselves come from src/lib/labs.
function Desk({ title, makeSet, onFinish, onExit }) {
  const fresh = () => ({ set: makeSet(), index: 0, missed: [], startedAt: Date.now() })
  const [run, setRun] = useState(fresh)
  const total = run.set.length
  const right = run.index - run.missed.length
  function next(item, wasRight) {
    const index = run.index + 1
    const missed = wasRight ? run.missed : [...run.missed, item]
    if (index === total) onFinish(total - missed.length, total, Math.round((Date.now() - run.startedAt) / 1000))
    setRun({ ...run, index, missed })
  }
  if (run.index === total) {
    return (
      <Done title={title} done={right} total={total} onAgain={() => setRun(fresh())} onExit={onExit}>
        {run.missed.length > 0 && <div className="cd-missed"><h3>Look these over</h3>{run.missed.map((item, i) => <div key={i}><strong>{item.scene || item.q}</strong><p>{answerOf(item)}</p><p className="st-muted">{item.why || item.steps.join('. ')}</p></div>)}</div>}
      </Done>
    )
  }
  const item = run.set[run.index]
  const Case = CASES[item.kind]
  return (
    <Round title={title} step={run.index} total={total} right={right} onExit={onExit}>
      <span className="cd-tag">{item.tag}</span>
      <Case key={run.index} item={item} onNext={(wasRight) => next(item, wasRight)} />
    </Round>
  )
}
const answerOf = (item) => {
  if (item.kind === 'number') return `${item.answer.toLocaleString('en-US')} ${item.unit}`.replace(' %', '%')
  if (item.kind === 'order') return item.items.map((row) => row.text).join(' → ')
  if (item.kind === 'spot') return item.bad.map(([row, col]) => `${item.head[col]}, row ${row + 1}`).join('; ')
  return item.answer
}

function Exhibit({ item }) {
  return (
    <>
      {item.label && <FoodLabel label={item.label} hide={item.hide} />}
      {item.table && <div className="cd-scroll"><table className="cd-table"><thead><tr>{item.table.head.map((cell, i) => <th key={i} scope="col">{cell}</th>)}</tr></thead><tbody>{item.table.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => (c ? <td key={c}>{cell}</td> : <th key={c} scope="row">{cell}</th>))}</tr>)}</tbody></table></div>}
    </>
  )
}
function FoodLabel({ label, hide }) {
  const rows = [['Total Fat', label.fat, 'g'], ['Sodium', label.sodium, 'mg'], ['Total Carbohydrate', label.carbs, 'g'], ['Protein', label.protein, 'g']]
  return (
    <div className="cd-food" role="group" aria-label={`Nutrition label for ${label.food}`}>
      <strong className="cd-facts">Nutrition Facts</strong>
      <p>{label.food} · {label.servings} servings per container</p>
      <div className="cd-kcal"><span>Calories</span><b>{hide === 'calories' ? '?' : label.calories}</b></div>
      {rows.map(([name, amount, unit]) => <div key={name}><span>{name} <i>{amount.toLocaleString('en-US')}{unit}</i></span><b>{DAILY[name] ? `${Math.round((amount / DAILY[name][0]) * 100)}%` : ''}</b></div>)}
    </div>
  )
}

function ChoiceCase({ item, onNext }) {
  const [picked, setPicked] = useState(null)
  const right = picked === item.answer
  return (
    <>
      {item.scene ? <><p className="cd-scene">{item.scene}</p><h2 className="st-question cd-ask">{item.q}</h2></> : <h2 className="st-question">{item.q}</h2>}
      <Exhibit item={item} />
      <Choices options={item.options} answer={item.answer} picked={picked} onPick={setPicked} />
      {picked !== null && <Verdict right={right} onNext={() => onNext(right)}>{item.why}</Verdict>}
    </>
  )
}

function NumberCase({ item, onNext }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [shown, setShown] = useState(false)
  const check = () => { const right = checkNumber(item, text); if (right !== null) setResult(right) }
  return (
    <>
      <h2 className="st-question">{item.q}</h2>
      <Exhibit item={item} />
      <form className="lb-answer" onSubmit={(e) => { e.preventDefault(); check() }}>
        <input className="st-input" inputMode="decimal" autoFocus aria-label={`Answer in ${item.unit}`} disabled={result !== null} value={text} onChange={(e) => setText(e.target.value)} /><span>{item.unit}</span>
        {result === null && <button type="submit" className="btn btn-p" disabled={!/\d/.test(text)}>Check</button>}
      </form>
      {result === null && <button type="button" className="st-link" onClick={() => { setShown(true); setResult(false) }}>Show me how</button>}
      {result !== null && <Verdict right={result} title={shown && 'Here’s how.'} onNext={() => onNext(result)}>The answer is {answerOf(item)}.<ol className="lb-steps">{item.steps.map((step) => <li key={step}>{step}</li>)}</ol></Verdict>}
    </>
  )
}

function OrderCase({ item, onNext }) {
  const [tapped, setTapped] = useState([])
  const over = tapped.length === item.items.length
  const right = over && tapped.every((row, i) => row === item.items[i])
  return (
    <>
      <h2 className="st-question">{item.q}</h2>
      <div className="cd-order">
        {item.shown.map((row) => {
          const at = tapped.indexOf(row)
          const place = item.items.indexOf(row)
          return <button type="button" key={row.text} disabled={at >= 0} className={over ? (at === place ? 'right' : 'wrong') : at >= 0 ? 'on' : ''} onClick={() => setTapped([...tapped, row])}><b>{at >= 0 ? at + 1 : ''}</b><span>{row.text}</span>{over && <small>{at === place ? '' : `should be ${place + 1}`}{row.note ? ` ${row.note}` : ''}</small>}</button>
        })}
      </div>
      {tapped.length > 0 && !over && <button type="button" className="st-link" onClick={() => setTapped(tapped.slice(0, -1))}>Undo</button>}
      {over && <Verdict right={right} onNext={() => onNext(right)}>{item.why}</Verdict>}
    </>
  )
}

function SpotCase({ item, onNext }) {
  const [marked, setMarked] = useState([])
  const [checked, setChecked] = useState(false)
  const bad = item.bad.map((cell) => cell.join())
  const right = marked.length === bad.length && marked.every((cell) => bad.includes(cell))
  const toggle = (cell) => setMarked(marked.includes(cell) ? marked.filter((own) => own !== cell) : marked.length < bad.length ? [...marked, cell] : [...marked.slice(1), cell])
  return (
    <>
      <h2 className="st-question">{item.q}</h2>
      <div className="cd-scroll"><table className="cd-table cd-spot">
        <thead><tr>{item.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
        <tbody>{item.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => {
          const id = `${r},${c}`
          const state = checked ? (bad.includes(id) ? 'bad' : marked.includes(id) ? 'fine' : '') : marked.includes(id) ? 'on' : ''
          return <td key={c}><button type="button" disabled={checked} aria-pressed={marked.includes(id)} aria-label={`${item.head[c]}, row ${r + 1}: ${cell || 'blank'}`} className={state} onClick={() => toggle(id)}>{cell || '\u00a0'}</button></td>
        })}</tr>)}</tbody>
      </table></div>
      {!checked && <button type="button" className="btn btn-p" disabled={marked.length !== bad.length} onClick={() => setChecked(true)}>Check</button>}
      {checked && <Verdict right={right} onNext={() => onNext(right)}>{item.why}</Verdict>}
    </>
  )
}
const CASES = { choice: ChoiceCase, number: NumberCase, order: OrderCase, spot: SpotCase }

export const FoodLabelLab = (props) => <Desk title="Food Label Lab" makeSet={makeDietSet} {...props} />
export const GrowthLine = (props) => <Desk title="Growth Line" makeSet={makeGrowthSet} {...props} />
export const SymptomClock = (props) => <Desk title="Symptom Clock" makeSet={makeMindSet} {...props} />
export const RulingRoom = (props) => <Desk title="Ruling Room" makeSet={makeRulingSet} {...props} />
export const DataDesk = (props) => <Desk title="Data Desk" makeSet={makeRecordSet} {...props} />
export const ManagerDesk = (props) => <Desk title="Manager’s Desk" makeSet={makeManagerSet} {...props} />
export const HealthGapLab = (props) => <Desk title="Health Gap Lab" makeSet={makeGapSet} {...props} />
