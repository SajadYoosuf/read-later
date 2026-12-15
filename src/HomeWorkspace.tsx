import { useEffect, useMemo, useState } from 'react'
import type { Item } from './Dashboard'
import type { Page } from './Dashboard'
import { selectFittingItems } from './utils/picker.js'

type Props = { session: { user: { id: string } }; displayName: string; initial: string; items: Item[]; weeklyCount: number; onAdd: () => void; onDone: (item: Item) => void; onNavigate: (page: Page) => void }
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

export default function HomeWorkspace({ session, items, weeklyCount, onAdd, onDone, onNavigate }: Props) {
  const [available, setAvailable] = useState('15')
  const [mode, setMode] = useState<'all' | Item['content_type']>('all')
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [showInstall, setShowInstall] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const activeItems = items.filter(item => !item.completed_at)

  useEffect(() => {
    const dismissedKey = `pwa-install-dismissed-${session.user.id}`
    const shownKey = `pwa-install-shown-${session.user.id}`
    const installedKey = `pwa-installed-${session.user.id}`
    const checkAndShow = () => {
      const installed = window.matchMedia('(display-mode: standalone)').matches || localStorage.getItem(installedKey) === 'yes'
      setIsInstalled(installed)
      if (!installed && localStorage.getItem(dismissedKey) !== 'yes' && localStorage.getItem(shownKey) !== 'yes') {
        localStorage.setItem(shownKey, 'yes')
        setShowInstall(true)
      }
      if (window.deferredInstallPrompt) setInstallEvent(window.deferredInstallPrompt as BeforeInstallPromptEvent)
    }
    const onAvailable = () => setInstallEvent((window.deferredInstallPrompt as BeforeInstallPromptEvent | undefined) || null)
    const onInstalled = () => { setIsInstalled(true); setShowInstall(false); localStorage.setItem(installedKey, 'yes') }
    checkAndShow()
    window.addEventListener('readlaterinstallavailable', onAvailable)
    window.addEventListener('appinstalled', onInstalled)
    return () => { window.removeEventListener('readlaterinstallavailable', onAvailable); window.removeEventListener('appinstalled', onInstalled) }
  }, [session.user.id])

  const suggestions = useMemo(() => selectFittingItems(items, available, mode), [items, available, mode])

  const dismiss = () => { setShowInstall(false); localStorage.setItem(`pwa-install-dismissed-${session.user.id}`, 'yes') }
  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    const result = await installEvent.userChoice
    window.deferredInstallPrompt = undefined
    if (result.outcome === 'accepted') { setIsInstalled(true); localStorage.setItem(`pwa-installed-${session.user.id}`, 'yes') }
    setInstallEvent(null)
    setShowInstall(false)
  }
  const helpText = !window.isSecureContext
    ? 'Open Read Later over HTTPS to install it.'
    : /iphone|ipad|ipod/i.test(navigator.userAgent)
      ? 'In Safari, tap Share, then Add to Home Screen. This keeps Read Later close for your daily reading breaks.'
      : /android/i.test(navigator.userAgent)
        ? 'In Chrome, choose Install app. Add to Home screen can create a shortcut that may not appear in the share menu.'
        : 'Use your browser menu and choose Install app or Add to Home screen for quick access.'

  return <>
    <section className="home-planner">
      <div className="planner-heading"><div><h2>What fits your time? for testing updated or nothing</h2><p>Pick the time you have and how you want to spend it.</p></div><label className="available-time">I have <input type="number" min="1" inputMode="numeric" value={available} onChange={event => setAvailable(event.target.value)} aria-label="Available time in minutes"/> min</label></div>
      <div className="quick-times" role="group" aria-label="Quick time options">{[5, 10, 15, 20, 30, 60].map(value => <button key={value} type="button" aria-pressed={Number(available) === value} className={Number(available) === value ? 'selected' : ''} onClick={() => setAvailable(String(value))}>{value} min</button>)}</div>
      <div className="mode-picker" role="group" aria-label="Content type">{([['all', 'Anything'], ['read', 'Read'], ['watch', 'Watch'], ['listen', 'Listen']] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={mode === key} className={mode === key ? 'selected' : ''} onClick={() => setMode(key)}>{label}</button>)}</div>
      {suggestions.length ? <div className="recommendation-list">{suggestions.map(item => <article className="recommendation-item" key={item.id}><div className="item-kind">{item.content_type === 'watch' ? '▶' : item.content_type === 'listen' ? '♫' : 'A'}</div><div className="item-copy"><h3>{item.title}</h3><p>{new URL(item.url).hostname.replace(/^www\./, '')} · {item.estimated_minutes} min · {item.content_type}</p></div><a className="open-link" href={item.url} target="_blank" rel="noreferrer">Open ↗</a><button className="row-action" onClick={() => onDone(item)}>Done</button></article>)}</div> : <div className="home-empty-cta"><strong>{activeItems.length ? 'Nothing fits that time yet' : 'Your queue is ready'}</strong><span>{activeItems.length ? 'Try a little more time or save a shorter item.' : 'Save something to read, watch or listen to when you have time.'}</span><button className="primary-button" onClick={onAdd}>{activeItems.length ? 'Save a link' : 'Add your first link'}</button></div>}
      <button className="see-queue" onClick={() => onNavigate('Queue')}>See all saved items →</button>
    </section>
    <section className="weekly-progress"><span className="progress-icon">✓</span><div><strong>{weeklyCount} completed this week</strong><p>Small steps add up.</p></div><button onClick={() => onNavigate('Queue')}>View queue</button></section>
    {showInstall && !isInstalled && <div className="time-modal-backdrop"><section className="time-modal install-modal" role="dialog" aria-modal="true" aria-labelledby="install-title"><button className="time-modal-close" onClick={dismiss} aria-label="Close">×</button><span className="brand-mark">r</span><p className="eyebrow">QUICK DAILY ACCESS</p><h2 id="install-title">Install Read Later</h2><p className="muted">Keep your saved links one tap away for the moments you have time. {helpText}</p>{installEvent && <button className="primary-button" onClick={() => void install()}>Install app</button>}<button className="text-button" onClick={dismiss}>Not now</button></section></div>}
  </>
}
