import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { authErrorMessage } from '../lib/authErrors.js'
import { isSchoolEmail, SCHOOL_EMAIL_MESSAGE } from '../lib/schoolEmail.js'
import { supabase } from '../lib/supabaseClient.js'

function Auth() {
  const { user, loading } = useAuth()
  const [mode, setMode] = useState('signin') // signin | signup | code
  const [code, setCode] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />
  }

  const isSignup = mode === 'signup'
  const isReset = mode === 'code'
  const usesSchool = isSignup && isSchoolEmail(email)
  const labels = { signin: 'Log in', signup: 'Create account', code: 'Save new password' }

  function switchTo(next) {
    setMode(next)
    setStatus('')
    setCode('')
  }

  function request() {
    if (mode === 'signup') return supabase.auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin } })
    return supabase.auth.signInWithPassword({ email, password })
  }

  // A code from the lead officer sets a new password without any email.
  async function redeemCode() {
    const { data, error } = await supabase.rpc('use_reset_code', { account_email: email, reset_code: code, new_password: password })
    if (error) { console.error(error); return 'That did not work. Check your connection and try again.' }
    if (data.ok) return ''
    return data.reason === 'password' ? 'Choose a password with 6 to 72 characters.' : "That email and code don't match, or the code expired. Check both, or ask for a new code."
  }

  async function handleSubmit(event) {
    event.preventDefault()
    // The note under the email box already says why.
    if (usesSchool) { setStatus(''); event.currentTarget.querySelector('input[type=email]').focus(); return }
    setSubmitting(true)
    setStatus('')

    if (mode === 'code') {
      const problem = await redeemCode()
      if (problem) { setSubmitting(false); setStatus(problem); return }
    }

    // After a reset, this logs in with the new password.
    const { data, error } = await request()

    setSubmitting(false)

    if (error) {
      if (isSignup && error.status >= 500) {
        // The database turns away new accounts when sign-ups are closed or too many arrive at once.
        const { data: open } = await supabase.rpc('signups_open')
        setStatus(open === false ? 'Sign-ups are closed right now. Ask your lead officer to open them.' : 'Too many people are signing up at once. Wait a while and try again, or ask your lead officer.')
        return
      }
      setStatus(authErrorMessage(error))
      return
    }

    // Without a session, the student still has to open the link we emailed.
    setStatus(!isSignup ? 'Signed in.' : data.session ? 'Account created.' : `Almost done! We sent an email to ${email}. Open it and tap the link, then come back and log in. Check spam if you don't see it.`)
  }

  return (
    <main className="min-h-screen bg-[#f5f2eb] px-4 py-8 text-[#15191d]">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl items-center gap-8 md:grid-cols-[1fr_390px]">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#095786]">HOSA+</div>
          <h1 className="mt-4 max-w-2xl text-5xl font-bold leading-[1.02] tracking-normal sm:text-6xl">
            Your chapter command center, now with student accounts.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-[#5e6872]">
            Sign in to keep each student&apos;s study progress, planner, and testing practice separate.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="min-w-0 rounded-lg border border-[#d9d3c6] bg-white/80 p-6 shadow-[0_16px_50px_rgba(31,38,45,0.12)]"
        >
          {isReset && (
            <div className="mb-5">
              <h2 className="text-xl font-bold">Reset your password</h2>
              <p className="mt-2 break-words text-sm leading-6 text-[#5e6872]" style={{ overflowWrap: 'anywhere' }}>
                Ask your lead officer for a reset code. It works once and lasts an hour. Then pick a new password here. Your progress is safe.
              </p>
            </div>
          )}
          {!isReset && <div className="mb-5 flex rounded-md border border-[#d9d3c6] bg-[#faf8f4] p-1">
            <button
              type="button"
              className={`flex-1 rounded px-3 py-2 text-sm font-semibold ${!isSignup ? 'bg-[#095786] text-white' : 'text-[#5e6872]'}`}
              onClick={() => switchTo('signin')}
            >
              Log in
            </button>
            <button
              type="button"
              className={`flex-1 rounded px-3 py-2 text-sm font-semibold ${isSignup ? 'bg-[#095786] text-white' : 'text-[#5e6872]'}`}
              onClick={() => switchTo('signup')}
            >
              Sign up
            </button>
          </div>}

          {isSignup && (
            <label className="mb-4 block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[#66717c]">Name</span>
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-md border border-[#d9d3c6] bg-white px-3 py-3 text-base outline-none focus:border-[#095786]"
                placeholder="Student name"
                maxLength={80}
                required
              />
            </label>
          )}

            <label className="mb-4 block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[#66717c]">Email</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-md border border-[#d9d3c6] bg-white px-3 py-3 text-base outline-none focus:border-[#095786]"
                placeholder="yourname@gmail.com"
                aria-invalid={usesSchool}
                aria-describedby={isSignup ? 'email-note' : undefined}
                required
              />
              {isSignup && (
                <span id="email-note" role={usesSchool ? 'alert' : undefined} className={`mt-2 block rounded-md border px-3 py-2 text-sm leading-6 ${usesSchool ? 'border-[#ae0000] bg-[#fef2f2] text-[#8a0505]' : 'border-[#e5c264] bg-[#fff8e1] text-[#5c4303]'}`}>
                  {usesSchool ? SCHOOL_EMAIL_MESSAGE : <><strong>Use your personal email, not your school email.</strong></>}
                </span>
              )}
            </label>

          {mode === 'code' && (
            <label className="mb-5 block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[#66717c]">Code</span>
              <input
                autoComplete="one-time-code"
                autoCapitalize="characters"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="w-full rounded-md border border-[#d9d3c6] bg-white px-3 py-3 text-lg tracking-[0.3em] outline-none focus:border-[#095786]"
                minLength={8}
                maxLength={10}
                required
              />
            </label>
          )}

            <label className="mb-5 block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[#66717c]">{isReset ? 'New password' : 'Password'}</span>
              <input
                type="password"
                autoComplete={isSignup || isReset ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-md border border-[#d9d3c6] bg-white px-3 py-3 text-base outline-none focus:border-[#095786]"
                placeholder="At least 6 characters"
                minLength={6}
                required
              />
            </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-[#ae0000] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(174,0,0,0.22)] disabled:opacity-60"
          >
            {submitting ? 'Working...' : labels[mode]}
          </button>

          {status && <p role="status" className="mt-4 text-sm leading-6 text-[#5e6872]">{status}</p>}

          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-[#095786]">
            {mode === 'signin' && <button type="button" className="py-2 underline" onClick={() => switchTo('code')}>Forgot password?</button>}
            {isReset && <button type="button" className="py-2 underline" onClick={() => switchTo('signin')}>Back to log in</button>}
          </div>
        </form>
      </section>
    </main>
  )
}

export default Auth
