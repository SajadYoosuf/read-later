import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './utils/supabase'
import Dashboard from './Dashboard'

type Mode = 'signin' | 'signup'
type MessageKind = 'success' | 'error' | 'info'
const productionAppUrl = 'https://readlater-dusky.vercel.app/'

export default function App() {
  const client = supabase
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [messageKind, setMessageKind] = useState<MessageKind>('info')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!client) return
    let active = true
    let receivedAuthEvent = false
    const loadingTimeout = window.setTimeout(() => {
      if (active) setAuthLoading(false)
    }, 8000)
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      receivedAuthEvent = true
      window.clearTimeout(loadingTimeout)
      setSession(nextSession)
      setAuthLoading(false)
    })
    client.auth.getSession().then(({ data }) => {
      if (!active) return
      window.clearTimeout(loadingTimeout)
      if (!receivedAuthEvent) {
        setSession(data.session)
      }
      setAuthLoading(false)
    }).catch(() => {
      if (!active) return
      window.clearTimeout(loadingTimeout)
      if (!receivedAuthEvent) setSession(null)
      setAuthLoading(false)
    })
    return () => {
      active = false
      window.clearTimeout(loadingTimeout)
      listener.subscription.unsubscribe()
    }
  }, [])

  async function handleEmailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client) return
    setBusy(true)
    setMessage('')
    try {
      const result = mode === 'signup'
        ? await client.auth.signUp({ email, password, options: { emailRedirectTo: productionAppUrl } })
        : await client.auth.signInWithPassword({ email, password })
      if (result.error) {
        setMessage(getFriendlyAuthError(result.error.message, mode))
        setMessageKind('error')
      } else if (mode === 'signup' && !result.data.session) {
        setMessage('Check your email to confirm your account, then sign in.')
        setMessageKind('success')
      }
    } catch {
      setMessage('We couldn’t reach the sign-in service. Check your connection and try again.')
      setMessageKind('error')
    } finally {
      setBusy(false)
    }
  }

  async function handleGoogleSignIn() {
    if (!client) return
    setBusy(true)
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      if (error) {
        setMessage(error.message)
        setMessageKind('error')
        setBusy(false)
      }
    } catch {
      setMessage('We couldn’t start Google sign-in. Check your connection and try again.')
      setMessageKind('error')
      setBusy(false)
    }
  }

  async function handlePasswordReset() {
    if (!client || !email) {
      setMessage('Enter your email address first, and we’ll send a reset link.')
      return
    }
    setBusy(true)
    try {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })
      setMessage(error ? error.message : 'If an account exists for that email, a reset link is on its way.')
      setMessageKind(error ? 'error' : 'success')
    } catch {
      setMessage('We couldn’t send the reset link. Check your connection and try again.')
      setMessageKind('error')
    } finally {
      setBusy(false)
    }
  }

  if (!client) {
    return <main className="setup-notice"><span className="brand-mark">r</span><h1>One quick setup step</h1><p>Add your Supabase URL and publishable key to the local <code>.env</code> file, then restart the app.</p></main>
  }

  if (authLoading) return <main className="launch-screen" role="status" aria-live="polite"><span className="launch-mark" aria-hidden="true">r</span><span>Restoring your session…</span><span className="launch-progress" aria-hidden="true" /></main>
  if (session) return <Dashboard session={session} onSignOut={() => client.auth.signOut()} />

  return (
    <main className="auth-layout">
      <section className="intro-panel">
        <span className="brand-mark">r</span>
        <div className="intro-copy">
          <p className="eyebrow">A LITTLE MORE INTENTION</p>
          <h1>Good things,<br />saved for later.</h1>
          <p className="intro-description">Keep the articles, ideas and videos you care about. Find the right one when you have the time.</p>
        </div>
        <p className="intro-foot">A quieter place for your curiosity.</p>
      </section>

      <section className="form-panel" aria-labelledby="form-title">
        <div className="form-wrap">
          <p className="eyebrow">WELCOME</p>
          <h2 id="form-title">{mode === 'signin' ? 'Pick up where you left off.' : 'Make room for good ideas.'}</h2>
          <p className="muted">{mode === 'signin' ? 'Sign in to your personal queue.' : 'Create an account to start your queue.'}</p>

          <button className="google-button" type="button" onClick={handleGoogleSignIn} disabled={busy}>
            <GoogleMark /> Continue with Google
          </button>
          <div className="divider"><span>or use email</span></div>

          <form onSubmit={handleEmailAuth} className="auth-form">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" />
            {mode === 'signin' && <button type="button" className="forgot-button" onClick={handlePasswordReset}>Forgot password?</button>}
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
          </form>

          {message && <p className={`form-message ${messageKind}`} role={messageKind === 'error' ? 'alert' : 'status'}>{messageKind === 'success' && <span aria-hidden="true">✓</span>}{message}</p>}
          <p className="mode-switch">{mode === 'signin' ? 'New here?' : 'Already have an account?'}{' '}
            <button className="text-button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage('') }}>{mode === 'signin' ? 'Create an account' : 'Sign in'}</button>
          </p>
          <p className="fine-print">By continuing, you agree to use this space for your own saved links and notes.</p>
        </div>
      </section>
    </main>
  )
}

function getFriendlyAuthError(message: string, mode: Mode) {
  const normalized = message.toLowerCase()
  if (normalized.includes('invalid login credentials')) {
    return 'Email or password is incorrect. Check both and try again, or reset your password.'
  }
  
  if (normalized.includes('email not confirmed')) {
    return 'Please confirm your email using the link we sent you, then sign in.'
  }
  if (normalized.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (normalized.includes('password should be at least')) {
    return 'Choose a longer password and try again.'
  }
  if (normalized.includes('unable to validate email')) {
    return 'That email address doesn’t look right. Check it and try again.'
  }
  return mode === 'signin'
    ? 'We couldn’t sign you in just now. Please try again.'
    : 'We couldn’t create your account just now. Please try again.'
}

function GoogleMark() {
  return <svg aria-hidden="true" className="google-mark" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.27 5.64c4.24-3.91 7.49-9.68 7.49-17.29Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.92 23.92 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.27-5.64c-2.02 1.35-4.6 2.15-8.64 2.15-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
}
