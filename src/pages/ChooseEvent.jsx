import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { SQT1_EVENTS } from '../data/events.js'
import { chooseEvent, syncChosenEvent } from '../lib/studentEvent.js'

const GROUPS = [
  ['Test only', (event) => !event.team && event.round2?.tab !== 'Skills'],
  ['Test plus hands-on skills', (event) => !event.team && event.round2?.tab === 'Skills'],
  ['Team events', (event) => event.team],
]

// Shown once, before the rest of the app, until the student has an event.
export default function ChooseEvent() {
  const { signOut } = useAuth()
  const [state, setState] = useState('checking') // checking | choosing | confirming | saving | error
  const [picked, setPicked] = useState(null)
  const [saveFailed, setSaveFailed] = useState(false)

  const check = useCallback(() => {
    syncChosenEvent()
      .then((alreadyChosen) => { if (!alreadyChosen) setState('choosing') })
      .catch((error) => { console.error(error); setState('error') })
  }, [])

  useEffect(() => { check() }, [check])

  async function confirm() {
    setState('saving')
    setSaveFailed(false)
    try {
      await chooseEvent(picked.id)
    } catch (error) {
      console.error(error)
      setSaveFailed(true)
      setState('confirming')
    }
  }

  return (
    <main className="st-choose">
      <div className="st-choose-inner">
        <div className="ph-eye">HOSA+ setup</div>
        {state === 'checking' && <p className="st-muted">Loading your account...</p>}

        {state === 'error' && (
          <div className="st-panel" role="alert">
            <h1>We can&apos;t load your account right now</h1>
            <p className="st-muted">Check your internet connection and try again.</p>
            <button type="button" className="btn btn-p" onClick={() => { setState('checking'); check() }}>Try again</button>
          </div>
        )}

        {state === 'choosing' && (
          <>
            <h1>Which event are you competing in?</h1>
            <p className="st-muted">Your flashcards, tests, and study plan will all be for this event. <strong>You can only choose once.</strong></p>
            {GROUPS.map(([title, belongs]) => (
              <section key={title}>
                <h2>{title}</h2>
                <div className="st-choose-grid">
                  {SQT1_EVENTS.filter(belongs).map((event) => (
                    <button type="button" key={event.id} onClick={() => { setPicked(event); setState('confirming') }}>{event.name}</button>
                  ))}
                </div>
              </section>
            ))}
            <p className="st-muted">Don&apos;t see your event? Presentation events are coming. Ask your advisor before you choose.</p>
          </>
        )}

        {(state === 'confirming' || state === 'saving') && (
          <div className="st-panel">
            <h1>Lock in {picked.name}?</h1>
            <p className="st-muted">This sets up the whole app for {picked.name}. You won&apos;t be able to change it afterwards.</p>
            {saveFailed && <p className="st-error" role="alert">That didn&apos;t save. Check your connection and try again.</p>}
            <div className="st-actions">
              <button type="button" className="btn btn-p" onClick={confirm} disabled={state === 'saving'}>
                {state === 'saving' ? 'Saving...' : `Yes, I'm in ${picked.name}`}
              </button>
              <button type="button" className="btn btn-o" onClick={() => setState('choosing')} disabled={state === 'saving'}>Go back</button>
            </div>
          </div>
        )}
        <button type="button" className="st-link" onClick={signOut}>Log out</button>
      </div>
    </main>
  )
}
