import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import BiotechBench from '../components/labs/BiotechBench.jsx'
import CprTrainer from '../components/labs/CprTrainer.jsx'
import { CodeBlue, LinkUp } from '../components/labs/DeckGames.jsx'
import EvidenceRoom from '../components/labs/EvidenceRoom.jsx'
import MathLab from '../components/labs/MathLab.jsx'
import PictureId from '../components/labs/PictureId.jsx'
import { JointAngles, OrderOfDraw, Spatter, Triage } from '../components/labs/QuickDrills.jsx'
import { DebateFloor, ProblemRoom, Spelldown } from '../components/labs/Rooms.jsx'
import VitalsTrainer from '../components/labs/VitalsTrainer.jsx'
import WordForge from '../components/labs/WordForge.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'

const NURSING = ['clinical-nursing', 'nursing-assisting']
const RESCUE = ['cpr-first-aid', 'emergency-medical-technician']
// Every trainer is open to everyone. `events` decides which ones a student sees first.
const TRAINERS = [
  ['codeblue', 'Code Blue', 'Answer fast to keep the heart beating', '♥', CodeBlue, 'all'],
  ['linkup', 'Link Up', 'Sort 16 terms into 4 hidden groups', '⧉', LinkUp, 'all'],
  ['bench', 'Biotech Bench', 'Read gels and dial micropipettes', '⚗', BiotechBench, ['biotechnology', 'clinical-laboratory-science', 'forensic-science']],
  ['math', 'Endless Math', 'New dosage and lab problems every time', '∑', MathLab, ['medical-math', 'pharmacology', 'pharmacy-science', 'biotechnology', 'clinical-laboratory-science', ...NURSING]],
  ['cpr', 'CPR Rhythm Trainer', 'Your phone feels your compressions', '⚡', CprTrainer, [...RESCUE, 'sports-medicine', ...NURSING]],
  ['vitals', 'Vitals Trainer', 'Hear a blood pressure and read the gauge', '◴', VitalsTrainer, [...NURSING, 'emergency-medical-technician', 'sports-medicine', 'occupational-therapy', 'phlebotomy']],
  ['words', 'Word Forge', 'Build and decode medical words', '⌘', WordForge, ['medical-terminology', 'medical-spelling', 'medical-reading', 'dental-terminology', 'pathophysiology', 'human-growth-development', 'surgical-technologist']],
  ['evidence', 'Evidence Room', 'Solve three murder cases', '⌕', EvidenceRoom, ['forensic-science']],
  ['spatter', 'Spatter Angles', 'Calculate the angle of impact', '◭', Spatter, ['forensic-science']],
  ['debate', 'Debate Floor', 'Coin toss, six speeches, argument map', '⚔', DebateFloor, ['biomedical-debate', 'medical-law-ethics', 'health-policy-writing', 'researched-persuasive-writing']],
  ['problem', 'Problem Room', 'Secret problem, 15 minutes to solve it', '✉', ProblemRoom, ['creative-problem-solving', 'medical-innovation']],
  ['draw', 'Order of Draw', 'Fill tubes in the right order', '▮', OrderOfDraw, ['phlebotomy', 'clinical-laboratory-science', 'clinical-nursing']],
  ['triage', 'Triage Rush', '15 seconds to tag each patient', '⚑', Triage, [...RESCUE]],
  ['angles', 'Joint Angles', 'Read joints like a goniometer', '∠', JointAngles, ['sports-medicine', 'occupational-therapy']],
  ['spelldown', 'Spelldown', 'Hear it, spell it, two minutes a word', '✎', Spelldown, ['medical-spelling', 'medical-terminology']],
  ['pictures', 'Picture ID', 'Name real equipment from photos', '▣', PictureId, ['clinical-laboratory-science', 'pharmacy-science', 'surgical-technologist', 'veterinary-science', 'biomedical-equipment', 'biotechnology']],
]

export default function EventLab() {
  const { event, stats, ready, recordRun, flush } = useStudy()
  const [params, setParams] = useSearchParams()
  const open = TRAINERS.find(([id]) => id === params.get('t'))
  const openId = open?.[0]
  const finish = useCallback((done, total, seconds) => { recordRun({ skill: `lab:${openId}`, done, total, seconds }); flush() }, [flush, openId, recordRun])

  if (open) {
    const Trainer = open[4]
    return <Page>{ready ? <Trainer key={openId} onFinish={finish} onExit={() => setParams({})} /> : <p className="st-muted">Loading...</p>}</Page>
  }
  const mine = TRAINERS.filter(([, , , , , events]) => events === 'all' || events.includes(event.id))
  const others = TRAINERS.filter((trainer) => !mine.includes(trainer))
  const card = ([id, name, text, icon]) => {
    const runs = stats.runs.filter((run) => run.skill === `lab:${id}`)
    const best = runs.length ? Math.max(...runs.map((run) => Math.round((run.done / run.total) * 100))) : null
    return <button type="button" key={id} onClick={() => setParams({ t: id })}><i aria-hidden="true">{icon}</i><strong>{name}</strong><span>{text}</span><em>{best === null ? 'New' : `Best ${best}% · ${runs.length}x`}</em></button>
  }
  return (
    <Page>
      <section className="st-hero"><div><h2>Trainers for {event.name}</h2><p>Practice the real thing, not just flashcards. No AI questions used, so play as much as you want.</p></div></section>
      <div className="lb-grid">{mine.map(card)}</div>
      <h3 className="sc-field">More trainers</h3>
      <div className="lb-grid small">{others.map(card)}</div>
    </Page>
  )
}
function Page({ children }) {
  return <div id="v-lab" className="view active st"><div className="ph"><div><div className="ph-eye">Train</div><h1 className="ph-title">Event Lab</h1></div></div>{children}</div>
}
