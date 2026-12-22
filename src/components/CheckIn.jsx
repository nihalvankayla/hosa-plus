import { useState } from 'react'
import { useChapter } from '../contexts/ChapterContext.jsx'
import { call, chapterError } from '../lib/chapterApi.js'

// Meeting attendance: an officer shows a code, and members type it in.
export default function CheckIn() {
  const { isMember } = useChapter()
  const [code, setCode] = useState('')
  const [state, setState] = useState({})
  if (!isMember) return null
  async function submit(event) {
    event.preventDefault()
    setState({ busy: true })
    try {
      const title = await call('check_in', { meeting_code: code })
      setState({ done: title })
    } catch (error) {
      console.error(error)
      setState({ error: error.message === 'wrong_code' ? 'No open meeting has that code.' : chapterError(error) })
    }
  }
  if (state.done) return <p className="co-in done" role="status">✓ You&apos;re checked in to {state.done}.</p>
  return (
    <form className="co-in" onSubmit={submit}>
      <label htmlFor="meeting-code">At a meeting?</label>
      <input id="meeting-code" className="st-input" placeholder="Check-in code" maxLength={7} autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
      <button type="submit" className="btn btn-o" disabled={state.busy || code.trim().length < 5}>Check in</button>
      {state.error && <p className="st-error" role="alert">{state.error}</p>}
    </form>
  )
}
