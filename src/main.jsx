import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

// A page chunk that no longer exists (new version deployed while this tab was open): reload once
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('lms.reload') || 0)
  if (Date.now() - last < 30000) return
  sessionStorage.setItem('lms.reload', String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
