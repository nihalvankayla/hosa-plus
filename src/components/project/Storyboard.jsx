import { useState } from 'react'
import { planFor } from '../../data/starters.js'
import { EMPTY, PILLARS, pillarsShown, speechSeconds, STORY_LIMITS, sumSeconds } from '../../lib/project.js'
import { StoryPlayer } from './Player.jsx'
import { listTools, MoveButtons, SaveNote, TimeBar } from './shared.jsx'
import { StartPlan, Tip } from './Starter.jsx'
import { useSection } from './useSection.js'

const HELP = {
  spot: 'Your PSA cannot run past 30 seconds, and the title and credits count. Plan every shot here, then press Play to see how it feels before anyone films.',
  trailer: 'Round one is a 3-minute video that makes judges want the full show. Start with your most exciting moment.',
  show: 'The full show is 10 minutes at most. Plan each scene, who is in it, and what you need, then play it to check the pace.',
}

export default function Storyboard({ event, tab, space, patch }) {
  const [data, save, state] = useSection(tab, EMPTY[tab], space, patch)
  const [playing, setPlaying] = useState(false)
  const limit = STORY_LIMITS[tab]
  const { shots } = data
  const list = listTools(shots, (next) => save({ ...data, shots: next }))
  const total = sumSeconds(shots)
  const shown = pillarsShown(shots)
  const word = tab === 'show' ? 'scene' : 'shot'
  const beats = planFor(event.id, tab)
  const usePlan = () => save({ ...data, shots: beats.map(([beat, seconds]) => ({ id: crypto.randomUUID().slice(0, 8), beat, see: '', say: '', seconds })) })

  return (
    <>
      {playing && <StoryPlayer shots={shots} onClose={() => setPlaying(false)} />}
      <section className="st-panel pb-head">
        <div><p className="st-muted">{HELP[tab]}</p><TimeBar seconds={total} limit={limit} label="planned" /></div>
        <button type="button" className="btn btn-p" disabled={!total} onClick={() => setPlaying(true)}>▶ Play it</button>
      </section>
      {tab === 'spot' && (
        <section className="st-panel pb-pillars">
          <strong>{shown.length} {shown.length === 1 ? 'pillar' : 'pillars'} shown{shown.length < 4 ? `, ${4 - shown.length} more needed` : ''}</strong>
          {PILLARS.map((pillar) => <span key={pillar} className={shown.includes(pillar) ? 'on' : ''}>{shown.includes(pillar) ? '✓ ' : ''}{pillar}</span>)}
          <small>HOSA requires at least four. Tag them on the shots below.</small>
        </section>
      )}
      {!shots.length && <StartPlan beats={beats} word={word} onStart={usePlan} />}
      <ol className="pb-shots">
        {shots.map((shot, index) => {
          const needs = speechSeconds(shot.say)
          return (
            <li key={shot.id} className="st-panel">
              <b>{index + 1}</b>
              <div>
                <Tip beats={beats} beat={shot.beat} />
                <label className="st-label">What we see<textarea className="st-input" rows={2} maxLength={600} value={shot.see || ''} onChange={(e) => list.set(index, { see: e.target.value })} /></label>
                <label className="st-label">What we hear<textarea className="st-input" rows={2} maxLength={1200} value={shot.say || ''} onChange={(e) => list.set(index, { say: e.target.value })} /></label>
                {tab === 'show' && <label className="st-label">Who and what you need<input className="st-input" maxLength={200} placeholder="Maya and Ben, giant phone prop" value={shot.need || ''} onChange={(e) => list.set(index, { need: e.target.value })} /></label>}
                {tab === 'spot' && <div className="pb-tags" role="group" aria-label={`Pillars in shot ${index + 1}`}>{PILLARS.map((pillar) => { const on = shot.pillars?.includes(pillar); return <button type="button" key={pillar} aria-pressed={Boolean(on)} onClick={() => list.set(index, { pillars: on ? shot.pillars.filter((item) => item !== pillar) : [...(shot.pillars || []), pillar] })}>{pillar}</button> })}</div>}
                {needs > (Number(shot.seconds) || 0) && <p className="pb-warn">Those words take about {needs} seconds to say. Add time or cut words.</p>}
              </div>
              <div className="pb-side"><label>Seconds<input className="st-input" type="number" inputMode="numeric" min="0" max={limit} value={shot.seconds} onChange={(e) => list.set(index, { seconds: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)) })} /></label>
                <MoveButtons index={index} count={shots.length} onMove={list.move} onRemove={list.remove} name={`${word} ${index + 1}`} /></div>
            </li>
          )
        })}
      </ol>
      <div className="st-actions"><button type="button" className={shots.length ? 'btn btn-o' : 'btn btn-p'} disabled={shots.length >= 60} onClick={() => list.add({ see: '', say: '', seconds: tab === 'spot' ? 4 : tab === 'trailer' ? 10 : 45 })}>Add a {word}</button></div>
      <SaveNote state={state} />
    </>
  )
}
