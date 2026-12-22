import { useEffect, useRef, useState } from 'react'
import { createPushDetector, rateOf, summarize, TARGET, zoneOf } from '../../lib/labs/cpr.js'
import { clock } from '../../lib/clock.js'
import { Done } from './shared.jsx'

const LENGTH = 120
const SAY = { none: 'Start compressions', slow: 'Faster', fast: 'Slower', good: 'Perfect. Keep it there.' }

export default function CprTrainer({ onFinish, onExit }) {
  const [phase, setPhase] = useState('setup') // setup | live | done
  const [mode, setMode] = useState('tap') // tap | motion
  const [beat, setBeat] = useState(true)
  const [message, setMessage] = useState('')
  const [live, setLive] = useState({ count: 0, rate: null, left: LENGTH })
  const [result, setResult] = useState(null)
  const work = useRef({ times: [], startedAt: 0 })

  async function begin(next) {
    setMessage('')
    if (next === 'motion') {
      try {
        // iPhones ask first, and only right after a tap.
        const answer = await window.DeviceMotionEvent?.requestPermission?.()
        if (answer && answer !== 'granted') { setMessage('Motion is blocked. You can still tap the screen for each compression.'); return }
      } catch {
        setMessage('This phone would not share its motion. You can still tap the screen.')
        return
      }
    }
    work.current = { times: [], startedAt: performance.now() }
    setMode(next)
    setLive({ count: 0, rate: null, left: LENGTH })
    setPhase('live')
  }

  function push() {
    const now = performance.now()
    work.current.times.push(now)
    setLive((current) => ({ ...current, count: work.current.times.length, rate: rateOf(work.current.times, now) }))
  }

  const finish = useRef(null)
  useEffect(() => {
    finish.current = () => {
      const { times, startedAt } = work.current
      const report = summarize(times, startedAt, performance.now())
      setResult(report)
      setPhase('done')
      onFinish(report.inZone, 100, Math.round((performance.now() - startedAt) / 1000))
    }
  })

  useEffect(() => {
    if (phase !== 'live') return undefined
    const tick = setInterval(() => {
      const now = performance.now()
      const left = LENGTH - Math.floor((now - work.current.startedAt) / 1000)
      if (left <= 0) finish.current()
      else setLive((current) => ({ ...current, left, rate: rateOf(work.current.times, now) }))
    }, 300)
    return () => clearInterval(tick)
  }, [phase])

  useEffect(() => {
    if (phase !== 'live' || mode !== 'motion') return undefined
    const detect = createPushDetector()
    let heard = false
    const onMotion = ({ accelerationIncludingGravity: a }) => {
      if (!a || a.x === null) return
      heard = true
      if (detect(Math.hypot(a.x, a.y, a.z), performance.now())) push()
    }
    window.addEventListener('devicemotion', onMotion)
    const check = setTimeout(() => { if (!heard) { setMode('tap'); setMessage('No motion sensor here, so tap for each compression.') } }, 1500)
    return () => { window.removeEventListener('devicemotion', onMotion); clearTimeout(check) }
  }, [mode, phase])

  // A click track at 110 a minute, right in the middle of the target.
  useEffect(() => {
    if (phase !== 'live' || !beat) return undefined
    const audio = new AudioContext()
    let next = audio.currentTime + 0.1
    const schedule = setInterval(() => {
      while (next < audio.currentTime + 0.3) {
        const tone = audio.createOscillator()
        const volume = audio.createGain()
        tone.frequency.value = 880
        volume.gain.setValueAtTime(0.25, next)
        volume.gain.exponentialRampToValueAtTime(0.001, next + 0.06)
        tone.connect(volume).connect(audio.destination)
        tone.start(next)
        tone.stop(next + 0.07)
        next += 60 / 110
      }
    }, 100)
    return () => { clearInterval(schedule); audio.close().catch(() => {}) }
  }, [beat, phase])

  if (phase === 'done') {
    return (
      <Done title="CPR Rhythm" done={result.inZone} total={100} note={`${result.inZone}% of the time at ${TARGET[0]} to ${TARGET[1]} a minute`} onAgain={() => setPhase('setup')} onExit={onExit}>
        <div className="st-stats"><Stat value={result.average ?? '–'} label="average a minute" /><Stat value={result.count} label="compressions" /><Stat value={`${result.longestPause}s`} label="longest stop" /></div>
        <p className="st-muted">{result.longestPause > 5 ? 'Keep every stop under 5 seconds.' : 'Your pauses stayed short.'} This measures speed only. Have a partner or manikin check depth (at least 2 inches) and full recoil.</p>
      </Done>
    )
  }
  if (phase === 'setup') {
    return (
      <div className="st-panel lb-round">
        <div className="st-session-top"><div className="ph-eye">CPR Rhythm Trainer</div><button type="button" className="st-link" onClick={onExit}>Exit</button></div>
        <h2>Two minutes at 100 to 120</h2>
        <p className="st-muted">Hold your phone flat under your hands and compress a firm pillow, cushion, or manikin. HOSA+ feels each push. Hold on tight, and never practice compressions on a real person.</p>
        <label className="bd-share"><input type="checkbox" checked={beat} onChange={(e) => setBeat(e.target.checked)} /> <span>Play a beat at 110 (turn it off once you know the rhythm)</span></label>
        {message && <p className="st-error" role="alert">{message}</p>}
        <div className="st-actions"><button type="button" className="btn btn-p" onClick={() => begin('motion')}>Use my phone&apos;s motion</button><button type="button" className="btn btn-o" onClick={() => begin('tap')}>Tap instead</button></div>
      </div>
    )
  }
  const zone = zoneOf(live.rate)
  return (
    <div className={`lb-cpr ${zone}`}>
      <div className="st-session-top"><strong role="timer">{clock(live.left)}</strong><button type="button" className="st-link" onClick={() => finish.current()}>Stop</button></div>
      <button type="button" className="lb-push" onPointerDown={mode === 'tap' ? push : undefined} onKeyDown={(e) => { if (mode === 'tap' && !e.repeat && [' ', 'Enter'].includes(e.key)) { e.preventDefault(); push() } }}>
        <span>{live.rate ?? '--'}</span><small>a minute</small>
      </button>
      <p role="status">{SAY[zone]}</p>
      <div className="lb-zone"><i style={{ left: `${Math.min(100, Math.max(0, ((live.rate ?? 60) - 60) / 1))}%` }} /></div>
      <p>{live.count} compressions{mode === 'tap' ? ' · tap the circle or press space' : ''}</p>
      {message && <p>{message}</p>}
    </div>
  )
}
function Stat({ value, label }) { return <div className="st-stat"><strong>{value}</strong><span>{label}</span></div> }
