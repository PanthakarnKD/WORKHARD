import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import ErrorBoundary from './ErrorBoundary'
import { LocaleProvider } from './locale'
import { LocalWorkspaceProvider } from './localWorkspace'
import { AuthProvider } from './authContext'
import { initSentry } from './lib/sentry'
import { applyTheme, readStoredTheme } from './lib/theme'
import './styles.css'
import './App.css'
import './motion.css'
import './welcome.css'
import './room.css'
import './character.css'
import './welcome-entry.css'
import './workspace-theme.css'
import './responsive-ui.css'
import './mini-calendar.css'
import './profile-wardrobe.css'
import './premium-system.css'
import './mobile-native.css'
import './minimal-mint-theme.css'
import './themes.css'

applyTheme(readStoredTheme())
initSentry()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
})
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocaleProvider>
      <AuthProvider>
        <LocalWorkspaceProvider>
          <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </QueryClientProvider>
          </ErrorBoundary>
        </LocalWorkspaceProvider>
      </AuthProvider>
    </LocaleProvider>
  </React.StrictMode>,
)

// Recover gracefully from Vite ChunkLoadError right after a new deploy
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    try {
      const key = 'workhard-preload-reloaded'
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1')
        window.location.reload()
      }
    } catch {
      window.location.reload()
    }
  })
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Ignore SW registration errors in restricted browsers
    })
  })
}
