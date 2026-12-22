import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAccount } from '../contexts/AccountContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { clock } from '../lib/clock.js'
import { adviceFor, analyzeSpeech, countWords, findFillers, firstLetters, skippedLines, STEP_MS, toBars } from '../lib/speech.js'
import { deleteTake, listTakes, saveTake } from '../lib/takes.js'

const CAN_RECORD = typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition

export default function SpeechCoach() {
  const { user } = useAccount()
  const { event, drafts, stats, recordRun, flush } = useStudy()
  const spoken = drafts.filter((draft) => draft.minutes)
  const [sourceId, setSourceId] = useState(spoken[0]?.id || 'own')
  const [own, setOwn] = useState('')
  const [minutes, setMinutes] = useState(spoken[0]?.minutes || 5)
  const [prompter, setPrompter] = useState('full') // full | letters | off
  const [camera, setCamera] = useState(true)
  const [listen, setListen] = useState(false)
  const [recording, setRecording] = useState(false)
  const [takes, setTakes] = useState([])
  const [openId, setOpenId] = useState(null)
  const [error, setError] = useState('')

  const source = spoken.find((draft) => draft.id === sourceId)
  const script = source ? stats.drafts[`${event.id}:${source.id}`]?.text || '' : own
  const loadTakes = useCallback(() => listTakes(user.id).then(setTakes).catch((problem) => console.error('Could not open recordings:', problem)), [user.id])
  useEffect(() => { loadTakes() }, [loadTakes])

  async function finish({ blob, levels, transcript }) {
    setRecording(false)
    const limitSeconds = Math.round(minutes * 60)
    const words = transcript ? countWords(transcript) : prompter !== 'off' ? countWords(script) : 0
    const report = analyzeSpeech(levels, { words, limitSeconds })
    const take = { id: crypto.randomUUID(), user: user.id, at: new Date().toISOString(), title: source?.label || 'My speech', limitSeconds, blob, levels, report, words, transcript, script }
    const tips = adviceFor(report, { limitSeconds })
    recordRun({ skill: 'speech', done: tips.filter((tip) => tip.good).length, total: tips.length, seconds: Math.round(report.seconds), pace: report.pace })
    flush()
    setTakes((current) => [take, ...current])
    setOpenId(take.id)
    try {
      await saveTake(take)
    } catch (problem) {
      console.error(problem)
      setError('Your phone is low on space, so this recording will be gone when you leave the page. Your results are saved.')
    }
  }

  if (recording) {
    return (
      <Page>
        <Recorder script={script} prompter={prompter} camera={camera} listen={listen} limitSeconds={Math.round(minutes * 60)} onDone={finish}
          onFail={(message) => { setRecording(false); setError(message) }} />
      </Page>
    )
  }

  const take = takes.find((item) => item.id === openId)
  return (
    <Page>
      {error && <p className="st-error" role="alert">{error}</p>}
      {take && <Review key={take.id} take={take} onClose={() => setOpenId(null)} />}
      <section className="st-panel">
        <h2>{take ? 'Go again' : 'Record a take'}</h2>
        <p className="st-muted">Prop up your phone, stand like you will at competition, and give the whole speech. Recordings stay on this device. We never upload them.</p>
        {!CAN_RECORD && <p className="st-error">This browser can&apos;t record. Open HOSA+ in Chrome, Edge, or Safari.</p>}
        <div className="sp-options">
          <label>Script
            <select className="st-input" value={sourceId} onChange={(e) => { setSourceId(e.target.value); const next = spoken.find((draft) => draft.id === e.target.value); if (next) setMinutes(next.minutes) }}>
              {spoken.map((draft) => <option key={draft.id} value={draft.id}>{draft.label}</option>)}
              <option value="own">Paste my own</option>
            </select>
          </label>
          <label>Time limit (minutes)<input className="st-input" type="number" min={0.5} max={20} step={0.5} value={minutes} onChange={(e) => setMinutes(Math.min(20, Math.max(0.5, Number(e.target.value) || 0.5)))} /></label>
          <label>Teleprompter
            <select className="st-input" value={prompter} onChange={(e) => setPrompter(e.target.value)}>
              <option value="full">Whole script</option><option value="letters">First letters only (memorizing)</option><option value="off">Off (from memory)</option>
            </select>
          </label>
        </div>
        {sourceId === 'own' && <textarea className="st-input" rows={5} maxLength={14000} aria-label="Your script" placeholder="Paste your speech here" value={own} onChange={(e) => setOwn(e.target.value)} />}
        {source && !script && <p className="st-muted">You haven&apos;t written this yet. <Link to="/presentation?tab=drafts">Write it in Drafts</Link>, or record without a script.</p>}
        <label className="bd-share"><input type="checkbox" checked={camera} onChange={(e) => setCamera(e.target.checked)} /> <span>Use the camera</span></label>
        {Recognition && <label className="bd-share"><input type="checkbox" checked={listen} onChange={(e) => setListen(e.target.checked)} /> <span>Also check my words (your browser may send the sound to Google or Apple to do this)</span></label>}
        <button type="button" className="btn btn-p" disabled={!CAN_RECORD} onClick={() => { setError(''); setOpenId(null); setRecording(true) }}>Start recording</button>
      </section>
      {takes.length > 0 && (
        <section className="st-panel">
          <h3>Your takes</h3>
          <p className="st-muted">The last 6 are kept on this device.</p>
          <div className="sp-takes">
            {takes.map((item) => (
              <article key={item.id} aria-current={item.id === openId}>
                <strong>{item.title}</strong>
                <p className="st-muted">{new Date(item.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {clock(Math.round(item.report.seconds))}{item.report.pace ? ` · ${item.report.pace} wpm` : ''}</p>
                <button type="button" className="st-link" onClick={() => { setOpenId(item.id); document.getElementById('main')?.scrollTo(0, 0) }}>Review</button>{' '}
                <button type="button" className="st-link" onClick={() => { if (window.confirm('Delete this recording?')) deleteTake(item.id).then(loadTakes) }}>Delete</button>
              </article>
            ))}
          </div>
        </section>
      )}
    </Page>
  )
}

function Page({ children }) {
  return <div id="v-speech" className="view active st"><div className="ph"><div><div className="ph-eye">Perform</div><h1 className="ph-title">Speech Coach</h1></div></div>{children}</div>
}

function Recorder({ script, prompter, camera, listen, limitSeconds, onDone, onFail }) {
  const [phase, setPhase] = useState('asking') // asking | countdown | live
  const [count, setCount] = useState(3)
  const [seconds, setSeconds] = useState(0)
  const [level, setLevel] = useState(0)
  const video = useRef(null)
  const reel = useRef(null)
  const session = useRef(null)
  const callbacks = useRef({ onDone, onFail })
  useEffect(() => { callbacks.current = { onDone, onFail } })

  useEffect(() => {
    let stopped = false
    const parts = { levels: [], transcript: '' }

    async function begin() {
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: camera && { facingMode: 'user', width: { ideal: 1280 } } })
      } catch (problem) {
        console.error(problem)
        if (!stopped) callbacks.current.onFail(problem.name === 'NotAllowedError' ? 'HOSA+ needs permission to use your microphone. Allow it in your browser settings, then try again.' : "We couldn't use your microphone or camera. Close other apps that use it, or turn off the camera option.")
        return
      }
      if (stopped) { stream.getTracks().forEach((track) => track.stop()); return }
      if (video.current && camera) { video.current.srcObject = stream; video.current.play().catch(() => {}) }
      const audio = new AudioContext()
      const meter = audio.createAnalyser()
      meter.fftSize = 2048
      audio.createMediaStreamSource(stream).connect(meter)
      parts.stream = stream
      parts.audio = audio
      session.current = parts
      setPhase('countdown')
      for (let n = 3; n > 0; n -= 1) {
        setCount(n)
        await new Promise((resolve) => { setTimeout(resolve, 1000) })
        if (stopped) return
      }

      const recorder = new MediaRecorder(stream)
      const chunks = []
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
      recorder.onstop = () => {
        shutDown(parts)
        if (!parts.cancelled) callbacks.current.onDone({ blob: new Blob(chunks, { type: recorder.mimeType }), levels: parts.levels, transcript: parts.transcript.trim() })
      }
      recorder.start(1000)
      parts.recorder = recorder

      const samples = new Float32Array(meter.fftSize)
      const startedAt = performance.now()
      parts.sampler = setInterval(() => {
        meter.getFloatTimeDomainData(samples)
        const loudness = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length)
        // Phones slow timers down at times. Fill the gap so the clock stays true.
        const due = Math.floor((performance.now() - startedAt) / STEP_MS)
        while (parts.levels.length < due) parts.levels.push(loudness)
        setLevel(Math.min(1, loudness * 6))
        setSeconds(Math.floor((performance.now() - startedAt) / 1000))
      }, STEP_MS)

      if (listen && Recognition) {
        const ears = new Recognition()
        ears.continuous = true
        ears.lang = 'en-US'
        ears.onresult = (event) => { for (let i = event.resultIndex; i < event.results.length; i += 1) if (event.results[i].isFinal) parts.transcript += ` ${event.results[i][0].transcript}` }
        ears.onend = () => { if (!parts.closed) try { ears.start() } catch { /* already running */ } }
        ears.onerror = (event) => { if (['not-allowed', 'service-not-allowed'].includes(event.error)) ears.onend = null }
        try { ears.start() } catch { /* not available here */ }
        parts.ears = ears
      }
      setPhase('live')
    }
    begin()
    return () => {
      stopped = true
      parts.cancelled = true
      if (parts.recorder?.state === 'recording') parts.recorder.stop()
      else shutDown(parts)
    }
  }, [camera, listen])

  // Scroll so the script lasts exactly as long as the time limit, or a natural pace if shorter.
  useEffect(() => {
    if (phase !== 'live' || prompter === 'off' || !reel.current) return undefined
    const pace = Math.min(limitSeconds, (countWords(script) / 135) * 60) || limitSeconds
    let frame
    const from = performance.now()
    const roll = () => {
      const text = reel.current
      if (text) text.parentElement.scrollTop = ((performance.now() - from) / 1000 / pace) * (text.scrollHeight - 60)
      frame = requestAnimationFrame(roll)
    }
    frame = requestAnimationFrame(roll)
    return () => cancelAnimationFrame(frame)
  }, [limitSeconds, phase, prompter, script])

  const left = limitSeconds - seconds
  return (
    <>
      <div className="sp-stage">
        <video ref={video} className="mirror" muted playsInline />
        {prompter !== 'off' && script && <div className="sp-prompter"><div ref={reel}>{prompter === 'letters' ? firstLetters(script) : script}</div></div>}
        <div className="sp-live">
          {phase === 'live' && <span className="sp-rec" aria-hidden="true" />}
          <strong className={left <= 60 ? 'late' : ''} role="timer">{phase === 'asking' ? 'Allow the microphone' : phase === 'countdown' ? `Starting in ${count}` : left >= 0 ? clock(left) : `+${clock(-left)}`}</strong>
          <div className="sp-meter" aria-hidden="true"><span style={{ width: `${level * 100}%` }} /></div>
        </div>
      </div>
      <div className="st-actions">
        <button type="button" className="btn btn-p" disabled={phase !== 'live' || seconds < 3} onClick={() => session.current?.recorder.stop()}>Finish</button>
        <button type="button" className="btn btn-o" onClick={() => onFail('')}>Cancel</button>
        {phase === 'live' && left <= 60 && left > 0 && <span className="pf-fail" role="status">1 minute left. Be in your conclusion.</span>}
      </div>
    </>
  )
}

function shutDown(parts) {
  parts.closed = true
  clearInterval(parts.sampler)
  parts.stream?.getTracks().forEach((track) => track.stop())
  if (parts.audio && parts.audio.state !== 'closed') parts.audio.close().catch(() => {})
  if (parts.ears) { parts.ears.onend = null; try { parts.ears.stop() } catch { /* already stopped */ } }
}

function Review({ take, onClose }) {
  const { report } = take
  const player = useRef(null)
  const [url] = useState(() => URL.createObjectURL(take.blob))
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  const tips = adviceFor(report, { limitSeconds: take.limitSeconds })
  const fillers = take.transcript ? findFillers(take.transcript) : []
  const skipped = take.transcript && take.script ? skippedLines(take.script, take.transcript) : []
  const isVideo = take.blob.type.startsWith('video')
  const jump = (seconds) => { if (player.current) { player.current.currentTime = Math.max(0, seconds - 1); player.current.play().catch(() => {}) } }

  return (
    <section className="st-panel">
      <div className="st-session-top"><h2>{take.title}</h2><button type="button" className="st-link" onClick={onClose}>Close</button></div>
      <div className="st-stats">
        <Stat value={clock(Math.round(report.seconds))} label={`of ${clock(take.limitSeconds)}`} />
        <Stat value={report.pace || '–'} label="words a minute" />
        <Stat value={report.pauses.length} label="long pauses" />
        <Stat value={`${tips.filter((tip) => tip.good).length}/${tips.length}`} label="checks passed" />
      </div>
      {isVideo ? <div className="sp-stage"><video ref={player} src={url} controls playsInline /></div> : <audio ref={player} src={url} controls style={{ width: '100%' }} />}
      <div className="sp-wave" role="img" aria-label="Loudness over time">
        {toBars(take.levels, report).map((bar) => <span key={bar.at} className={bar.kind} style={{ height: `${bar.height * 100}%` }} title={clock(Math.round(bar.at))} onClick={() => jump(bar.at)} />)}
      </div>
      <p className="st-muted">Tap the bars to jump there. Red is a long pause, and orange is where your voice dropped.</p>
      <ul className="sp-tips">
        {tips.map((tip) => <li key={tip.text} className={tip.good ? 'good' : ''}><b aria-hidden="true">{tip.good ? '✓' : '→'}</b><span>{tip.text} {tip.at !== undefined && <button type="button" className="st-link" onClick={() => jump(tip.at)}>Watch {clock(Math.round(tip.at))}</button>}</span></li>)}
        {fillers.length > 0 && <li><b aria-hidden="true">→</b><span>Filler words: {fillers.map(([word, count]) => `"${word}" ${count}x`).join(', ')}.</span></li>}
        {skipped.length > 0 && <li><b aria-hidden="true">→</b><span>You may have skipped: {skipped.slice(0, 3).map((line) => `"${line.slice(0, 90)}"`).join(' ')}</span></li>}
      </ul>
      <p className="st-muted">A recording can&apos;t judge your eye contact or ideas. Watch once with the sound off to check your posture, then open <Link to="/judge">Judge Mode</Link> and score this take.</p>
    </section>
  )
}

function Stat({ value, label }) {
  return <div className="st-stat"><strong>{value}</strong><span>{label}</span></div>
}
