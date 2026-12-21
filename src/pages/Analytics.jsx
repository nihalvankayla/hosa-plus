import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Sources from '../components/aihub/Sources.jsx'
import Studio, { CopyButton } from '../components/aihub/Studio.jsx'
import Markdown from '../components/Markdown.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { buildInstruction, describeResults, MODES, modesFor, recentHistory, TOOLS } from '../lib/aiHub.js'
import { cleanCards, cleanQuestions, parseList } from '../lib/aiJson.js'
import { askGemini, getAiErrorMessage } from '../lib/gemini.js'
import { deleteSource, findPassages, listSources, putSource } from '../lib/sources.js'
import { readProfileData, saveUserDataToAccount } from '../lib/userDataSync.js'

const KEEP_MESSAGES = 60

export default function AiHub() {
  const { user } = useAuth()
  const { event, stats } = useStudy()
  const [params, setParams] = useSearchParams()
  const [messages, setMessages] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [sources, setSources] = useState([])
  const [mode, setMode] = useState(() => modesFor(event)[0][0])
  const [draft, setDraft] = useState('')
  const [asking, setAsking] = useState(false)
  const [writing, setWriting] = useState(false)
  const [tool, setTool] = useState('')
  const [output, setOutput] = useState(null)
  const [toolError, setToolError] = useState('')
  const chat = useRef(null)

  useEffect(() => {
    let alive = true
    readProfileData(user.id)
      .then((profile) => alive && setMessages((current) => (current.length ? current : (profile.chatHistory || []).filter((message) => message?.content))))
      .catch((error) => console.error('Could not load chat:', error))
      .finally(() => alive && setLoaded(true))
    listSources(user.id).then((rows) => alive && setSources(rows)).catch((error) => console.error('Could not load sources:', error))
    return () => { alive = false }
  }, [user.id])

  useEffect(() => {
    // Scroll the chat box itself, so the page doesn't jump on phones.
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight
  }, [messages, asking])

  const passagesFor = (query) => findPassages(sources.filter((source) => source.active), query)
  const saveChat = (list) => saveUserDataToAccount(user.id, { chatHistory: list.filter((message) => !message.error).slice(-KEEP_MESSAGES) })

  async function send(text) {
    const question = text.trim()
    if (!question || asking) return
    const before = messages
    const asked = [...before, { role: 'user', content: question }]
    setMessages(asked)
    setDraft('')
    setAsking(true)
    try {
      // Short replies like "B" need the earlier question to find the right passages.
      const context = question.length < 40 ? `${before.at(-1)?.content.slice(0, 400) || ''} ${question}` : question
      const instruction = buildInstruction({ event, passages: passagesFor(context), rules: MODES[mode].rules, results: mode === 'weak' ? describeResults(stats) : '' })
      const answer = await askGemini(question, instruction, recentHistory(before))
      const next = [...asked, { role: 'model', content: answer }]
      setMessages(next)
      saveChat(next)
    } catch (error) {
      console.error(error)
      setMessages([...asked, { role: 'model', content: getAiErrorMessage(error), error: true }])
      setDraft(question)
    } finally {
      setAsking(false)
    }
  }

  // Questions typed on the Command Center arrive as ?q=...
  const incoming = params.get('q')
  const sendIncoming = useEffectEvent((question) => { setParams({}, { replace: true }); send(question) })
  useEffect(() => {
    if (!incoming || !loaded) return undefined
    const timer = setTimeout(() => sendIncoming(incoming), 0)
    return () => clearTimeout(timer)
  }, [incoming, loaded])

  async function runTool(id, focus) {
    setTool(id)
    setToolError('')
    try {
      const rules = 'Create study material. Follow the format in the request exactly.'
      const about = focus || (sources.some((source) => source.active) ? 'the most important ideas in the passages' : 'the most heavily tested topics for the event')
      const answer = await askGemini(`${TOOLS[id].ask}\n\nTopic: ${about}`, buildInstruction({ event, passages: passagesFor(focus), rules }))
      let data = answer
      if (id === 'flashcards') data = cleanCards(parseList(answer), 20)
      if (id === 'quiz') data = cleanQuestions(parseList(answer), 10)
      if (!data.length) throw Object.assign(new Error('The AI sent an answer the app could not read. Please try again.'), { readable: true })
      setOutput({ id: Date.now(), tool: id, focus, data })
    } catch (error) {
      console.error(error)
      setToolError(getAiErrorMessage(error))
    } finally {
      setTool('')
    }
  }

  async function addSource(source) {
    const row = { id: crypto.randomUUID(), user: user.id, active: true, addedAt: new Date().toISOString(), ...source }
    await putSource(row)
    setSources((current) => [...current, row])
  }

  async function addAiNotes(topic) {
    setWriting(true)
    try {
      const notes = await askGemini(`Write accurate study notes of about 400 words on: ${topic}`, buildInstruction({ event, passages: [], rules: 'Write clear notes with short headings and bullet points.' }))
      await addSource({ title: topic, kind: 'ai', pages: [notes] })
    } catch (error) {
      throw new Error(getAiErrorMessage(error), { cause: error })
    } finally {
      setWriting(false)
    }
  }

  function toggleSource(source) {
    const next = { ...source, active: !source.active }
    setSources((current) => current.map((item) => (item.id === source.id ? next : item)))
    putSource(next).catch(console.error)
  }

  function removeSource(source) {
    if (!window.confirm(`Remove "${source.title}"?`)) return
    setSources((current) => current.filter((item) => item.id !== source.id))
    deleteSource(source.id).catch(console.error)
  }

  function clearChat() {
    if (!window.confirm('Clear this chat? This cannot be undone.')) return
    setMessages([])
    saveChat([])
  }

  const topic = [...stats.topics].sort((a, b) => a.mastery - b.mastery)[0]?.name || event.name
  const activeCount = sources.filter((source) => source.active).length

  return (
    <div id="v-aihub" className="view active st hub">
      <section className="hub-panel hub-chat" aria-label="Chat">
        <div className="hub-head">
          <div><h1>AI Hub</h1><small>{event.name}</small></div>
          {messages.length > 0 && <button type="button" className="st-link" onClick={clearChat} disabled={asking}>Clear chat</button>}
        </div>
        <div className="hub-modes" role="group" aria-label="Mode">
          {modesFor(event).map(([id, item]) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{item.label}</button>)}
        </div>
        <div className="hub-messages" ref={chat} aria-live="polite">
          {!messages.length && (
            <div className="hub-empty">
              <p>{loaded ? 'What do you want to work on?' : 'Loading your chat...'}</p>
            </div>
          )}
          {messages.map((message, i) => (
            <div key={i} className={`hub-message ${message.role === 'user' ? 'me' : message.error ? 'problem' : 'ai'}`}>
              {message.role === 'user' ? message.content : <><Markdown text={message.content} />{!message.error && <CopyButton text={message.content} />}</>}
            </div>
          ))}
          {asking && <div className="hub-message ai" role="status">Thinking...</div>}
        </div>
        <div className="hub-starters">
          {MODES[mode].starters(topic).map((text) => <button type="button" key={text} onClick={() => send(text)} disabled={asking || !loaded}>{text}</button>)}
        </div>
        <form className="hub-ask" onSubmit={(e) => { e.preventDefault(); send(draft) }}>
          <input aria-label="Message" placeholder={MODES[mode].hint} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} autoComplete="off" />
          <button type="submit" className="btn btn-p" disabled={asking || !loaded || !draft.trim()}>Send</button>
        </form>
        <p className="hub-fine">{activeCount ? `Using ${activeCount} of your sources. ` : ''}AI can be wrong. Check important facts.</p>
      </section>
      <div className="hub-side">
        <Sources sources={sources} onAdd={addSource} onToggle={toggleSource} onRemove={removeSource} onAiNotes={addAiNotes} busy={writing} />
        <Studio onRun={runTool} running={tool} output={output} error={toolError} onClear={() => setOutput(null)} />
      </div>
    </div>
  )
}
