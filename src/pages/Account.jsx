import { useState } from 'react'
import { Link } from 'react-router-dom'
import ChangeMyEvent from '../components/officers/ChangeMyEvent.jsx'
import { useAccount } from '../contexts/AccountContext.jsx'
import { authErrorMessage } from '../lib/authErrors.js'
import { supabase } from '../lib/supabaseClient.js'
import { updateProfileData } from '../lib/userDataSync.js'

export default function Account() {
  const { user, ownEvent, officer } = useAccount()
  return (
    <div id="v-account" className="view active st">
      <div className="ph"><div><div className="ph-eye">My account</div><h1 className="ph-title">{user.user_metadata?.full_name || 'Your account'}</h1></div></div>
      <section className="st-panel">
        <ul className="st-facts">
          <li><strong>Email:</strong> {user.email}</li>
          <li><strong>Event:</strong> {ownEvent.name}. {officer ? <ChangeMyEvent /> : 'Only an officer can change this.'}</li>
          {officer && <li><strong>Role:</strong> {officer.is_lead ? 'Lead officer' : 'Officer'}</li>}
        </ul>
        <p className="st-muted">See <Link to="/help">who can see what</Link> on the Help page.</p>
      </section>
      <div className="st-grid two">
        <NameForm user={user} />
        <PasswordForm user={user} />
      </div>
    </div>
  )
}

function NameForm({ user }) {
  const current = user.user_metadata?.full_name || ''
  const [name, setName] = useState(current)
  const [state, setState] = useState({}) // { saving, text, bad }
  const clean = name.trim().replace(/\s+/g, ' ')

  async function save(event) {
    event.preventDefault()
    setState({ saving: true })
    const { error } = await supabase.auth.updateUser({ data: { full_name: clean } })
    if (error) { setState({ text: authErrorMessage(error), bad: true }); return }
    updateProfileData(user.id, (profile) => ({ ...profile, fullName: clean })).catch(console.error)
    setState({ text: 'Name saved.' })
  }

  return (
    <form className="st-panel" onSubmit={save}>
      <h3>Your name</h3>
      <p className="st-muted">Officers and teammates see this, so use the name they know you by.</p>
      <label className="st-label" htmlFor="account-name">Name</label>
      <input id="account-name" className="st-input" autoComplete="name" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit" className="btn btn-p" disabled={state.saving || !clean || clean === current}>{state.saving ? 'Saving...' : 'Save name'}</button>
      <Message state={state} />
    </form>
  )
}

function PasswordForm({ user }) {
  const [old, setOld] = useState('')
  const [next, setNext] = useState('')
  const [state, setState] = useState({})

  async function save(event) {
    event.preventDefault()
    setState({ saving: true })
    // Ask for the old password so someone using an unlocked phone can't take over the account.
    const { error: wrong } = await supabase.auth.signInWithPassword({ email: user.email, password: old })
    if (wrong) { setState({ text: wrong.code === 'invalid_credentials' ? 'Your current password is not right.' : authErrorMessage(wrong), bad: true }); return }
    const { error } = await supabase.auth.updateUser({ password: next })
    if (error) { setState({ text: authErrorMessage(error), bad: true }); return }
    await supabase.auth.signOut({ scope: 'others' }).catch(() => {})
    setOld('')
    setNext('')
    setState({ text: 'Password changed. Your other devices were logged out.' })
  }

  return (
    <form className="st-panel" onSubmit={save}>
      <h3>Change your password</h3>
      <input type="email" name="email" autoComplete="username" value={user.email} readOnly hidden />
      <label className="st-label" htmlFor="old-password">Current password</label>
      <input id="old-password" className="st-input" type="password" autoComplete="current-password" required value={old} onChange={(e) => setOld(e.target.value)} />
      <label className="st-label" htmlFor="next-password">New password</label>
      <input id="next-password" className="st-input" type="password" autoComplete="new-password" minLength={6} required value={next} onChange={(e) => setNext(e.target.value)} />
      <button type="submit" className="btn btn-p" disabled={state.saving}>{state.saving ? 'Saving...' : 'Change password'}</button>
      <Message state={state} />
    </form>
  )
}

function Message({ state }) {
  return state.text ? <p className={state.bad ? 'st-error' : 'st-muted'} role={state.bad ? 'alert' : 'status'}>{state.text}</p> : null
}
