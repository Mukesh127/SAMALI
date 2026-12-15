import { RouterProvider, createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AccessibilityProvider } from './context/AccessibilityContext'
import SiteLayout from './components/layout/SiteLayout'
import HomePage from './pages/Home/HomePage'
import LoginPage from './pages/Login/LoginPage'
import ParichayRedirect from './pages/Login/ParichayRedirect'
import NotFoundPage from './pages/NotFound/NotFoundPage'
import PortalLayout from './components/layout/PortalLayout'
import DashboardPage from './pages/Portal/DashboardPage'
import ProfilePage from './pages/Portal/ProfilePage'
import ActivityPage from './pages/Portal/ActivityPage'
import FeedbackPage from './pages/Portal/FeedbackPage'
import NotificationsPage from './pages/Portal/NotificationsPage'

// A data router, so pages can use useBlocker (e.g. to warn about unsaved profile edits)
const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="login/parichay" element={<ParichayRedirect />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      {/* Signed-in portal: redirects to /login without a session */}
      <Route path="dashboard" element={<PortalLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
    </>,
  ),
)

export default function App() {
  return (
    <AccessibilityProvider>
      <RouterProvider router={router} />
    </AccessibilityProvider>
  )
}
