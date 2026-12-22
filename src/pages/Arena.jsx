import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import MembersOnly from '../components/MembersOnly.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { pointsFor, REVEAL, TEAMS, teamScores, whereAt } from '../lib/arena.js'
import { call, chapterError } from '../lib/chapterApi.js'
import { makeQuestion, pickTest } from '../lib/studyEngine.js'

export default function Arena() {
  const [params, setParams] = useSearchParams()
  const game = params.get('g')
  const leave = useCallback(() => setParams({}), [setParams])
  return (
    <div id="v-arena" className="view active st">
      {!game && <div className="ph"><div><div className="ph-eye">Team &amp; chapter</div><h1 className="ph-title">Live Arena</h1></div></div>}
      <MembersOnly what="the Live Arena">{game ? <Game key={game} id={game} onLeave={leave} /> : <Door onOpen={(id) => setParams({ g: id })} />}</MembersOnly>
    </div>
  )
}

/* ── Join or host ── */
function Door({ onOpen }) {
  const { event } = useStudy()
  const [code, setCode] = useState('')
  const [setup, setSetup] = useState({ rounds: 10, seconds: 20, teams: 0 })
  const [state, setState] = useState({})
  async function run(name, args) {
    setState({ busy: true })
    try { onOpen(await call(name, args)) } catch (error) { console.error(error); setState({ error: error.message === 'wrong_code' ? "We can't find that game. Check the code on the big screen." : chapterError(error) }) }
  }
  const choose = (label, key, options) => <fieldset className="ar-pick"><legend>{label}</legend><div className="pl-filters">{options.map(([value, name]) => <button type="button" key={value} aria-pressed={setup[key] === value} onClick={() => setSetup({ ...setup, [key]: value })}>{name}</button>)}</div></fieldset>
  return (
    <>
      <section className="st-hero"><div><h2>One race. Everyone&apos;s own event.</h2><p>Your chapter plays together, but your questions come from {event.name}. Fast right answers and streaks score the most.</p></div></section>
      {state.error && <p className="st-error" role="alert">{state.error}</p>}
      <div className="st-grid two ar-door">
        <form className="st-panel" onSubmit={(e) => { e.preventDefault(); run('arena_join', { game_code: code }) }}>
          <h3>Join a game</h3>
          <label className="st-label" htmlFor="arena-code">Code on the big screen</label>
          <input id="arena-code" className="st-input bd-code" maxLength={6} autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className="btn btn-p" disabled={state.busy || code.trim().length < 4}>Join</button>
        </form>
        <section className="st-panel">
          <h3>Host a game</h3>
          <p className="st-muted">Open this on the computer that&apos;s connected to the projector. Anyone in the chapter can host.</p>
          {choose('Questions', 'rounds', [[5, '5'], [10, '10'], [15, '15'], [20, '20']])}
          {choose('Seconds each', 'seconds', [[15, '15'], [20, '20'], [30, '30'], [40, '40']])}
          {choose('Teams', 'teams', [[0, 'Everyone for themselves'], [2, '2'], [3, '3'], [4, '4']])}
          <button type="button" className="btn btn-p" disabled={state.busy} onClick={() => run('arena_create', { game_rounds: setup.rounds, game_seconds: setup.seconds, game_teams: setup.teams })}>Open the arena</button>
        </section>
      </div>
    </>
  )
}

/* ── A running game ── */
function Game({ id, onLeave }) {
  const { ready } = useStudy()
  const [game, setGame] = useState(null)
  const [error, setError] = useState('')
  const [now, setNow] = useState(0) // the server's clock
  const [screen, setScreen] = useState('auto')
  const shift = useRef(0)
  const stage = useRef(null)

  const load = useCallback(async () => {
    const sent = Date.now()
    try {
      const found = await call('arena_state', { game: id })
      const back = Date.now()
      shift.current = new Date(found.now).getTime() - (sent + back) / 2
      setGame(found)
      setNow(back + shift.current)
      setError('')
    } catch (problem) {
      console.error(problem)
      setError(problem.message === 'wrong_code' ? 'That game is over or was removed.' : chapterError(problem))
    }
  }, [id])

  const at = game ? whereAt(game, now) : { phase: 'loading' }
  const { phase, round } = at
  useEffect(() => { const start = setTimeout(load, 0); return () => clearTimeout(start) }, [load])
  useEffect(() => { const timer = setInterval(() => setNow(Date.now() + shift.current), 200); return () => clearInterval(timer) }, [])
  const isHost = game?.is_host
  useEffect(() => {
    // The big screen checks often. Phones check in the lobby, then once per answer, spread out so they don't all ask at once.
    if (phase === 'lobby' || (isHost && phase !== 'over')) { const timer = setInterval(load, isHost ? 2000 : 3000); return () => clearInterval(timer) }
    if (phase === 'reveal' || phase === 'over') { const timer = setTimeout(load, 700 + Math.random() * 1800); return () => clearTimeout(timer) }
    return undefined
  }, [phase, round, isHost, load])

  if (error && !game) return <section className="st-panel"><p className="st-error" role="alert">{error}</p><button type="button" className="btn btn-p" onClick={onLeave}>Back</button></section>
  if (!game || !ready) return <p className="st-muted" role="status">Loading the arena...</p>
  const playing = Boolean(game.me)
  const big = screen === 'big' || (screen === 'auto' && isHost && !playing)
  return (
    <div ref={stage} className="ar-stage">
      <div className="ar-top">
        <strong>Live Arena</strong>
        {(phase === 'question' || phase === 'reveal') && <span>Question {round} of {game.rounds}</span>}
        <div>{big && document.fullscreenEnabled && <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current.requestFullscreen())}>Full screen</button>}{isHost && playing && <button type="button" onClick={() => setScreen(big ? 'play' : 'big')}>{big ? 'Play on this screen' : 'Big screen'}</button>}<button type="button" onClick={() => { if (phase === 'over' || window.confirm('Leave this game?')) onLeave() }}>Leave</button></div>
      </div>
      {error && <p className="ar-warn" role="alert">Connection trouble. Keep playing, and we&apos;ll catch up.</p>}
      {phase === 'over' ? <Results game={game} onLeave={onLeave} />
        : phase === 'lobby' ? <Lobby game={game} big={big} load={load} onError={setError} onPlay={() => setScreen('play')} />
          : (big || !playing) && <BigScreen game={game} at={at} />}
      {/* Kept mounted from the lobby on, so each student's questions and streak carry through. */}
      {playing && phase !== 'over' && <Player game={game} at={at} hidden={big || phase === 'lobby'} />}
    </div>
  )
}

function Lobby({ game, big, load, onError, onPlay }) {
  const [busy, setBusy] = useState(false)
  async function run(name, args) {
    setBusy(true)
    try { await call(name, args); await load(); return true } catch (error) { console.error(error); onError(chapterError(error)); return false } finally { setBusy(false) }
  }
  return (
    <div className="ar-lobby">
      <p>{big ? 'On your phone, open HOSA Plus, tap Live Arena, and enter' : 'You\'re in. Watch the big screen.'}</p>
      <div className="ar-code">{game.code}</div>
      {game.me?.team > 0 && !big && <p className="ar-side" style={{ background: TEAMS[game.me.team].color }}>You&apos;re on {TEAMS[game.me.team].name}</p>}
      <p>{game.players.length} {game.players.length === 1 ? 'player' : 'players'} ready</p>
      <ul className="ar-names">{game.players.map(([name, team, , , mine], index) => <li key={name + index} className={mine ? 'me' : ''} style={team ? { background: TEAMS[team].color } : undefined}>{name}</li>)}</ul>
      {game.is_host && (
        <div className="ar-actions">
          <button type="button" className="ar-go" disabled={busy || !game.players.length} onClick={() => run('arena_start', { game: game.id })}>Start the race</button>
          {!game.me && <button type="button" disabled={busy} onClick={async () => { if (await run('arena_join', { game_code: game.code })) onPlay() }}>Play on this device too</button>}
        </div>
      )}
    </div>
  )
}

function Player({ game, at, hidden }) {
  const { event, cards, recordAnswer, recordRun, flush } = useStudy()
  const [questions] = useState(() => {
    const list = pickTest(cards, event.plan, game.rounds)
    // Small decks repeat rather than run out.
    return Array.from({ length: game.rounds }, (_, i) => list[i % list.length]).map((card) => ({ card, ...makeQuestion(card, cards) }))
  })
  const [answers, setAnswers] = useState({}) // round -> { picked, right, points }
  const { phase, round, left } = at
  const latest = useRef({ answers, recordRun, flush })
  useEffect(() => { latest.current = { answers, recordRun, flush } })
  useEffect(() => () => {
    // The game ended or the student left: count it as practice.
    const mine = Object.values(latest.current.answers)
    if (!mine.length) return
    latest.current.recordRun({ skill: 'arena', done: mine.filter((answer) => answer.right).length, total: mine.length, seconds: 0 })
    latest.current.flush()
  }, [])
  if (hidden) return null
  if (phase === 'countdown') return <div className="ar-count" role="timer" key={left}>{left}</div>

  const question = questions[round - 1]
  const mine = answers[round]
  let streak = 0
  for (let i = round - (mine ? 0 : 1); i > 0 && answers[i]?.right; i -= 1) streak += 1
  const place = game.players.findIndex((player) => player[4]) + 1

  function answer(option) {
    if (mine || phase !== 'question') return
    const right = option === question.answer
    const points = right ? pointsFor(left, game.seconds, streak + 1) : 0
    setAnswers((current) => ({ ...current, [round]: { picked: option, right, points } }))
    navigator.vibrate?.(right ? 60 : [40, 60, 40])
    recordAnswer(question.card, right ? 'correct' : 'wrong')
    call('arena_answer', { game: game.id, round_number: round, points, is_right: right }).catch((error) => console.error('Answer was not counted:', error))
  }
  const reveal = phase === 'reveal'
  return (
    <div className="ar-play">
      <div className={`ar-clock${!reveal && left < 6 ? ' low' : ''}`} role="timer" aria-label={reveal ? 'Next question soon' : `${Math.ceil(left)} seconds left`}><span style={{ width: `${(left / (reveal ? REVEAL : game.seconds)) * 100}%` }} /></div>
      <div className="ar-line"><b>{Object.values(answers).reduce((sum, item) => sum + item.points, 0).toLocaleString()} points</b>{streak > 1 && <em>{streak} in a row 🔥</em>}{place > 0 && round > 1 && <span>#{place} of {game.players.length}</span>}</div>
      <h2>{question.prompt}</h2>
      <div className="ar-options">{question.options.map((option, index) => <button type="button" key={option} disabled={Boolean(mine) || reveal} className={`c${index} ${reveal ? (option === question.answer ? 'right' : option === mine?.picked ? 'wrong' : 'dim') : mine ? (option === mine.picked ? 'mine' : 'dim') : ''}`} onClick={() => answer(option)}>{option}</button>)}</div>
      <p className="ar-note" role="status">{reveal ? (mine ? (mine.right ? `Right! +${mine.points.toLocaleString()}` : 'Not this time.') : "Time's up.") : mine ? 'Locked in. Look up at the big screen.' : ''}{reveal && question.card.why ? ` ${question.card.why}` : ''}</p>
    </div>
  )
}

function BigScreen({ game, at }) {
  if (at.phase === 'countdown') return <div className="ar-count" role="timer" key={at.left}>{at.left}</div>
  const reveal = at.phase === 'reveal'
  const top = Math.max(1, ...game.players.map((player) => player[2]))
  const teams = teamScores(game.players, game.teams)
  const best = Math.max(1, ...teams.map((team) => team.score))
  return (
    <div className="ar-board">
      <div className={`ar-clock${!reveal && at.left < 6 ? ' low' : ''}`}><span style={{ width: `${(at.left / (reveal ? REVEAL : game.seconds)) * 100}%` }} /></div>
      <div className="ar-bigtime" role="timer">{reveal ? 'Look at your phone for the answer' : Math.ceil(at.left)}</div>
      {game.teams > 0 && <ul className="ar-teams">{teams.map(({ team, score }) => <li key={team}><span>{TEAMS[team].name}</span><i style={{ width: `${Math.max(3, (score / best) * 100)}%`, background: TEAMS[team].color }} /><b>{score.toLocaleString()}</b></li>)}</ul>}
      <ol className="ar-race">{game.players.slice(0, 10).map(([name, team, score, , mine], index) => <li key={name + index} className={mine ? 'me' : ''}><span>{index + 1}. {name}</span><i style={{ width: `${Math.max(2, (score / top) * 100)}%`, background: team ? TEAMS[team].color : undefined }} /><b>{score.toLocaleString()}</b></li>)}</ol>
    </div>
  )
}

function Results({ game, onLeave }) {
  const [closing, setClosing] = useState(false)
  const [first, second, third] = game.players
  const teams = teamScores(game.players, game.teams)
  const place = game.players.findIndex((player) => player[4]) + 1
  const spot = (player, rank) => player && <div className={`p${rank}`}><strong>{player[0]}</strong><span>{player[2].toLocaleString()}</span><b>{rank}</b></div>
  return (
    <div className="ar-end">
      <div className="ar-confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.22}s`, background: ['#fbbf24', '#34d399', '#60a5fa', '#f472b6'][i % 4] }} />)}</div>
      <h2>{game.teams > 0 && teams[0]?.score ? `${TEAMS[teams[0].team].name} team wins!` : first?.[2] ? `${first[0]} wins!` : 'Good game!'}</h2>
      <div className="ar-podium">{spot(second, 2)}{spot(first, 1)}{spot(third, 3)}</div>
      {place > 0 && <p>You finished #{place} of {game.players.length} with {game.me.correct} of {game.rounds} right.</p>}
      <p className="ar-small">Missed questions will come back in your study sessions.</p>
      <div className="ar-actions">
        {game.is_host && !game.ended && <button type="button" disabled={closing} onClick={async () => { setClosing(true); await call('arena_end', { game: game.id }).catch(console.error); onLeave() }}>Close the game</button>}
        <button type="button" className="ar-go" onClick={onLeave}>{game.is_host ? 'New game' : 'Done'}</button>
      </div>
    </div>
  )
}
