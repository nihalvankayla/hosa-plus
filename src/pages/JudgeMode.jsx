import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ScoreResult from '../components/perform/ScoreResult.jsx'
import ScoreSheet from '../components/perform/ScoreSheet.jsx'
import { loadTeam } from '../lib/chapter.js'
import { useAccount } from '../contexts/AccountContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { loadSheets, possible } from '../data/sheets.js'
import { call, chapterError, isNotReady } from '../lib/chapterApi.js'
import { openTicket } from '../lib/judging.js'
import { attemptsAt, percentOf } from '../lib/scores.js'

const shown = (error) => Object.assign(error, { shown: chapterError(error) })

export default function JudgeMode() {
  const { isPreview } = useAccount()
  const { event, stats, recordRun } = useStudy()
  const [params, setParams] = useSearchParams()
  const [sheets, setSheets] = useState(null)
  const [judgings, setJudgings] = useState([])
  const [view, setView] = useState({ name: 'home' }) // home | self | waiting | result | judging | sent
  const [error, setError] = useState('')
  const tab = params.get('tab') === 'judge' ? 'judge' : 'perform'

  const load = useCallback(() => call('my_judgings').then((found) => { setJudgings(found); return found })
    .catch((problem) => { if (!isNotReady(problem)) console.error(problem); return [] }), [])
  useEffect(() => {
    loadSheets(event.id).then(setSheets).catch((problem) => { console.error(problem); setError("The score sheets didn't load. Refresh the page to try again.") })
    load()
  }, [event.id, load])

  // Until the database is ready, self-scores still count as practice on this account.
  const localRuns = stats.runs.filter((run) => run.skill.startsWith('sheet:'))
  const sheetOf = (id) => sheets?.find((sheet) => sheet.id === id)

  async function saveSelf(sheet, items, comments, seconds) {
    const total = items.reduce((sum, item) => sum + item[2], 0)
    const mine = { id: 'local', sheet_id: sheet.id, items, comments, seconds, total, possible: possible(sheet), judge: 'You', done: true, at: new Date().toISOString() }
    recordRun({ skill: `sheet:${sheet.id}`, done: total, total: mine.possible, seconds })
    try {
      if (!isPreview) await call('judge_myself', { sheet: sheet.id, scores: items, note: comments, took: seconds })
    } catch (problem) {
      if (!isNotReady(problem)) throw shown(problem)
    }
    const found = await load()
    setView({ name: 'result', judging: found.find((item) => item.done) || mine })
  }

  async function askPartner(sheet) {
    if (isPreview) { setError('You are only trying this event. Switch back to your own event to get judged.'); return }
    setError('')
    try {
      const { id, code } = await call('start_judging', { sheet: sheet.id })
      setView({ name: 'waiting', id, code, sheet })
    } catch (problem) {
      console.error(problem)
      setError(chapterError(problem))
    }
  }

  const finished = useCallback((judging) => {
    recordRun({ skill: `sheet:${judging.sheet_id}`, done: judging.total, total: judging.possible, seconds: judging.seconds || 0 })
    setView({ name: 'result', judging })
  }, [recordRun])

  const home = () => { setView({ name: 'home' }); setError('') }
  if (view.name === 'self') return <Page><ScoreSheet key={view.sheet.id} sheet={view.sheet} onExit={home} onSubmit={(...args) => saveSelf(view.sheet, ...args)} /></Page>
  if (view.name === 'waiting') return <Page><Waiting {...view} load={load} onDone={finished} onExit={home} /></Page>
  if (view.name === 'result') {
    return (
      <Page>
        <ScoreResult judging={view.judging} sheet={sheetOf(view.judging.sheet_id)} judgings={judgings}>
          <div className="st-actions"><button type="button" className="btn btn-p" onClick={home}>Back to Judge Mode</button></div>
        </ScoreResult>
      </Page>
    )
  }

  return (
    <Page>
      <div className="st-tabs" role="tablist" aria-label="Judge Mode">
        {[['perform', 'Get judged'], ['judge', 'Judge someone']].map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setParams(id === 'perform' ? {} : { tab: id }, { replace: true })}>{label}</button>)}
      </div>
      {error && <p className="st-error" role="alert">{error}</p>}
      {tab === 'judge' && <JudgeSomeone />}
      {tab === 'perform' && (
        <>
          <section className="st-hero"><div><h2>Practice on the real score sheet</h2><p>Press &quot;Get a judge&quot; and tell a partner your code. They score you on their phone with HOSA&apos;s point values, and you see exactly where you lost points.</p></div></section>
          {!sheets && !error && <p className="st-muted">Loading score sheets...</p>}
          {sheets && !sheets.length && <section className="st-panel"><h3>Your event is test only</h3><p className="st-muted">Judges don&apos;t score {event.name}, but your classmates need you. Open &quot;Judge someone&quot; and enter their code.</p></section>}
          <div className="pf-cards">
            {sheets?.map((sheet) => {
              const tries = attemptsAt(judgings, sheet.id)
              const last = tries.at(-1) || localRuns.filter((run) => run.skill === `sheet:${sheet.id}`).map((run) => ({ total: run.done, possible: run.total })).at(-1)
              return (
                <article key={sheet.id} className="st-panel">
                  <div className="pf-cardtop"><div><h3>{sheet.name}</h3><p className="st-muted">{sheet.items.length} items · {possible(sheet)} points{sheet.minutes ? ` · ${sheet.minutes} min` : ''}</p></div>{last && <strong className="pf-last">{percentOf(last)}%<small>last</small></strong>}</div>
                  <div className="st-actions">
                    <button type="button" className="btn btn-p" onClick={() => askPartner(sheet)}>Get a judge</button>
                    <button type="button" className="btn btn-o" onClick={() => setView({ name: 'self', sheet })}>Judge myself</button>
                    {tries.length > 0 && <button type="button" className="st-link" onClick={() => setView({ name: 'result', judging: tries.at(-1) })}>See last score</button>}
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </Page>
  )
}

function Page({ children }) {
  return <div id="v-judge" className="view active st"><div className="ph"><div><div className="ph-eye">Perform</div><h1 className="ph-title">Judge Mode</h1></div></div>{children}</div>
}

// The performer's screen: a big code, then the score as soon as the judge finishes.
function Waiting({ id, code, sheet, load, onDone, onExit }) {
  const [judge, setJudge] = useState(null)
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      const mine = (await load()).find((item) => item.id === id)
      if (mine?.judge) setJudge(mine.judge)
      if (mine?.done) onDone(mine)
    }
    const timer = setInterval(check, 4000)
    return () => clearInterval(timer)
  }, [id, load, onDone])
  return (
    <section className="pf-waiting">
      <p>{judge ? `${judge} is judging you now` : 'Give this code to your judge'}</p>
      <strong className="pf-bigcode">{code.slice(0, 3)} {code.slice(3)}</strong>
      <p>{judge ? 'Put your phone away and perform. Your score will show up here.' : 'On their phone: Judge Mode, then "Judge someone".'}</p>
      <span className="pf-pulse" aria-hidden="true" />
      <h2>{sheet.name}</h2>
      <button type="button" className="btn pf-light" onClick={onExit}>Close</button>
    </section>
  )
}

export function JudgeSomeone() {
  const [params] = useSearchParams()
  const [code, setCode] = useState(params.get('code') || '')
  const { user, event } = useAccount()
  const [mates, setMates] = useState([])
  const [ticket, setTicket] = useState(null)
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')

  useEffect(() => {
    if (event.team) loadTeam().then((team) => setMates((team?.members || []).filter((member) => member.id !== user.id))).catch((problem) => console.error(problem))
  }, [event.team, user.id])

  async function open(typed) {
    setError('')
    setSent('')
    try {
      setTicket(await openTicket('open_judging', { judge_code: typed }))
      setCode('')
    } catch (problem) {
      console.error(problem)
      setError(problem.shown || chapterError(problem))
    }
  }

  if (ticket) return <LiveSheet ticket={ticket} onDone={() => { setSent(`Sent to ${ticket.performer}. Tell them one thing they did well!`); setTicket(null) }} onExit={() => setTicket(null)} />
  return (
    <form className="st-panel pf-join" onSubmit={(e) => { e.preventDefault(); open(code) }}>
      <h3>Open a score sheet</h3>
      <p className="st-muted">First they press &quot;Get a judge&quot; on their phone. You don&apos;t need to know the event, because the sheet tells you what to look for.</p>
      {mates.length > 0 && <div className="st-actions pf-mates">{mates.map((mate) => <button type="button" key={mate.id} className="btn btn-p" onClick={() => open(mate.code)}>Judge {mate.name.split(' ')[0]}</button>)}</div>}
      {sent && <p className="pf-pass" role="status">{sent}</p>}
      <label className="st-label" htmlFor="judge-code">{mates.length ? 'Someone else? Type their code' : 'Their code'}</label>
      <input id="judge-code" className="st-input bd-code" autoCapitalize="characters" autoComplete="off" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} />
      {error && <p className="st-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-p" disabled={code.replace(/[^a-z0-9]/gi, '').length !== 6}>Start judging</button>
    </form>
  )
}

export function LiveSheet({ ticket, onDone, onExit }) {
  return (
    <ScoreSheet sheet={ticket.sheet} performer={ticket.performer} onExit={onExit}
      onSubmit={async (items, comments, seconds) => {
        try {
          await call('submit_judging', { judging: ticket.id, scores: items, note: comments, took: seconds })
        } catch (problem) {
          throw shown(problem)
        }
        onDone()
      }} />
  )
}
