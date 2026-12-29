import { useEffect, useEffectEvent, useState } from 'react'
import { createPortal } from 'react-dom'
import { makeQuestion, pickTest } from '../../lib/studyEngine.js'

const QUIZ_SIZE = 20
const LETTERS = ['A', 'B', 'C', 'D']

// Prints only this sheet; the rest of the page is hidden by the print styles in study.css.
export default function PrintSheet({ event, cards, pool, kind, label, plan, onDone }) {
  const [quiz] = useState(() => (kind === 'quiz' ? pickTest(cards, plan, QUIZ_SIZE).map((card) => ({ card, ...makeQuestion(card, pool) })) : null))
  const finish = useEffectEvent(() => onDone())
  useEffect(() => {
    const done = () => finish()
    window.addEventListener('afterprint', done)
    const timer = setTimeout(() => window.print(), 60)
    return () => { clearTimeout(timer); window.removeEventListener('afterprint', done) }
  }, [])
  const topics = Map.groupBy ? Map.groupBy(cards, (card) => card.topic) : cards.reduce((map, card) => map.set(card.topic, [...(map.get(card.topic) || []), card]), new Map())
  return createPortal(
    <div className="print-sheet">
      <h1>{event.name}: {quiz ? 'practice quiz' : 'study sheet'}</h1>
      <p>{label} · Made with HOSA+</p>
      {quiz ? (
        <>
          <p>Name ______________________________ Score ______ of {quiz.length}</p>
          <ol className="quiz">{quiz.map((item) => <li key={item.card.id}><strong>{item.prompt}</strong><div>{item.options.map((option, i) => <span key={option}>{LETTERS[i]}. {option}</span>)}</div></li>)}</ol>
          <section className="key"><h2>Answer key</h2><ol>{quiz.map((item) => <li key={item.card.id}><b>{LETTERS[item.options.indexOf(item.answer)]}.</b> {item.answer}{item.card.why && <small> {item.card.why}</small>}</li>)}</ol></section>
        </>
      ) : [...topics].map(([topic, list]) => (
        <section key={topic}><h2>{topic}</h2><dl>{list.map((card) => <div key={card.id}><dt>{card.term}</dt><dd>{card.definition}{card.why && <small> {card.why}</small>}</dd></div>)}</dl></section>
      ))}
    </div>,
    document.body,
  )
}
