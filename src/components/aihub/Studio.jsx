import { useEffect, useState } from 'react'
import { useStudy } from '../../contexts/StudyContext.jsx'
import { TOOLS } from '../../lib/aiHub.js'
import Markdown from '../Markdown.jsx'
import { Options } from '../study/StudySession.jsx'

export default function Studio({ onRun, running, output, error, onClear }) {
  const [focus, setFocus] = useState('')
  return (
    <section className="hub-panel hub-studio" aria-label="Studio">
      <h2>Studio</h2>
      <label className="st-label" htmlFor="studio-focus">Topic (optional)</label>
      <input id="studio-focus" className="st-input" placeholder="e.g. heart failure" value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={120} />
      <div className="hub-tools">
        {Object.entries(TOOLS).map(([id, tool]) => (
          <button type="button" key={id} onClick={() => onRun(id, focus.trim())} disabled={Boolean(running)}>
            <strong>{running === id ? 'Making it...' : tool.label}</strong><small>{tool.detail}</small>
          </button>
        ))}
      </div>
      <p className="hub-fine">Each one uses 1 AI question, and the whole chapter shares about 50 a day. AI makes mistakes, so check facts before you study from it.</p>
      {error && <p className="st-error" role="alert">{error}</p>}
      {output && (
        <div className="hub-output" key={output.id}>
          <div className="hub-output-head"><h3>{TOOLS[output.tool].label}{output.focus && `: ${output.focus}`}</h3><button type="button" className="st-link" onClick={onClear}>Clear</button></div>
          {output.tool === 'flashcards' && <CardList cards={output.data} />}
          {output.tool === 'quiz' && <Quiz questions={output.data} />}
          {output.tool === 'audio' && <Audio text={output.data} />}
          {['guide', 'table', 'map'].includes(output.tool) && <><Markdown text={output.data} /><CopyButton text={output.data} /></>}
        </div>
      )}
    </section>
  )
}

function CardList({ cards }) {
  const { cards: deck, customCards, saveCustomCards } = useStudy()
  const have = new Set(deck.map((card) => card.term.toLowerCase()))
  const fresh = cards.filter((card) => !have.has(card.term.toLowerCase()))

  return (
    <>
      <ul className="st-list">{cards.map((card) => <li key={card.term}><strong>{card.term}</strong><span>{card.definition}</span></li>)}</ul>
      {fresh.length ? (
        <button type="button" className="btn btn-p" onClick={() => saveCustomCards([...customCards, ...fresh.map((card) => ({ id: `custom-card-${crypto.randomUUID()}`, ...card }))])}>
          Add {fresh.length} to my Study Suite cards
        </button>
      ) : <p className="st-muted" role="status">All of these are in your Study Suite cards.</p>}
      <p className="hub-fine">AI can make mistakes. Check these before you memorize them.</p>
    </>
  )
}

function Quiz({ questions }) {
  const [answers, setAnswers] = useState({})
  const done = Object.keys(answers).length
  const right = questions.filter((question, i) => answers[i] === question.answer).length
  return (
    <>
      {questions.map((question, i) => (
        <div className="hub-question" key={i}>
          <p><strong>{i + 1}. {question.question}</strong></p>
          <Options question={question} picked={answers[i] ?? null} onPick={(option) => setAnswers((current) => ({ [i]: option, ...current }))} />
          {answers[i] && question.explanation && <p className="st-muted">{question.explanation}</p>}
        </div>
      ))}
      <p className="st-big" role="status">{right} of {done} right{done < questions.length ? ` · ${questions.length - done} to go` : ''}</p>
    </>
  )
}

function Audio({ text }) {
  const [playing, setPlaying] = useState(false)
  const supported = 'speechSynthesis' in window

  useEffect(() => () => { if (supported) window.speechSynthesis.cancel() }, [supported])

  function toggle() {
    window.speechSynthesis.cancel()
    if (playing) { setPlaying(false); return }
    // Browsers cut off long speech, so read it one sentence at a time.
    const sentences = text.replace(/[*#_`]/g, '').match(/[^.!?]+[.!?]*/g).map((part) => part.trim()).filter(Boolean)
    sentences.forEach((sentence, i) => {
      const voice = new SpeechSynthesisUtterance(sentence)
      voice.lang = 'en-US'
      if (i === sentences.length - 1) voice.onend = () => setPlaying(false)
      window.speechSynthesis.speak(voice)
    })
    setPlaying(true)
  }

  return (
    <>
      {supported && <button type="button" className="btn btn-p" onClick={toggle}>{playing ? 'Stop' : 'Listen'}</button>}
      <Markdown text={text} />
    </>
  )
}

export function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  return (
    <button type="button" className="st-link" onClick={() => navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }).catch(() => {})}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}
