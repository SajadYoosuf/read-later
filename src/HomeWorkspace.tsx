import { useEffect, useMemo, useState } from 'react'
import type { Item } from './Dashboard'
import type { Page } from './Dashboard'
import { selectFittingItems } from './utils/picker.js'
import SavedLinkCard from './SavedLinkCard'

type Props = { session: { user: { id: string } }; displayName: string; initial: string; items: Item[]; weeklyCount: number; onAdd: () => void; onDone: (item: Item) => void; onNavigate: (page: Page) => void }
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

export default function HomeWorkspace({ session, items, weeklyCount, onAdd, onDone, onNavigate }: Props) {
  const [available, setAvailable] = useState('15')
  const [customTime, setCustomTime] = useState(false)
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

  const validTime = Number.isInteger(Number(available)) && Number(available) >= 1 && Number(available) <= 600
  const suggestions = useMemo(() => validTime ? selectFittingItems(items, available, mode) : [], [items, available, mode, validTime])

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
      <div className="planner-heading"><div><h2>What fits your time?</h2><p>Choose a time window to find something from your queue.</p></div></div>
      <fieldset className="planner-control"><legend>Time available</legend>
        <div className="time-options">{[5, 15, 30].map(value => <button key={value} type="button" aria-pressed={!customTime && Number(available) === value} className={!customTime && Number(available) === value ? 'selected' : ''} onClick={() => { setCustomTime(false); setAvailable(String(value)) }}>{value} min</button>)}<button type="button" aria-pressed={customTime} className={customTime ? 'selected' : ''} onClick={() => setCustomTime(true)}>Custom</button></div>
        {customTime && <label className="custom-time-input">Minutes <input type="number" min="1" max="600" step="1" inputMode="numeric" value={available} onChange={event => setAvailable(event.target.value)}/></label>}
      </fieldset>
      <fieldset className="planner-control"><legend>Content type</legend><div className="mode-picker" role="group" aria-label="Content type">{([['all', 'Anything'], ['read', 'Read'], ['watch', 'Watch'], ['listen', 'Listen']] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={mode === key} className={mode === key ? 'selected' : ''} onClick={() => setMode(key)}>{label}</button>)}</div></fieldset>
      {suggestions.length > 0 && <div className="suggestion-heading"><h3>Good matches</h3><span>{suggestions.length} {suggestions.length === 1 ? 'item' : 'items'}</span></div>}
      {!validTime ? <p className="time-validation" role="status">Enter a whole number from 1 to 600 minutes.</p> : suggestions.length ? <div className="recommendation-list">{suggestions.map(item => <SavedLinkCard key={item.id} item={item} onDone={onDone}/>)}</div> : <div className="home-empty-cta"><strong>{activeItems.length ? 'Nothing fits that time yet' : 'Your queue is ready'}</strong><span>{activeItems.length ? 'Try a little more time or save a shorter item.' : 'Save something to read, watch or listen to when you have time.'}</span><button className="primary-button" onClick={onAdd}>{activeItems.length ? 'Save a link' : 'Add your first link'}</button></div>}
      <button className="see-queue" onClick={() => onNavigate('Queue')}>See all saved items →</button>
    </section>
    <section className="weekly-progress"><span className="progress-icon">✓</span><div><strong>{weeklyCount} completed this week</strong><p>Small steps add up.</p></div><button onClick={() => onNavigate('Queue')}>View queue</button></section>
    {showInstall && !isInstalled && <div className="time-modal-backdrop"><section className="time-modal install-modal" role="dialog" aria-modal="true" aria-labelledby="install-title"><button className="time-modal-close" onClick={dismiss} aria-label="Close">×</button><span className="brand-mark">r</span><p className="eyebrow">QUICK DAILY ACCESS</p><h2 id="install-title">Install Read Later</h2><p className="muted">Keep your saved links one tap away for the moments you have time. {helpText}</p>{installEvent && <button className="primary-button" onClick={() => void install()}>Install app</button>}<button className="text-button" onClick={dismiss}>Not now</button></section></div>}
  </>
}
