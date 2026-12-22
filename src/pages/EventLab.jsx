import { Navigate, useSearchParams } from 'react-router-dom'
import BiotechBench from '../components/labs/BiotechBench.jsx'
import CprTrainer from '../components/labs/CprTrainer.jsx'
import { CodeBlue, LinkUp } from '../components/labs/DeckGames.jsx'
import Diagnosis from '../components/labs/Diagnosis.jsx'
import EvidenceRoom from '../components/labs/EvidenceRoom.jsx'
import MathLab from '../components/labs/MathLab.jsx'
import PictureId from '../components/labs/PictureId.jsx'
import { JointAngles, OrderOfDraw, Spatter, Triage } from '../components/labs/QuickDrills.jsx'
import { DebateFloor, ProblemRoom, Spelldown } from '../components/labs/Rooms.jsx'
import VitalsTrainer from '../components/labs/VitalsTrainer.jsx'
import WordForge from '../components/labs/WordForge.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { GAMES, trainersFor } from '../data/trainers.js'

const SCREENS = {
  codeblue: CodeBlue, linkup: LinkUp, bench: BiotechBench, math: MathLab, cpr: CprTrainer, vitals: VitalsTrainer, words: WordForge, evidence: EvidenceRoom, spatter: Spatter,
  debate: DebateFloor, problem: ProblemRoom, draw: OrderOfDraw, triage: Triage, angles: JointAngles, spelldown: Spelldown, pictures: PictureId, diagnosis: Diagnosis,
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
    return <Page event={event}>{ready ? <Trainer key={openId} onFinish={finish} onExit={() => setParams({})} /> : <p className="st-muted">Loading...</p>}</Page>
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
