import { HashRouter } from 'react-router-dom'
import { AppStateProvider } from './state/AppState'
import { AppRoutes } from './AppRoutes'
import { SpeechProvider, StopSpeechOnNavigate } from './speech/SpeechContext'

/** Full-height app on every screen size: phone, tablet and computer (screens centre their own content). */
function LiveLayout() {
  return (
    <div className="h-[100dvh]">
      <StopSpeechOnNavigate />
      <AppRoutes />
    </div>
  )
}

export default function App() {
  return (
    <AppStateProvider>
      <SpeechProvider>
        <HashRouter>
          <LiveLayout />
        </HashRouter>
      </SpeechProvider>
    </AppStateProvider>
  )
}
