const shareParams = new URLSearchParams(window.location.search)
const shared = ['title', 'text', 'url', 'shared'].some(key => shareParams.has(key))
if (shared) {
  const message = document.getElementById('launch-message')
  if (message) message.textContent = 'Opening your saved link…'
}

requestAnimationFrame(() => {
  window.setTimeout(() => {
    void import('./app-entry').then(({ mountApp }) => mountApp()).catch(() => {
      const message = document.getElementById('launch-message')
      if (message) message.textContent = 'Couldn’t open Read Later. Check your connection and reload.'
      document.querySelector('.launch-progress')?.remove()
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = 'Reload'
      button.addEventListener('click', () => window.location.reload())
      document.querySelector('.launch-screen')?.append(button)
    })
  }, 0)
})

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.error('App setup could not finish for offline use.', error)
    })
  })
}
