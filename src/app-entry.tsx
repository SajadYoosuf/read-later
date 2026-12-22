import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
import './review.css'
import './dashboard.css'
import './dashboard-overrides.css'
import './state.css'
import './mobile-cards.css'

export function mountApp() {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}
