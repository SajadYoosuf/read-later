import type { Item } from './Dashboard'
import { getPlatform } from './utils/platform.js'

function PlatformIcon({ id }: { id: string }) {
  const shapes: Record<string, React.ReactNode> = {
    linkedin: <><rect x="3" y="3" width="18" height="18" rx="2" fill="currentColor"/><path d="M7 10v7m0-10v.1M11 17v-7m0 3c0-4 6-4 6 0v4" stroke="white" strokeWidth="2" strokeLinecap="round"/></>,
    youtube: <><rect x="2" y="5" width="20" height="14" rx="5" fill="currentColor"/><path d="m10 8.5 6 3.5-6 3.5z" fill="white"/></>,
    medium: <><ellipse cx="8" cy="12" rx="6" ry="6" fill="currentColor"/><ellipse cx="17" cy="12" rx="2.7" ry="5.7" fill="currentColor"/><ellipse cx="22" cy="12" rx="1" ry="5" fill="currentColor"/></>,
    spotify: <><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M6 9c4-2 9-1 12 1m-11 3c3-1.5 7-1 10 1m-9 2c3-1 5-1 8 .5" stroke="white" strokeWidth="1.6" strokeLinecap="round" fill="none"/></>,
    github: <><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" fill="none"/><path d="m9 9-3-2 1 5c-1 4 2 6 5 6s6-2 5-6l1-5-3 2c-2-1-4-1-6 0Z" fill="currentColor"/></>,
    reddit: <><circle cx="12" cy="13" r="8" fill="currentColor"/><path d="m12 5 2-3 4 1" stroke="currentColor" strokeWidth="2" fill="none"/><circle cx="9" cy="12" r="1.3" fill="white"/><circle cx="15" cy="12" r="1.3" fill="white"/><path d="M9 16q3 2 6 0" stroke="white" strokeWidth="1.5" fill="none"/></>,
    x: <path d="M4 3h4l12 18h-4L4 3Zm16 0L4 21" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinejoin="round"/>,
    substack: <path d="M3 5h18M3 9h18M3 13h18v8l-9-5-9 5z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round"/>,
    vimeo: <path d="M3 10c4-6 7-7 8 0l2 6c3-3 5-6 4-8l-3 1c2-6 8-6 8-1 0 5-7 14-11 14-4 0-5-10-7-12z" fill="currentColor"/>,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{shapes[id] || <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z" stroke="currentColor" strokeWidth="1.6" fill="none"/></>}</svg>
}

export default function SavedLinkCard({ item, onDone, onReopen }: { item: Item; onDone: (item: Item) => void; onReopen?: (item: Item) => void }) {
  const platform = getPlatform(item.url)
  return <article className={`saved-link-card platform-${platform.id}`}>
    <div className="platform-icon"><PlatformIcon id={platform.id}/></div>
    <div className="saved-link-copy"><div className="saved-link-source"><strong>{platform.name}</strong><span>·</span><span>{item.estimated_minutes} min</span><span>·</span><span className="content-type">{item.content_type}</span></div><h3>{item.title}</h3></div>
    <div className="saved-link-actions"><a className="open-link" href={item.url} target="_blank" rel="noreferrer" aria-label={`Open ${item.title} in a new tab`}>Open <span aria-hidden="true">↗</span></a>{item.completed_at && onReopen ? <button className="row-action" onClick={() => onReopen(item)} aria-label={`Reopen ${item.title}`}>Reopen</button> : <button className="row-action" onClick={() => onDone(item)} aria-label={`Mark ${item.title} done`}>Done</button>}</div>
  </article>
}
