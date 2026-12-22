import { useState } from 'react'
import { useChapter } from '../contexts/ChapterContext.jsx'
import { call, chapterError } from '../lib/chapterApi.js'

// Shows its content to chapter members, and a place to enter the code to everyone else.
export default function MembersOnly({ children, what = 'this' }) {
  const { status, refresh } = useChapter()
  if (status === 'member') return children
  if (status === 'loading') return <p className="st-muted" role="status">Loading...</p>
  if (status === 'off') return <section className="st-panel"><h3>Almost ready</h3><p className="st-muted">{what[0].toUpperCase() + what.slice(1)} will switch on once the chapter&apos;s database update is finished. Everything else works now.</p></section>
  if (status === 'error') return <p className="st-error" role="alert">We couldn&apos;t check your membership. <button type="button" className="st-link" onClick={refresh}>Try again</button></p>
  return <JoinChapter what={what} />
}

export function JoinChapter({ what = 'this' }) {
  const { refresh } = useChapter()
  const [code, setCode] = useState('')
  const [state, setState] = useState({})

  async function join(event) {
    event.preventDefault()
    setState({ busy: true })
    try {
      const result = await call('join_chapter', { chapter_code: code })
      if (!result.ok) { setState({ text: chapterError({ message: result.reason }) }); return }
      await refresh()
    } catch (error) {
      console.error(error)
      setState({ text: chapterError(error) })
    }
  }

  return (
    <form className="st-panel pf-join" onSubmit={join}>
      <h3>Enter your chapter code</h3>
      <p className="st-muted">You only do this once. It unlocks {what} and keeps people outside the chapter out. Ask an officer for the code.</p>
      <label className="st-label" htmlFor="chapter-code">Chapter code</label>
      <input id="chapter-code" className="st-input bd-code" autoCapitalize="characters" autoComplete="off" maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} />
      {state.text && <p className="st-error" role="alert">{state.text}</p>}
      <button type="submit" className="btn btn-p" disabled={state.busy || code.replace(/[^a-z0-9]/gi, '').length < 8}>{state.busy ? 'Checking...' : 'Unlock'}</button>
    </form>
  )
}
