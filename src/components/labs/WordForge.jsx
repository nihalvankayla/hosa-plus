import { useState } from 'react'
import { makeWord, meaningOf, partKind } from '../../lib/labs/words.js'
import { Choices, Done, Round, useRounds, Verdict } from './shared.jsx'

export default function WordForge({ onFinish, onExit }) {
  const rounds = useRounds(12, () => makeWord(), onFinish)
  if (rounds.finished) return <Done title="Word Forge" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  const Step = rounds.item.kind === 'build' ? Build : Decode
  return <Round title="Word Forge" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}><Step key={rounds.index} item={rounds.item} onNext={rounds.next} /></Round>
}

function Breakdown({ parts }) {
  return <span className="lb-breakdown">{parts.map((part) => <span key={part} className={partKind(part)}><b>{part}</b>{meaningOf(part)}</span>)}</span>
}

function Build({ item, onNext }) {
  const [chosen, setChosen] = useState([])
  const [checked, setChecked] = useState(false)
  const right = chosen.join() === item.parts.join()
  return (
    <>
      <h2 className="st-question">Build the word: {item.meaning.toLowerCase()}</h2>
      <div className="lb-forge">{chosen.length ? chosen.map((part) => <button type="button" key={part} className={partKind(part)} disabled={checked} onClick={() => setChosen(chosen.filter((own) => own !== part))}>{part}</button>) : <span className="st-muted">Tap the parts in order</span>}</div>
      <div className="lb-tiles">{item.tiles.filter((part) => !chosen.includes(part)).map((part) => <button type="button" key={part} className={partKind(part)} disabled={checked} onClick={() => setChosen([...chosen, part])}>{part}</button>)}</div>
      {!checked && <button type="button" className="btn btn-p" disabled={chosen.length < 2} onClick={() => setChecked(true)}>Forge it</button>}
      {checked && <Verdict right={right} onNext={() => onNext(right)}>The word is <b>{item.term}</b>.<Breakdown parts={item.parts} /></Verdict>}
    </>
  )
}
function Decode({ item, onNext }) {
  const [picked, setPicked] = useState(null)
  const right = picked === item.meaning
  return (
    <>
      <h2 className="st-question">What does &quot;{item.term}&quot; mean?</h2>
      <Choices options={item.options} answer={item.meaning} picked={picked} onPick={setPicked} />
      {picked !== null && <Verdict right={right} onNext={() => onNext(right)}>Read it from the end back to the start.<Breakdown parts={item.parts} /></Verdict>}
    </>
  )
}
