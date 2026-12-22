import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './utils/supabase'
import HomeWorkspace from './HomeWorkspace'
import ProfileWorkspace from './ProfileWorkspace'
import { countCompletedThisWeek } from './utils/picker.js'
import { clearPendingShare, readPendingShare } from './utils/shareInbox'

export type Item = {
  id: string
  url: string
  title: string
  category: string | null
  content_type: 'read' | 'watch' | 'listen'
  estimated_minutes: number
  note: string | null
  reminder_at: string | null
  created_at: string
  completed_at: string | null
}
export type Page = 'Home' | 'Queue' | 'Profile'
type Props = { session: Session; onSignOut: () => void }

export default function Dashboard({ session, onSignOut }: Props) {
  const [page, setPage] = useState<Page>('Home')
  const [items, setItems] = useState<Item[]>([])
  const [dialog, setDialog] = useState(false)
  const [savedItem, setSavedItem] = useState<Item | null>(null)
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [kind, setKind] = useState<Item['content_type']>('read')
  const [minutes, setMinutes] = useState('10')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | Item['content_type']>('all')
  const [showCompleted, setShowCompleted] = useState(false)
  const [sharedDraft, setSharedDraft] = useState(false)

  const displayName = (session.user.user_metadata?.full_name as string | undefined) || session.user.email?.split('@')[0] || 'Reader'
  const initial = displayName.slice(0, 1).toUpperCase()

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error: loadError } = await supabase.from('saved_items').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false })
    if (!loadError && data) setItems(data as Item[])
  }, [session.user.id])

  useEffect(() => { void load() }, [load])

  const openNew = (initialUrl = '', initialTitle = '') => {
    setUrl(initialUrl)
    setTitle(initialTitle || titleFromUrl(initialUrl))
    setCategory('')
    setKind('read')
    setMinutes('10')
    setNote('')
    setError('')
    setSavedItem(null)
    setSharedDraft(false)
    setDialog(true)
  }

  const closeDialog = () => {
    setDialog(false)
    setSavedItem(null)
    if (sharedDraft) { void clearPendingShare(); setSharedDraft(false) }
  }

  useEffect(() => {
    let active = true
    const params = new URLSearchParams(window.location.search)
    const hasIncomingShare = ['title', 'text', 'url'].some(key => params.has(key))
    if (hasIncomingShare) {
      const sharedTitle = params.get('title')?.trim() || ''
      const sharedText = params.get('text')?.trim() || ''
      const sharedUrl = firstSharedUrl(params.get('url') || '') || firstSharedUrl(sharedText) || firstSharedUrl(sharedTitle)
      openNew(sharedUrl, sharedTitle === sharedUrl ? '' : sharedTitle)
      if (!sharedUrl) setError('We couldn’t find a link in the shared content. Paste the link here.')
      window.history.replaceState({}, '', window.location.pathname)
      return () => { active = false }
    }
    if (params.has('shared-error')) setMessage('We couldn’t receive that shared link. Paste it into Add a link instead.')
    let pendingShare = params.has('shared')
    try { pendingShare ||= sessionStorage.getItem('read-later-pending-share') === '1' } catch { /* Storage may be unavailable. */ }
    if (!pendingShare) return () => { active = false }
    void readPendingShare().then(draft => {
      if (!active || !draft) return
      openNew(draft.url, draft.title)
      setSharedDraft(true)
      if (!draft.url) setError('We couldn’t find a link in the shared content. Paste the link here.')
      window.history.replaceState({}, '', window.location.pathname)
    })
    return () => { active = false }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    let normalizedUrl: string
    try {
      const parsed = new URL(url.trim())
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Unsupported link')
      normalizedUrl = parsed.toString()
    } catch {
      setError('Enter a valid http or https link.')
      return
    }
    const numericMinutes = Number(minutes)
    if (!Number.isInteger(numericMinutes) || numericMinutes < 1) {
      setError('Estimated time must be at least 1 minute.')
      return
    }
    setBusy(true)
    setError('')
    const payload = {
      user_id: session.user.id,
      url: normalizedUrl,
      title: title.trim() || titleFromUrl(normalizedUrl),
      category: category.trim() || null,
      content_type: kind,
      estimated_minutes: numericMinutes,
      note: note.trim() || null,
    }
    const { data, error: insertError } = await supabase.from('saved_items').insert(payload).select('*').single()
    setBusy(false)
    if (insertError) {
      setError(insertError.code === '23505' ? 'You already saved this link.' : 'Could not save this item. Check your connection and try again.')
      return
    }
    const created = data as Item
    setSavedItem(created)
    if (sharedDraft) { await clearPendingShare(); setSharedDraft(false) }
    setMessage('Saved to your queue.')
    await load()
  }

  const markDone = async (item: Item) => {
    if (!supabase) return
    const completedAt = new Date().toISOString()
    const { error: updateError } = await supabase.from('saved_items').update({ completed_at: completedAt }).eq('id', item.id).eq('user_id', session.user.id)
    if (updateError) { setMessage('Could not mark this item done. Try again.'); return }
    setItems(current => current.map(row => row.id === item.id ? { ...row, completed_at: completedAt } : row))
  }

  const reopen = async (item: Item) => {
    if (!supabase) return
    const { error: updateError } = await supabase.from('saved_items').update({ completed_at: null }).eq('id', item.id).eq('user_id', session.user.id)
    if (updateError) { setMessage('Could not reopen this item. Try again.'); return }
    setItems(current => current.map(row => row.id === item.id ? { ...row, completed_at: null } : row))
  }

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return items.filter(item => Boolean(item.completed_at) === showCompleted)
      .filter(item => typeFilter === 'all' || item.content_type === typeFilter)
      .filter(item => !normalizedQuery || `${item.title} ${sourceDomain(item.url)}`.toLowerCase().includes(normalizedQuery))
      .sort((a, b) => showCompleted
        ? new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime()
        : new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }, [items, query, showCompleted, typeFilter])

  const weeklyCount = useMemo(() => countCompletedThisWeek(items), [items])

  const header = <header className="app-topbar">
    <div><span className="eyebrow">{page.toUpperCase()}</span><h1>{page === 'Home' ? `Good to see you, ${displayName}` : page === 'Queue' ? 'Your queue' : 'Your profile'}</h1></div>
    <div className="header-actions">{page === 'Home' && <button className="primary-button desktop-header-add" onClick={() => openNew()}>＋ Add a link</button>}<button className="user-chip profile-link" onClick={() => setPage('Profile')} aria-label="Open profile"><span className="avatar">{initial}</span><span>{displayName}</span></button></div>
  </header>

  const sidebar = <aside className="app-sidebar">
    <div className="brand-lockup"><span className="brand-mark">r</span><span>Read · Watch · Listen</span></div>
    <nav className="side-nav" aria-label="Main navigation">
      {(['Home', 'Queue'] as const).map(name => <button key={name} className={page === name ? 'active' : ''} onClick={() => setPage(name)}><span>{name === 'Home' ? '⌂' : '▤'}</span>{name}</button>)}
    </nav>
    <div className="sidebar-account"><button className={`sidebar-profile ${page === 'Profile' ? 'active' : ''}`} onClick={() => setPage('Profile')}><span className="avatar">{initial}</span><span><strong>{displayName}</strong><small>{session.user.email}</small></span></button><button className="side-signout" onClick={onSignOut}><span aria-hidden="true">↪</span><span>Sign out</span></button></div>
  </aside>

  return <div className="app-shell">{sidebar}<main className="app-main">{header}
    {page === 'Home' && <HomeWorkspace session={session} displayName={displayName} initial={initial} items={items} weeklyCount={weeklyCount} onAdd={() => openNew()} onDone={markDone} onNavigate={setPage} />}
    {page === 'Queue' && <section className="queue-workspace">
      <div className="dash-actions"><div><h2>{showCompleted ? 'Completed items' : 'Saved items'}</h2><p>Everything you saved, in one place.</p></div><button className="primary-button desktop-add" onClick={() => openNew()}>＋ Add a link</button></div>
      {!items.length && <div className="queue-empty dash-empty"><div className="empty-art">↗</div><h2>Your queue is ready</h2><p>Paste a link to save it for a time that works.</p><form className="queue-paste" onSubmit={event => { event.preventDefault(); const form = event.currentTarget; const input = new FormData(form).get('url')?.toString().trim() || ''; if (input) openNew(input) }}><input name="url" type="url" placeholder="Paste a link here" aria-label="Paste a link to save" required/><button className="primary-button">Save link</button></form></div>}
      {items.length > 0 && <><div className="queue-controls"><div className="queue-tabs"><button className={!showCompleted ? 'selected' : ''} onClick={() => setShowCompleted(false)}>Active</button><button className={showCompleted ? 'selected' : ''} onClick={() => setShowCompleted(true)}>Completed</button></div><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search saved items" aria-label="Search saved items"/><select aria-label="Filter by content type" value={typeFilter} onChange={event => setTypeFilter(event.target.value as typeof typeFilter)}><option value="all">All types</option><option value="read">Read</option><option value="watch">Watch</option><option value="listen">Listen</option></select></div>
      {filteredItems.length ? <div className="item-list">{filteredItems.map(item => <article className="queue-item" key={item.id}><div className="item-kind">{item.content_type === 'watch' ? '▶' : item.content_type === 'listen' ? '♫' : 'A'}</div><div className="item-copy"><h3>{item.title}</h3><p>{sourceDomain(item.url)} · {item.estimated_minutes} min · {item.content_type}</p></div><a className="open-link" href={item.url} target="_blank" rel="noreferrer">Open ↗</a>{item.completed_at ? <button className="row-action" onClick={() => void reopen(item)}>Reopen</button> : <button className="row-action" onClick={() => void markDone(item)}>Done</button>}</article>)}</div> : <p className="queue-no-results">No items match. Try another search or filter.</p>}</>}
    </section>}
    {page === 'Profile' && <ProfileWorkspace session={session} displayName={displayName} initial={initial} onSignOut={onSignOut} />}
    {message && <div className="dash-toast" role="status">✓ {message}</div>}
  </main>
  <nav className="mobile-nav" aria-label="Main navigation"><button className={page === 'Home' ? 'active' : ''} onClick={() => setPage('Home')}>⌂<span>Home</span></button><button className="mobile-add" onClick={() => openNew()} aria-label="Add a link">＋</button><button className={page === 'Queue' ? 'active' : ''} onClick={() => setPage('Queue')}>▤<span>Queue</span></button></nav>
  {dialog && <div className="time-modal-backdrop save-link-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) closeDialog() }}><section className="time-modal link-review save-link-modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
    {!savedItem && <><button className="time-modal-close" onClick={closeDialog} aria-label="Close">×</button><p className="eyebrow">SAVE FOR LATER</p><h2 id="add-title">Add something to your queue</h2><form className="review-form" onSubmit={submit}>
      <label>Link<input type="url" required placeholder="Paste a link" value={url} onChange={event => { const value = event.target.value; setUrl(value); setTitle(titleFromUrl(value)) }} /></label>
      <label>Title<input required value={title} onChange={event => setTitle(event.target.value)} placeholder="Give it a name" /></label>
      <fieldset className="kind-picker"><legend>What do you want to do?</legend>{(['read', 'watch', 'listen'] as const).map(option => <button type="button" key={option} className={kind === option ? 'selected' : ''} onClick={() => setKind(option)}>{kind === option ? '✓ ' : ''}{capitalize(option)}</button>)}</fieldset>
      <label>Topic · optional<select value={category} onChange={event => setCategory(event.target.value)}><option value="">No topic</option>{['Technology', 'AI', 'Science', 'Business', 'Health', 'Other'].map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Estimated time · minutes<input type="number" min="1" max="600" required value={minutes} onChange={event => setMinutes(event.target.value)} /></label>
      <label>Note · optional<textarea rows={2} value={note} onChange={event => setNote(event.target.value)} placeholder="Why did you save this?" /></label>
      {error && <p className="form-message error" role="alert">{error}</p>}<button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save to queue'}</button>
    </form></>}
    {savedItem && <section className="saved-confirmation" aria-live="polite"><span className="saved-check">✓</span><p className="eyebrow">SAVED</p><h2 id="add-title">Added to your queue</h2><article><strong>{savedItem.title}</strong><span>{sourceDomain(savedItem.url)} · {savedItem.estimated_minutes} min · {savedItem.content_type}</span></article><button className="primary-button" onClick={() => { closeDialog(); setPage('Queue') }}>Done</button><button className="text-button" onClick={() => openNew()}>Save another</button></section>}
  </section></div>}
  </div>
}

function titleFromUrl(value: string) {
  try { const url = new URL(value); const slug = url.pathname.split('/').filter(Boolean).pop()?.replace(/[-_]/g, ' '); return slug ? decodeURIComponent(slug).replace(/\b\w/g, letter => letter.toUpperCase()) : url.hostname.replace(/^www\./, '') } catch { return '' }
}

function firstSharedUrl(value: string) {
  const candidate = value.match(/https?:\/\/[^\s<>"']+/i)?.[0]?.replace(/[),.;!?]+$/, '')
  if (!candidate) return ''
  try {
    const url = new URL(candidate)
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : ''
  } catch {
    return ''
  }
}
function sourceDomain(value: string) { try { return new URL(value).hostname.replace(/^www\./, '') } catch { return value } }
function capitalize(value: string) { return value.charAt(0).toUpperCase() + value.slice(1) }
