import { useEffect, useRef, useState } from 'react'
import { canHear, checkPressure, makePressure, makePulse, readingName } from '../../lib/labs/vitals.js'
import { Done, Round, useRounds, Verdict } from './shared.jsx'

const make = (index) => (index % 3 === 2 ? { type: 'count', ...makePulse() } : { type: 'pressure', ...makePressure() })

export default function VitalsTrainer({ onFinish, onExit }) {
  const rounds = useRounds(6, make, onFinish)
  if (rounds.finished) return <Done title="Vitals Trainer" done={rounds.right} total={rounds.total} onAgain={rounds.again} onExit={onExit} />
  return (
    <Round title="Vitals Trainer" step={rounds.index} total={rounds.total} right={rounds.right} onExit={onExit}>
      {rounds.item.type === 'pressure' ? <Pressure key={rounds.index} patient={rounds.item} onNext={rounds.next} /> : <Count key={rounds.index} item={rounds.item} onNext={rounds.next} />}
    </Round>
  )
}

function thump(audio, at, strength = 1) {
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.frequency.setValueAtTime(95, at)
  tone.frequency.exponentialRampToValueAtTime(45, at + 0.11)
  volume.gain.setValueAtTime(0.0001, at)
  volume.gain.exponentialRampToValueAtTime(0.9 * strength, at + 0.012)
  volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.15)
  tone.connect(volume).connect(audio.destination)
  tone.start(at)
  tone.stop(at + 0.16)
}

function Pressure({ patient, onNext }) {
  const [cuff, setCuff] = useState(0)
  const [phase, setPhase] = useState('ready') // ready | falling | answer | checked
  const [systolic, setSystolic] = useState('')
  const [diastolic, setDiastolic] = useState('')
  const audio = useRef(null)
  useEffect(() => () => { audio.current?.close().catch(() => {}) }, [])

  useEffect(() => {
    if (phase !== 'falling') return undefined
    const sound = audio.current
    const from = performance.now()
    let nextBeat = 0
    const tick = setInterval(() => {
      const seconds = (performance.now() - from) / 1000
      const now = Math.max(0, 200 - seconds * 4) // air out at 4 mmHg a second
      setCuff(now)
      if (seconds >= nextBeat) {
        nextBeat = seconds + 60 / patient.pulse
        if (canHear(patient, now)) thump(sound, sound.currentTime, Math.min(1, 0.45 + (patient.systolic - now) / 40))
      }
      if (now <= Math.max(30, patient.diastolic - 20)) { clearInterval(tick); setPhase('answer') }
    }, 40)
    return () => clearInterval(tick)
  }, [patient, phase])

  const verdict = checkPressure(patient, Number(systolic), Number(diastolic))
  const right = verdict.systolic && verdict.diastolic
  return (
    <>
      <h2 className="st-question">Listen for the blood pressure</h2>
      <p className="st-muted">Use headphones if you can. The first beat is the top number. The last beat is the bottom number.</p>
      <Gauge value={cuff} />
      {phase === 'ready' && <button type="button" className="btn btn-p" onClick={() => { audio.current ||= new AudioContext(); audio.current.resume(); setPhase('falling') }}>Inflate and listen</button>}
      {phase === 'falling' && <p className="st-muted" role="status">Listen... note the needle at the first and last beat.</p>}
      {(phase === 'answer' || phase === 'checked') && (
        <form className="lb-answer" onSubmit={(e) => { e.preventDefault(); setPhase('checked') }}>
          <input className="st-input" inputMode="numeric" aria-label="Systolic" placeholder="Top" disabled={phase === 'checked'} value={systolic} onChange={(e) => setSystolic(e.target.value)} /><span>/</span>
          <input className="st-input" inputMode="numeric" aria-label="Diastolic" placeholder="Bottom" disabled={phase === 'checked'} value={diastolic} onChange={(e) => setDiastolic(e.target.value)} />
          {phase === 'answer' && <><button type="submit" className="btn btn-p" disabled={!systolic || !diastolic}>Check</button><button type="button" className="btn btn-o" onClick={() => setPhase('falling')}>Listen again</button></>}
        </form>
      )}
      {phase === 'checked' && <Verdict right={right} onNext={() => onNext(right)}>It was <b>{patient.systolic}/{patient.diastolic}</b> ({readingName(patient.systolic, patient.diastolic)}). {right ? 'You were within 4 points.' : !verdict.systolic ? 'Your top number was off. Watch for the very first beat.' : 'Your bottom number was off. Keep listening until the sound disappears.'}</Verdict>}
    </>
  )
}

function Gauge({ value }) {
  const angle = -135 + (value / 200) * 270
  return (
    <svg className="lb-gauge" viewBox="0 0 200 200" role="img" aria-label={`Gauge reads ${Math.round(value / 2) * 2}`}>
      <circle cx="100" cy="100" r="94" fill="white" stroke="#042d47" strokeWidth="8" />
      {Array.from({ length: 101 }, (_, i) => {
        const turn = -135 + (i / 100) * 270
        const isTen = i % 5 === 0
        return <line key={i} x1="100" y1={isTen ? 18 : 22} x2="100" y2={i % 10 === 0 ? 34 : 30} stroke="#3a5267" strokeWidth={isTen ? 1.8 : 0.8} transform={`rotate(${turn} 100 100)`} />
      })}
      {Array.from({ length: 11 }, (_, i) => {
        const turn = ((-135 + i * 27 - 90) * Math.PI) / 180
        return <text key={i} x={100 + 56 * Math.cos(turn)} y={104 + 56 * Math.sin(turn)} fontSize="12" fontWeight="600" textAnchor="middle" fill="#0d1a24">{i * 20}</text>
      })}
      <line x1="100" y1="112" x2="100" y2="26" stroke="#ae0000" strokeWidth="3" strokeLinecap="round" transform={`rotate(${angle} 100 100)`} />
      <circle cx="100" cy="100" r="7" fill="#042d47" />
    </svg>
  )
}

function Count({ item, onNext }) {
  const [phase, setPhase] = useState('ready') // ready | live | answer | checked
  const [on, setOn] = useState(false)
  const [left, setLeft] = useState(item.seconds)
  const [text, setText] = useState('')
  const isPulse = item.kind === 'pulse'
  useEffect(() => {
    if (phase !== 'live') return undefined
    const from = performance.now()
    const tick = setInterval(() => {
      const seconds = (performance.now() - from) / 1000
      setLeft(Math.max(0, Math.ceil(item.seconds - seconds)))
      const share = ((seconds * item.rate) / 60) % 1
      setOn(share < (isPulse ? 0.25 : 0.45))
      if (seconds >= item.seconds) { clearInterval(tick); setPhase('answer') }
    }, 30)
    return () => clearInterval(tick)
  }, [isPulse, item, phase])
  const right = Math.abs(Number(text) - item.rate) <= (isPulse ? 4 : 2)
  return (
    <>
      <h2 className="st-question">Count the {isPulse ? 'pulse' : 'breaths'} for 30 seconds</h2>
      <p className="st-muted">Then double it to get the rate per minute.</p>
      <div className={`lb-beat ${isPulse ? 'pulse' : 'breath'}${on ? ' on' : ''}`} aria-hidden="true">{isPulse ? '♥' : ''}</div>
      {phase === 'ready' && <button type="button" className="btn btn-p" onClick={() => setPhase('live')}>Start counting</button>}
      {phase === 'live' && <p className="st-big" role="timer">{left}s</p>}
      {(phase === 'answer' || phase === 'checked') && <form className="lb-answer" onSubmit={(e) => { e.preventDefault(); setPhase('checked') }}><input className="st-input" inputMode="numeric" autoFocus aria-label="Rate per minute" disabled={phase === 'checked'} value={text} onChange={(e) => setText(e.target.value)} /><span>a minute</span>{phase === 'answer' && <button type="submit" className="btn btn-p" disabled={!text}>Check</button>}</form>}
      {phase === 'checked' && <Verdict right={right} onNext={() => onNext(right)}>It was <b>{item.rate} a minute</b>. {isPulse ? (item.rate > 100 ? 'Over 100 is fast (tachycardia).' : item.rate < 60 ? 'Under 60 is slow (bradycardia).' : 'Normal is 60 to 100.') : item.rate > 20 ? 'Over 20 is fast (tachypnea).' : item.rate < 12 ? 'Under 12 is slow (bradypnea).' : 'Normal is 12 to 20.'}</Verdict>}
    </>
  )
}
