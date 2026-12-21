import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { authErrorMessage } from '../lib/authErrors.js'
import { supabase } from '../lib/supabaseClient.js'

// Shown after a student proves who they are with an emailed code (or link).
export default function NewPassword() {
  const { user, finishRecovery, signOut } = useAuth()
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const { error: problem } = await supabase.auth.updateUser({ password })
    if (problem) {
      setError(authErrorMessage(problem))
      setSaving(false)
      return
    }
    // In case someone else knew the old password, log out every other device.
    await supabase.auth.signOut({ scope: 'others' }).catch(() => {})
    finishRecovery()
  }

  return (
    <main className="st-choose">
      <form className="st-choose-inner st-panel" style={{ maxWidth: 420 }} onSubmit={save}>
        <div className="ph-eye">HOSA+</div>
        <h1>Choose a new password</h1>
        <p className="st-muted">For {user.email}</p>
        <input type="email" name="email" autoComplete="username" value={user.email} readOnly hidden />
        <label className="st-label" htmlFor="new-password">New password</label>
        <input id="new-password" className="st-input" type={show ? 'text' : 'password'} autoComplete="new-password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
        <label className="st-muted"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
        {error && <p className="st-error" role="alert">{error}</p>}
        <div className="st-actions">
          <button type="submit" className="btn btn-p" disabled={saving}>{saving ? 'Saving...' : 'Save and continue'}</button>
          <button type="button" className="st-link" onClick={signOut}>Cancel</button>
        </div>
      </form>
    </main>
  )
}
