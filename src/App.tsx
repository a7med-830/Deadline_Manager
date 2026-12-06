import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext'
import { UiProvider } from './context/UiContext'
import { AppShell } from './components/AppShell'
import { Wordmark } from './components/Icon'
import { SignInPage } from './pages/SignInPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { TodayPage } from './pages/TodayPage'
import { BoardPage } from './pages/BoardPage'
import { TaskDetailPage } from './pages/TaskDetailPage'
import { TaskCommentsPage } from './pages/TaskCommentsPage'
import { GroupPage } from './pages/GroupPage'
import { CoursesPage } from './pages/CoursesPage'
import { CoursePage } from './pages/CoursePage'
import { SchedulePage } from './pages/SchedulePage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { SettingsPage } from './pages/SettingsPage'

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg">
      <div className="flex flex-col items-center gap-4">
        <Wordmark />
        <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted" />
          Loading your deadlines
        </span>
      </div>
    </div>
  )
}

function ShellRoutes() {
  return (
    <UiProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<TodayPage />} />
          <Route path="board" element={<BoardPage />} />
          <Route path="task/:id" element={<TaskDetailPage />} />
          <Route path="task/:id/comments" element={<TaskCommentsPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:id" element={<CoursePage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="group" element={<GroupPage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </UiProvider>
  )
}

function Root() {
  const { session, loading: authLoading } = useAuth()
  const { groups, loading: workspaceLoading, skipped } = useWorkspace()

  if (authLoading) return <Splash />
  if (!session) return <SignInPage />
  if (workspaceLoading) return <Splash />
  if (groups.length === 0 && !skipped) return <OnboardingPage />

  return <ShellRoutes />
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <Root />
      </WorkspaceProvider>
    </AuthProvider>
  )
}
