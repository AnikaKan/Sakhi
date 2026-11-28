import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fonts are bundled (no CDN) so Telugu/Devanagari render offline.
import '@fontsource/noto-sans/latin-400.css'
import '@fontsource/noto-sans/latin-500.css'
import '@fontsource/noto-sans/latin-600.css'
import '@fontsource/noto-sans/latin-700.css'
import '@fontsource/noto-sans-devanagari/devanagari-400.css'
import '@fontsource/noto-sans-devanagari/devanagari-500.css'
import '@fontsource/noto-sans-devanagari/devanagari-600.css'
import '@fontsource/noto-sans-devanagari/devanagari-700.css'
import '@fontsource/noto-sans-telugu/telugu-400.css'
import '@fontsource/noto-sans-telugu/telugu-500.css'
import '@fontsource/noto-sans-telugu/telugu-600.css'
import '@fontsource/noto-sans-telugu/telugu-700.css'
// Bengali and Tamil: full weights.
import '@fontsource/noto-sans-bengali/bengali-400.css'
import '@fontsource/noto-sans-bengali/bengali-500.css'
import '@fontsource/noto-sans-bengali/bengali-600.css'
import '@fontsource/noto-sans-bengali/bengali-700.css'
import '@fontsource/noto-sans-tamil/tamil-400.css'
import '@fontsource/noto-sans-tamil/tamil-500.css'
import '@fontsource/noto-sans-tamil/tamil-600.css'
import '@fontsource/noto-sans-tamil/tamil-700.css'
// Display face for headings and buttons: Baloo, per script (Latin + Devanagari, Telugu, Bengali, Tamil).
import '@fontsource/baloo-2/latin-600.css'
import '@fontsource/baloo-2/latin-700.css'
import '@fontsource/baloo-2/devanagari-600.css'
import '@fontsource/baloo-2/devanagari-700.css'
import '@fontsource/baloo-tammudu-2/telugu-600.css'
import '@fontsource/baloo-tammudu-2/telugu-700.css'
import '@fontsource/baloo-da-2/bengali-600.css'
import '@fontsource/baloo-da-2/bengali-700.css'
import '@fontsource/baloo-thambi-2/tamil-600.css'
import '@fontsource/baloo-thambi-2/tamil-700.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline app shell (public/sw.js): after one online visit the app opens without a connection.
// Production builds only, so development never serves stale code.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* offline shell unavailable (e.g. insecure origin): the app still works online */
    })
  })
}
