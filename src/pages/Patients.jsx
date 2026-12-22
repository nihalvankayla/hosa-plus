import { useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useStudy } from '../contexts/StudyContext.jsx'
import { ACTIONS, PATIENTS } from '../data/patients.js'
import { PATIENT_EVENTS } from '../data/tools.js'
import { clock } from '../lib/clock.js'
import { act, begin, danger, grade, look, tick } from '../lib/patientSim.js'

const NAMES = { hr: ['Pulse', ''], bp: ['Blood pressure', ''], spo2: ['Oxygen', '%'], rr: ['Breathing', '/min'] }

export default function Patients() {
  const { event, stats, recordRun, flush } = useStudy()
  const [patient, setPatient] = useState(null)
  const bestOf = (id) => { const runs = stats.runs.filter((run) => run.skill === `patient:${id}`); return runs.length ? Math.max(...runs.map((run) => Math.round((run.done / run.total) * 100))) : null }

  if (!PATIENT_EVENTS.includes(event.id)) return <Navigate to="/dashboard" replace />
  return (
    <div id="v-patients" className="view active st">
      <div className="ph"><div><div className="ph-eye">{event.name}</div><h1 className="ph-title">Virtual Patients</h1></div></div>
      {patient ? (
        <Bedside key={patient.id + patient.round} patient={patient} onDone={(done, total, seconds) => { recordRun({ skill: `patient:${patient.id}`, done, total, seconds }); flush() }}
          onAgain={() => setPatient({ ...patient, round: Date.now() })} onExit={() => setPatient(null)} />
      ) : (
        <>
          <section className="st-hero"><div><h2>The clock is running. So is their heart.</h2><p>Each patient trains one of your skills. Vital signs change every second based on what you do, so find the problem, treat it in time, and hand off.</p></div></section>
          <div className="vp-list">
            {PATIENTS.map((item) => {
              const best = bestOf(item.id)
              return <button type="button" key={item.id} onClick={() => setPatient(item)}><em>{item.skill[event.id]}</em><strong>{item.title}</strong><span>{item.who} · {item.level}</span><p>{item.scene}</p><b>{best === null ? 'Not tried' : `Best ${best}%`}</b></button>
            })}
          </div>
          <p className="st-muted">Made-up patients for practice only. In a real emergency, call 911 and do only what you&apos;re trained to do.</p>
        </>
      )}
    </div>
  )
}

function Bedside({ patient, onDone, onAgain, onExit }) {
  const [run, setRun] = useState(() => begin(patient))
  const [group, setGroup] = useState('Assess')
  const feed = useRef(null)
  const saved = useRef(false)
  const ended = Boolean(run.ended)

  useEffect(() => {
    if (ended) return undefined
    const timer = setInterval(() => { if (document.visibilityState === 'visible') setRun((current) => tick(patient, current, 0.5)) }, 500)
    return () => clearInterval(timer)
  }, [ended, patient])
  useEffect(() => { if (feed.current) feed.current.scrollTop = feed.current.scrollHeight }, [run.log.length])
  useEffect(() => {
    if (!ended || saved.current) return
    saved.current = true
    const score = grade(patient, run)
    onDone(score.earned, score.possible, Math.round(run.t))
  }, [ended, onDone, patient, run])

  if (ended) return <Debrief patient={patient} run={run} onAgain={onAgain} onExit={onExit} />
  const seen = run.done.has('monitor')
  const { vitals } = run
  return (
    <div className="vp-room">
      <section className="vp-monitor" aria-label="Patient monitor">
        <div className="vp-head"><div><strong>{patient.who}</strong><small>{patient.title}</small></div><b role="timer">{clock(Math.floor(run.t))}</b></div>
        <Trace rate={vitals.hr} on={seen} />
        <div className="vp-numbers">
          {Object.entries(NAMES).map(([key, [label, unit]]) => {
            const value = key === 'bp' ? `${Math.round(vitals.sys)}/${Math.round(vitals.dia)}` : Math.round(vitals[key])
            const alarm = seen && danger(key === 'bp' ? 'sys' : key, key === 'bp' ? vitals.sys : vitals[key])
            return <div key={key} className={`${key}${alarm ? ' alarm' : ''}`}><small>{label}</small><strong>{seen ? value : '--'}</strong><i>{seen ? unit : ''}</i></div>
          })}
        </div>
        <p className="vp-look" role="status">{look(patient, vitals, run.done)}</p>
        {!seen && <p className="vp-hint">Attach the monitor to see numbers.</p>}
      </section>
      <section className="vp-side">
        <div className="vp-feed" ref={feed} role="log">{run.log.map((entry, index) => <p key={index} className={entry.kind}><small>{clock(Math.floor(entry.t))}</small>{entry.text}</p>)}</div>
        <div className="vp-tabs" role="tablist" aria-label="Actions">{Object.keys(ACTIONS).map((name) => <button type="button" role="tab" key={name} aria-selected={group === name} onClick={() => setGroup(name)}>{name}</button>)}</div>
        <div className="vp-actions">{ACTIONS[group].map(([id, label, cost]) => <button type="button" key={id} className={run.done.has(id) ? 'done' : ''} onClick={() => setRun((current) => act(patient, current, id))}>{label}<small>{cost}s</small></button>)}</div>
        <button type="button" className="st-link" onClick={() => { if (window.confirm('Leave this patient?')) onExit() }}>Leave</button>
      </section>
    </div>
  )
}

const ENDINGS = { saved: ['Patient stable', 'You treated the cause and handed off to EMS.'], early: ['Handed off too soon', 'EMS took over before the main problem was treated.'], crashed: ['You lost the patient', 'It happens in practice so it doesn\'t happen for real. Look at what came late.'], time: ['EMS took over', 'You ran out of time. Hand off sooner once the patient is stable.'] }
function Debrief({ patient, run, onAgain, onExit }) {
  const score = grade(patient, run)
  const [title, text] = ENDINGS[run.ended]
  return (
    <div className="st-panel lb-round">
      <div className="ph-eye">{patient.title}</div>
      <div className="pf-score"><div className="pf-ring" style={{ '--p': score.percent, '--c': run.ended === 'saved' ? '#059669' : 'var(--maroon)' }}><strong>{score.percent}%</strong></div><div><h2>{title}</h2><p>{text}</p></div></div>
      <h3>What mattered</h3>
      <ul className="vp-debrief">{score.items.map((item) => <li key={item.id} className={item.earned === item.points ? 'good' : item.earned ? 'late' : 'missed'}><b>{item.earned}/{item.points}</b><div><strong>{item.label}</strong><small>{item.at === undefined ? 'Not done' : `At ${clock(Math.round(item.at))}`} · best before {clock(item.by)}</small><span>{item.why}</span></div></li>)}</ul>
      {score.harms.length > 0 && <><h3>Choices that hurt (-10 each)</h3><ul className="vp-debrief">{score.harms.map((harm) => <li key={harm} className="missed"><b>-10</b><div><span>{harm}</span></div></li>)}</ul></>}
      <div className="st-actions"><button type="button" className="btn btn-p" onClick={onAgain}>Try again</button><button type="button" className="btn btn-o" onClick={onExit}>More patients</button></div>
    </div>
  )
}

// A moving heart trace, drawn to match the current pulse. Flat when there is none.
function Trace({ rate, on }) {
  const canvas = useRef(null)
  const live = useRef({ rate, on })
  useEffect(() => { live.current = { rate, on } })
  useEffect(() => {
    const view = canvas.current
    const pen = view.getContext('2d')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const width = view.width
    const height = view.height
    let x = 0
    let phase = 0
    let last = performance.now()
    let y = height / 2
    let frame
    const shape = (p) => {
      const bump = (at, wide, tall) => tall * Math.exp(-(((p - at) / wide) ** 2))
      return bump(0.18, 0.035, 0.12) - bump(0.275, 0.012, 0.16) + bump(0.3, 0.014, 1) - bump(0.33, 0.014, 0.3) + bump(0.55, 0.06, 0.22)
    }
    pen.fillStyle = '#03110c'
    pen.fillRect(0, 0, width, height)
    const draw = (now) => {
      const gone = Math.min(50, now - last)
      last = now
      const steps = Math.max(1, Math.round((gone / 1000) * 150))
      for (let i = 0; i < steps; i += 1) {
        const { rate: beats, on: shown } = live.current
        phase = (phase + (beats / 60) / 150) % 1
        const next = shown ? height * 0.66 - (beats > 5 ? shape(phase) : (Math.random() - 0.5) * 0.05) * height * 0.52 : height * 0.66
        pen.fillStyle = '#03110c'
        pen.fillRect(x, 0, 16, height)
        pen.strokeStyle = shown ? '#4ade80' : '#1f4d38'
        pen.lineWidth = 2.4
        pen.beginPath()
        pen.moveTo(x, y)
        pen.lineTo(x + 1.4, next)
        pen.stroke()
        x += 1.4
        y = next
        if (x > width) x = 0
      }
      if (!calm) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas ref={canvas} className="vp-trace" width="640" height="120" aria-hidden="true" />
}
