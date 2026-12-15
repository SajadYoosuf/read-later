import { useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './utils/supabase'

type Props = { session: Session; displayName: string; initial: string; onSignOut: () => void }

export default function ProfileWorkspace({ session, displayName, initial, onSignOut }: Props) {
  const [notice, setNotice] = useState('')
  const [error, setError] = useState(false)
  const [showInstallHelp, setShowInstallHelp] = useState(false)
  const hasPassword = session.user.app_metadata?.provider === 'email' || session.user.identities?.some(identity => identity.provider === 'email')

  const sendPasswordReset = async () => {
    if (!supabase || !session.user.email) return
    setNotice('')
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(session.user.email, { redirectTo: window.location.origin })
    setError(Boolean(resetError))
    setNotice(resetError ? 'We couldn’t send the password reset link. Please try again.' : `Password reset instructions were sent to ${session.user.email}.`)
  }
  const installOrExplain = async () => {
    const prompt = window.deferredInstallPrompt
    if (!prompt) { setShowInstallHelp(true); return }
    await prompt.prompt()
    const choice = await prompt.userChoice
    window.deferredInstallPrompt = undefined
    if (choice.outcome === 'accepted') setShowInstallHelp(false)
    else setShowInstallHelp(true)
  }

  return <section className="profile-workspace">
    <div className="profile-identity"><span className="avatar profile-avatar">{initial}</span><div><h2>{displayName}</h2><p>{session.user.email}</p></div></div>
    <article className="profile-panel"><p className="eyebrow">ACCOUNT</p><h3>Personal details</h3><div className="profile-detail"><span>Name</span><strong>{displayName}</strong></div><div className="profile-detail"><span>Email</span><strong>{session.user.email}</strong></div></article>
    {hasPassword && <article className="profile-panel"><p className="eyebrow">SECURITY</p><h3>Password</h3><p>We’ll email you a secure link to change your password.</p><button className="secondary-button" onClick={() => void sendPasswordReset()}>Change password</button>{notice && <p className={`profile-notice ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>{notice}</p>}</article>}
    <article className="profile-panel install-profile"><p className="eyebrow">USE IT EVERY DAY</p><h3>Install Read Later</h3><p>Keep your queue one tap away on this device.</p><button className="secondary-button" onClick={() => void installOrExplain()}>Install app or see instructions</button></article>
    <button className="profile-signout" onClick={onSignOut}>Sign out</button>
    {showInstallHelp && <div className="time-modal-backdrop"><section className="time-modal install-modal" role="dialog" aria-modal="true" aria-labelledby="profile-install-title"><button className="time-modal-close" onClick={() => setShowInstallHelp(false)} aria-label="Close">×</button><span className="brand-mark">r</span><p className="eyebrow">QUICK DAILY ACCESS</p><h2 id="profile-install-title">Install Read Later</h2><p className="muted">{/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'In Safari, tap Share, then Add to Home Screen.' : /android/i.test(navigator.userAgent) ? 'In Chrome, choose Install app. Add to Home screen can create a shortcut that may not appear in the share menu.' : 'In your browser menu, choose Install app or Add to Home screen.'}</p><button className="text-button" onClick={() => setShowInstallHelp(false)}>Close</button></section></div>}
  </section>
}
