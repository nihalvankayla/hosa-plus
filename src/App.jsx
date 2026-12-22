import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import PageBoundary from './components/PageBoundary.jsx'
import { useAuth } from './contexts/AuthContext.jsx'
import { lazyPage } from './lib/lazyPage.js'
import Auth from './pages/Auth.jsx'

// Pages load when they are first opened, so the app starts faster.
const Account = lazyPage(() => import('./pages/Account.jsx'))
const Analytics = lazyPage(() => import('./pages/Analytics.jsx'))
const Collaborators = lazyPage(() => import('./pages/Collaborators.jsx'))
const Dashboard = lazyPage(() => import('./pages/Dashboard.jsx'))
const Help = lazyPage(() => import('./pages/Help.jsx'))
const EventLab = lazyPage(() => import('./pages/EventLab.jsx'))
const Patients = lazyPage(() => import('./pages/Patients.jsx'))
const WarRoom = lazyPage(() => import('./pages/WarRoom.jsx'))
const Arena = lazyPage(() => import('./pages/Arena.jsx'))
const DailyDiagnosis = lazyPage(() => import('./pages/DailyDiagnosis.jsx'))
const Placement = lazyPage(() => import('./pages/Placement.jsx'))
const JudgeMode = lazyPage(() => import('./pages/JudgeMode.jsx'))
const MockStates = lazyPage(() => import('./pages/MockStates.jsx'))
const SpeechCoach = lazyPage(() => import('./pages/SpeechCoach.jsx'))
const NewPassword = lazyPage(() => import('./pages/NewPassword.jsx'))
const Officers = lazyPage(() => import('./pages/Officers.jsx'))
const PlannerPage = lazyPage(() => import('./pages/PlannerPage.jsx'))
const Presentation = lazyPage(() => import('./pages/Presentation.jsx'))
const Scenarios = lazyPage(() => import('./pages/Scenarios.jsx'))
const Study = lazyPage(() => import('./pages/Study.jsx'))
const StudyPlan = lazyPage(() => import('./pages/StudyPlan.jsx'))
const Testing = lazyPage(() => import('./pages/Testing.jsx'))

function App() {
  const { user, loading, connectionSlow, recovering } = useAuth()

  if (loading && connectionSlow) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f5f2eb] px-6 text-center text-[#15191d]">
        <div role="alert" className="max-w-sm">
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#095786]">HOSA+</div>
          <h1 className="mt-3 text-2xl font-bold">We can&apos;t reach HOSA+ right now</h1>
          <p className="mt-3 text-sm leading-6 text-[#5e6872]">
            Check your internet connection. If it&apos;s working, HOSA+ may be down for a few minutes.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-md bg-[#095786] px-5 py-3 text-sm font-bold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f5f2eb] font-mono text-xs uppercase tracking-[0.16em] text-[#095786]">
        Loading HOSA+
      </div>
    )
  }

  if (user && recovering) return <PageBoundary><NewPassword /></PageBoundary>

  return (
    <Routes>
      <Route path="/auth" element={<Auth />} />
      <Route element={user ? <AppLayout /> : <Navigate to="/auth" replace />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/study" element={<Study />} />
        <Route path="/study-plan" element={<StudyPlan />} />
        <Route path="/study/:eventId" element={<Navigate to="/study" replace />} />
        <Route path="/testing" element={<Testing />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/presentation" element={<Presentation />} />
        <Route path="/scenarios" element={<Scenarios />} />
        <Route path="/collaborators" element={<Collaborators />} />
        <Route path="/lab" element={<EventLab />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/warroom" element={<WarRoom />} />
        <Route path="/arena" element={<Arena />} />
        <Route path="/daily" element={<DailyDiagnosis />} />
        <Route path="/placement" element={<Placement />} />
        <Route path="/judge" element={<JudgeMode />} />
        <Route path="/mock" element={<MockStates />} />
        <Route path="/speech" element={<SpeechCoach />} />
        <Route path="/account" element={<Account />} />
        <Route path="/help" element={<Help />} />
        <Route path="/officers" element={<Officers />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}

export default App
