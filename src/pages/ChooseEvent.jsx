import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { SQT1_EVENTS } from '../data/events.js'
import { chooseEvent } from '../lib/studentEvent.js'

const GROUPS = [
  ['Presentation and project events', (event) => event.kind === 'project'],
  ['Test only', (event) => event.kind !== 'project' && !event.team && event.round2?.tab !== 'Skills'],
  ['Test plus hands-on skills', (event) => event.kind !== 'project' && !event.team && event.round2?.tab === 'Skills'],
  ['Team events with a test', (event) => event.kind !== 'project' && event.team],
]

// Shown once, before the rest of the app, until the student has an event.
export default function ChooseEvent({ status, user, reload }) {
  const { signOut } = useAuth()
  const [step, setStep] = useState('choosing') // choosing | confirming | saving
  const [picked, setPicked] = useState(null)
  const [saveFailed, setSaveFailed] = useState(false)

  async function confirm() {
    setStep('saving')
    setSaveFailed(false)
    try {
      await chooseEvent(user.id, picked.id)
      await reload()
    } catch (error) {
      console.error(error)
      setSaveFailed(true)
      setStep('confirming')
    }
  }

  return (
    <main className="st-choose">
      <div className="st-choose-inner">
        <div className="ph-eye">HOSA+ setup</div>
        {status === 'loading' && <p className="st-muted">Loading your account...</p>}

        {status === 'error' && (
          <div className="st-panel" role="alert">
            <h1>We can&apos;t load your account right now</h1>
            <p className="st-muted">Check your internet connection and try again.</p>
            <button type="button" className="btn btn-p" onClick={reload}>Try again</button>
          </div>
        )}

        {status === 'ready' && step === 'choosing' && (
          <>
            <h1>Which event are you competing in?</h1>
            <p className="st-muted">Everything in the app will be set up for this event. <strong>You can only choose once.</strong></p>
            {GROUPS.map(([title, belongs]) => (
              <section key={title}>
                <h2>{title}</h2>
                <div className="st-choose-grid">
                  {SQT1_EVENTS.filter(belongs).map((event) => (
                    <button type="button" key={event.id} onClick={() => { setPicked(event); setStep('confirming') }}>{event.name}</button>
                  ))}
                </div>
              </section>
            ))}
            <p className="st-muted">Don&apos;t see your event? Ask an officer before you choose, because this can&apos;t be changed later.</p>
          </>
        )}

        {status === 'ready' && step !== 'choosing' && (
          <div className="st-panel">
            <h1>Lock in {picked.name}?</h1>
            <p className="st-muted">This sets up the whole app for {picked.name}. You won&apos;t be able to change it afterwards. If you pick wrong by accident, only an officer can fix it.</p>
            {saveFailed && <p className="st-error" role="alert">That didn&apos;t save. Check your connection and try again.</p>}
            <div className="st-actions">
              <button type="button" className="btn btn-p" onClick={confirm} disabled={step === 'saving'}>
                {step === 'saving' ? 'Saving...' : `Yes, I'm in ${picked.name}`}
              </button>
              <button type="button" className="btn btn-o" onClick={() => setStep('choosing')} disabled={step === 'saving'}>Go back</button>
            </div>
          </div>
        )}
        <button type="button" className="st-link" onClick={signOut}>Log out</button>
      </div>
    </main>
  )
}
