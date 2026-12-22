import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAccount } from '../../contexts/AccountContext.jsx'
import { supabase } from '../../lib/supabaseClient.js'

// Officers can switch their own event. Clearing it brings up the event picker right away.
export default function ChangeMyEvent() {
  const { user, ownEvent, setPreview, reload } = useAccount()
  const navigate = useNavigate()
  const [state, setState] = useState({})
  async function change() {
    if (!window.confirm(`Pick a new event? Your ${ownEvent.name} progress is kept if you ever switch back.${ownEvent.team ? ' If you are on a team, you will leave it.' : ''}`)) return
    setState({ busy: true })
    const { error } = await supabase.rpc('officer_reset_event', { student: user.id })
    if (error) {
      console.error(error)
      setState({ error: 'That did not work. Check your connection and try again.' })
      return
    }
    setPreview(null)
    navigate('/dashboard')
    await reload()
  }
  return <><button type="button" className="st-link" disabled={state.busy} onClick={change}>{state.busy ? 'One moment...' : 'Change my event'}</button>{state.error && <span className="st-error" role="alert"> {state.error}</span>}</>
}
