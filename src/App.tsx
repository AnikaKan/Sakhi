import { HashRouter } from 'react-router-dom'
import { AppStateProvider } from './state/AppState'
import { AppRoutes } from './AppRoutes'
import { SpeechProvider, StopSpeechOnNavigate } from './speech/SpeechContext'

function LiveLayout() {
  return (
    <div className="min-h-[100dvh] bg-[#EDE6DC]">
      <StopSpeechOnNavigate />
      <div className="mx-auto h-[100dvh] w-full max-w-[480px] bg-paper md:my-0 md:shadow-xl">
        <AppRoutes />
      </div>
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
