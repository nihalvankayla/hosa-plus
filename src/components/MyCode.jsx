import { useEffect, useState } from 'react'
import { call, chapterError } from '../lib/chapterApi.js'

const showCode = (code) => `${code.slice(0, 3)}-${code.slice(3)}`

// Every student has one code. Teammates type it to team up; judges type it to score them.
export default function MyCode({ children }) {
  const [code, setCode] = useState('')
  const [note, setNote] = useState('')
  useEffect(() => {
    let alive = true
    call('my_code').then((found) => alive && setCode(found)).catch((error) => { console.error(error); if (alive) setNote(chapterError(error)) })
    return () => { alive = false }
  }, [])
  async function renew() {
    if (!window.confirm('Get a new code? Your old one stops working. You stay on your team.')) return
    try { setCode(await call('new_my_code')); setNote('This is your new code.') } catch (error) { console.error(error); setNote(chapterError(error)) }
  }
  return (
    <section className="st-panel mt-code">
      <h3>Your code</h3>
      {children}
      {code ? <strong>{showCode(code)}</strong> : !note && <p className="st-muted" role="status">Getting your code...</p>}
      {note && <p className="st-muted" role="status">{note}</p>}
      {code && <div className="st-actions"><button type="button" className="btn btn-o" onClick={() => navigator.clipboard.writeText(showCode(code)).then(() => setNote('Copied.')).catch(() => setNote('Your browser blocked copying.'))}>Copy</button><button type="button" className="st-link" onClick={renew}>Get a new code</button></div>}
    </section>
  )
}
