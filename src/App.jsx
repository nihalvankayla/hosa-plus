import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import { useAuth } from './contexts/AuthContext.jsx'
import Analytics from './pages/Analytics.jsx'
import Auth from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import NewPassword from './pages/NewPassword.jsx'
import Officers from './pages/Officers.jsx'
import PlannerPage from './pages/PlannerPage.jsx'
import Study from './pages/Study.jsx'
import StudyPlan from './pages/StudyPlan.jsx'
import Testing from './pages/Testing.jsx'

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

  if (user && recovering) return <NewPassword />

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
        <Route
          path="/presentation"
          element={
            <DemoPlaceholder
              eyebrow="Non-SQT"
              title="Presentation Suite"
              description="Speech prep, slide outlines, rubrics, and timed delivery tools."
            />
          }
        />
        <Route
          path="/scenarios"
          element={
            <DemoPlaceholder
              eyebrow="Clinical"
              title="Scenario Lab"
              description="Full SOAP note clinical cases for Health Professions and Emergency events."
            />
          }
        />
        <Route
          path="/collaborators"
          element={
            <DemoPlaceholder
              eyebrow="Team"
              title="Collaborators"
              description="Study groups, peer review, chapter coordination, and shared readiness."
            />
          }
        />
        <Route path="/officers" element={<Officers />} />
      </Route>
    </Routes>
  )
}

function DemoPlaceholder({ eyebrow, title, description }) {
  return (
    <div className="view active">
      <div className="ph">
        <div>
          <div className="ph-eye">{eyebrow}</div>
          <div className="ph-title">{title}</div>
          <div className="ph-sub">{description}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-hd">
          <div className="card-title">Workspace Ready</div>
          <span className="ctag">Demo route</span>
        </div>
        <p className="side-copy">
          This route is separated so sidebar state behaves correctly while the full tool is wired up.
        </p>
      </div>
    </div>
  )
}

export default App
