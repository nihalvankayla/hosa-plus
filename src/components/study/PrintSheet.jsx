import { useEffect, useEffectEvent } from 'react'
import { createPortal } from 'react-dom'

const LETTERS = ['A', 'B', 'C', 'D']

// Prints only what's inside; the rest of the page is hidden by the print styles in study.css.
function Printed({ onDone, children }) {
  const finish = useEffectEvent(() => onDone())
  useEffect(() => {
    const done = () => finish()
    window.addEventListener('afterprint', done)
    const timer = setTimeout(() => window.print(), 60)
    return () => { clearTimeout(timer); window.removeEventListener('afterprint', done) }
  }, [])
  return createPortal(<div className="print-sheet">{children}</div>, document.body)
}

export function StudySheet({ event, cards, label, onDone }) {
  const topics = cards.reduce((map, card) => map.set(card.topic, [...(map.get(card.topic) || []), card]), new Map())
  return (
    <Printed onDone={onDone}>
      <h1>{event.name}: study sheet</h1>
      <p>{label} · Made with HOSA+</p>
      {[...topics].map(([topic, list]) => (
        <section key={topic}><h2>{topic}</h2><dl>{list.map((card) => <div key={card.id}><dt>{card.term}</dt><dd>{card.definition}{card.why && <small> {card.why}</small>}</dd></div>)}</dl></section>
      ))}
    </Printed>
  )
}

// quizzes: [{ event, label, questions }]. Each quiz starts a page, and all answer keys come last.
export function PaperQuizzes({ quizzes, onDone }) {
  return (
    <Printed onDone={onDone}>
      {quizzes.map(({ event, label, questions }) => (
        <section key={event.id} className="page">
          <h1>{event.name}: practice quiz</h1>
          <p>{label} · Made with HOSA+</p>
          <p>Name ______________________________ Score ______ of {questions.length}</p>
          <ol className="quiz">{questions.map((item) => <li key={item.card.id}><strong>{item.prompt}</strong><div>{item.options.map((option, i) => <span key={option}>{LETTERS[i]}. {option}</span>)}</div></li>)}</ol>
        </section>
      ))}
      <section className="page">
        <h1>Answer {quizzes.length > 1 ? 'keys' : 'key'}</h1>
        {quizzes.map(({ event, questions }) => <div key={event.id} className="key">{quizzes.length > 1 && <h2>{event.name}</h2>}<ol>{questions.map((item) => <li key={item.card.id}><b>{LETTERS[item.options.indexOf(item.answer)]}.</b> {item.answer}{item.card.why && <small> {item.card.why}</small>}</li>)}</ol></div>)}
      </section>
    </Printed>
  )
}
