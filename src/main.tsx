import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
import './review.css'
import './dashboard.css'
import './dashboard-overrides.css'
import './state.css'

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  window.deferredInstallPrompt = event as DeferredInstallPromptEvent
  window.dispatchEvent(new Event('readlaterinstallavailable'))
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.error('App setup could not finish for offline use.', error)
    })
  })
}
