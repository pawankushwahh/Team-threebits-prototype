import AppShell from './components/AppShell.jsx'
import LandingNav from './components/LandingNav.jsx'
import Toasts from './components/Toasts.jsx'
import Landing from './views/Landing.jsx'
import CitizenPortal from './views/CitizenPortal.jsx'
import OfficerDashboard from './views/OfficerDashboard.jsx'
import ClustersHITL from './views/ClustersHITL.jsx'
import { useStore } from './state/store.jsx'

export default function App() {
  const { state } = useStore()
  const landing = state.view === 'landing'
  // The three app views stay mounted inside the shell (hidden when inactive) so chat
  // history, running pipelines and filters survive navigation, including to the Overview.
  return (
    <>
      {landing && (
        <div className="min-h-screen bg-background">
          <LandingNav />
          <Landing />
        </div>
      )}
      <div className={landing ? 'hidden' : ''}>
        <AppShell>
          <main className="themed mx-auto max-w-[1440px] p-4 lg:p-6">
            <div className={state.view === 'citizen' ? '' : 'hidden'}><CitizenPortal /></div>
            <div className={state.view === 'officer' ? '' : 'hidden'}><OfficerDashboard /></div>
            <div className={state.view === 'clusters' ? '' : 'hidden'}><ClustersHITL /></div>
          </main>
          <footer className="px-6 pb-5 pt-2 text-center text-[11px] text-muted-foreground">
            SamadhanAI prototype for the AI Kaushal Hackathon. All demo data is illustrative.
          </footer>
        </AppShell>
      </div>
      <Toasts />
    </>
  )
}
