import { useEffect, useEffectEvent, useState } from 'react'
import { supabase } from '../../lib/supabaseClient.js'

// Once the chapter is in, closing sign-ups keeps strangers and prank accounts out.
export default function SignupSwitch({ onReady }) {
  const [open, setOpen] = useState(null)
  const [error, setError] = useState('')
  const found = useEffectEvent((value) => { setOpen(value); onReady() })
  useEffect(() => {
    let alive = true
    supabase.rpc('signups_open').then(({ data, error: problem }) => { if (problem) console.error(problem); else if (alive) found(data) })
    return () => { alive = false }
  }, [])
  async function change() {
    if (!window.confirm(open ? 'Close sign-ups? Nobody new can make an account until you open them again. Current members are not affected.' : 'Open sign-ups? Anyone with the link can make an account.')) return
    const { error: problem } = await supabase.rpc('officer_set_signups', { allow: !open })
    if (problem) { console.error(problem); setError('That did not save. Please try again.'); return }
    setError('')
    setOpen(!open)
  }
  if (open === null) return null
  return (
    <section className="st-panel pb-head">
      <div><h3>Sign-ups are {open ? 'open' : 'closed'}</h3><p className="st-muted">{open ? 'Anyone with the link can make an account. Close this once your members are in, to keep strangers and prank accounts out.' : 'Nobody new can make an account. Open this when someone needs to join.'}</p>{error && <p className="st-error" role="alert">{error}</p>}</div>
      <button type="button" className={open ? 'btn btn-p' : 'btn btn-o'} onClick={change}>{open ? 'Close sign-ups' : 'Open sign-ups'}</button>
    </section>
  )
}
