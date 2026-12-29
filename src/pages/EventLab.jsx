import { Suspense } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useStudy } from '../contexts/StudyContext.jsx'
import { GAMES, trainersFor } from '../data/trainers.js'
import { lazyPage } from '../lib/lazyPage.js'

// Each trainer loads on its own, so opening Event Lab doesn't download all of them.
const from = (load, name = 'default') => lazyPage(() => load().then((file) => ({ default: file[name] })))
const games = () => import('../components/labs/DeckGames.jsx')
const drills = () => import('../components/labs/QuickDrills.jsx')
const rooms = () => import('../components/labs/Rooms.jsx')
const desk = () => import('../components/labs/CaseDesk.jsx')
const SCREENS = {
  codeblue: from(games, 'CodeBlue'), linkup: from(games, 'LinkUp'),
  bench: from(() => import('../components/labs/BiotechBench.jsx')), math: from(() => import('../components/labs/MathLab.jsx')), cpr: from(() => import('../components/labs/CprTrainer.jsx')),
  vitals: from(() => import('../components/labs/VitalsTrainer.jsx')), words: from(() => import('../components/labs/WordForge.jsx')), evidence: from(() => import('../components/labs/EvidenceRoom.jsx')),
  pictures: from(() => import('../components/labs/PictureId.jsx')), diagnosis: from(() => import('../components/labs/Diagnosis.jsx')), teeth: from(() => import('../components/labs/ToothChart.jsx')),
  spatter: from(drills, 'Spatter'), draw: from(drills, 'OrderOfDraw'), triage: from(drills, 'Triage'), angles: from(drills, 'JointAngles'),
  debate: from(rooms, 'DebateFloor'), problem: from(rooms, 'ProblemRoom'), spelldown: from(rooms, 'Spelldown'),
  label: from(desk, 'FoodLabelLab'), growth: from(desk, 'GrowthLine'), clock: from(desk, 'SymptomClock'), rulings: from(desk, 'RulingRoom'), records: from(desk, 'DataDesk'), manager: from(desk, 'ManagerDesk'), gaps: from(desk, 'HealthGapLab'),
}

export default function EventLab() {
  const { event, stats, ready, recordRun, flush } = useStudy()
  const [params, setParams] = useSearchParams()
  const mine = trainersFor(event.id)
  const open = [...mine, ...GAMES].find(([id]) => id === params.get('t'))
  const openId = open?.[0]
  const finish = (done, total, seconds) => { recordRun({ skill: `lab:${openId}`, done, total, seconds }); flush() }

  if (open) {
    const Trainer = SCREENS[openId]
    return <Page event={event}>{ready ? <Suspense fallback={<p className="st-muted">Loading...</p>}><Trainer key={openId} onFinish={finish} onExit={() => setParams({})} /></Suspense> : <p className="st-muted">Loading...</p>}</Page>
  }
  if (!mine.length) return <Navigate to="/dashboard" replace />
  const card = ([id, name, text, icon]) => {
    const runs = stats.runs.filter((run) => run.skill === `lab:${id}`)
    const best = runs.length ? Math.max(...runs.map((run) => Math.round((run.done / run.total) * 100))) : null
    return <button type="button" key={id} onClick={() => setParams({ t: id })}><i aria-hidden="true">{icon}</i><strong>{name}</strong><span>{text}</span><em>{best === null ? 'New' : `Best ${best}% · ${runs.length}x`}</em></button>
  }
  return (
    <Page event={event}>
      <section className="st-hero"><div><h2>{mine.length === 1 ? 'A trainer' : `${mine.length} trainers`} made for {event.name}</h2><p>Practice what your event really tests. No AI questions used, so go as long as you want.</p></div></section>
      <div className="lb-grid">{mine.map(card)}</div>
      <h3 className="sc-field">Quick games with your {event.name} cards</h3>
      <div className="lb-grid small">{GAMES.map(card)}</div>
    </Page>
  )
}
function Page({ event, children }) {
  return <div id="v-lab" className="view active st"><div className="ph"><div><div className="ph-eye">{event.name}</div><h1 className="ph-title">Event Lab</h1></div></div>{children}</div>
}
