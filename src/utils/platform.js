const platforms = [
  { id: 'linkedin', name: 'LinkedIn', hosts: ['linkedin.com', 'lnkd.in'] },
  { id: 'youtube', name: 'YouTube', hosts: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'] },
  { id: 'medium', name: 'Medium', hosts: ['medium.com', 'mcdlv.net'] },
  { id: 'spotify', name: 'Spotify', hosts: ['spotify.com', 'spotify.link'] },
  { id: 'github', name: 'GitHub', hosts: ['github.com', 'github.io'] },
  { id: 'reddit', name: 'Reddit', hosts: ['reddit.com', 'redd.it'] },
  { id: 'x', name: 'X', hosts: ['x.com', 'twitter.com', 't.co'] },
  { id: 'substack', name: 'Substack', hosts: ['substack.com'] },
  { id: 'vimeo', name: 'Vimeo', hosts: ['vimeo.com'] },
]

export function getPlatform(value) {
  let host = ''
  try { host = new URL(value).hostname.toLowerCase().replace(/^www\./, '') } catch { /* Use the generic platform. */ }
  const platform = platforms.find(entry => entry.hosts.some(domain => host === domain || host.endsWith(`.${domain}`)))
  return { id: platform?.id || 'web', name: platform?.name || host || 'Website', host }
}
