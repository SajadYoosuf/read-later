const shareParams = new URLSearchParams(window.location.search)
const shared = ['title', 'text', 'url', 'shared'].some(key => shareParams.has(key))
if (shareParams.has('shared')) {
  try { sessionStorage.setItem('read-later-pending-share', '1') } catch { /* Storage may be unavailable. */ }
}
if (shared) {
  const message = document.getElementById('launch-message')
  if (message) message.textContent = 'Opening your saved link…'
}

void import('./app-entry').then(({ mountApp }) => mountApp()).catch(() => {
  const message = document.getElementById('launch-message')
  if (message) message.textContent = 'Couldn’t open Read Later. Check your connection and reload.'
  document.querySelector('.launch-progress')?.remove()
  if (document.querySelector('.launch-screen button')) return
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'Reload'
  button.addEventListener('click', () => window.location.reload())
  document.querySelector('.launch-screen')?.append(button)
})

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.error('App setup could not finish for offline use.', error)
    })
  })
}
