import { useState } from 'react'
import { PICTURES } from '../../data/pictures.js'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { sample } from '../../lib/labs/random.js'
import { Choices, Done, Round, useRounds, Verdict } from './shared.jsx'

const SIZE = 12

export default function PictureId({ onFinish, onExit }) {
  const { event } = useStudy()
  const mine = PICTURES.filter((picture) => picture.events.includes(event.id))
  const pool = mine.length >= 6 ? mine : PICTURES
  const [order] = useState(() => sample(Math.random, pool, Math.min(SIZE, pool.length)))
  const make = (index) => {
    const picture = order[index % order.length]
    const near = PICTURES.filter((other) => other.name !== picture.name && other.group === picture.group)
    const wrong = [...sample(Math.random, near, 3), ...sample(Math.random, PICTURES.filter((other) => other.name !== picture.name && other.group !== picture.group), 3)].slice(0, 3)
    return { picture, options: sample(Math.random, [picture, ...wrong], 4).map((item) => item.name) }
  }
  const rounds = useRounds(order.length, make, onFinish)
  if (rounds.finished) return <Done title="Picture ID" done={rounds.right} total={rounds.total} onAgain={onExit} onExit={onExit}><Credits /></Done>
  return <Round title="Picture ID" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}><Photo key={rounds.index} item={rounds.item} onNext={rounds.next} /></Round>
}

function Photo({ item: { picture, options }, onNext }) {
  const [picked, setPicked] = useState(null)
  const right = picked === picture.name
  return (
    <>
      <h2 className="st-question">What is this?</h2>
      <img className="lb-photo" src={`/equipment/${picture.file}`} alt="Equipment to identify" />
      <Choices options={options} answer={picture.name} picked={picked} onPick={setPicked} />
      {picked !== null && <Verdict right={right} onNext={() => onNext(right)}><b>{picture.name}.</b> {picture.use} Spelling counts at States, so say it letter by letter.</Verdict>}
    </>
  )
}

function Credits() {
  return <details className="pj-guide"><summary>Photo credits</summary><ul>{PICTURES.map((picture) => <li key={picture.file}><a href={picture.link} target="_blank" rel="noreferrer">{picture.name}</a>: {picture.by || 'Unknown author'}, {picture.license}, via Wikimedia Commons. Resized.</li>)}</ul></details>
}
