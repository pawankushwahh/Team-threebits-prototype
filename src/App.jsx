import TopNav from './components/TopNav.jsx'
import PipelineIndicator from './components/PipelineIndicator.jsx'
import Toasts from './components/Toasts.jsx'
import CitizenPortal from './views/CitizenPortal.jsx'
import OfficerDashboard from './views/OfficerDashboard.jsx'
import ClustersHITL from './views/ClustersHITL.jsx'
import Landing from './views/Landing.jsx'
import { useStore } from './state/store.jsx'

export default function App() {
  const { state } = useStore()
  // All three views stay mounted so chat history, running pipelines and filters
  // survive tab switches; only the active one is displayed.
  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-30">
        <TopNav />
        {state.view !== 'landing' && <PipelineIndicator />}
      </div>
      {state.view === 'landing' && <Landing />}
      <main className={`mx-auto max-w-[1600px] px-4 py-6 lg:px-6 ${state.view === 'landing' ? 'hidden' : ''}`}>
        <div className={state.view === 'citizen' ? '' : 'hidden'}><CitizenPortal /></div>
        <div className={state.view === 'officer' ? '' : 'hidden'}><OfficerDashboard /></div>
        <div className={state.view === 'clusters' ? '' : 'hidden'}><ClustersHITL /></div>
      </main>
      <footer className="mx-auto max-w-[1600px] px-4 py-6 text-center text-[11px] text-slate-400 lg:px-6">
        SamadhanAI prototype · AI Kaushal Hackathon — Universal Intake, Triage & Routing Engine · Demo data is illustrative
      </footer>
      <Toasts />
    </div>
  )
}
