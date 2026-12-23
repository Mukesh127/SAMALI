import { Navigate, RouterProvider, createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AccessibilityProvider } from './context/AccessibilityContext'
import SiteLayout from './components/layout/SiteLayout'
import HomePage from './pages/Home/HomePage'
import LoginPage from './pages/Login/LoginPage'
import ParichayRedirect from './pages/Login/ParichayRedirect'
import NotFoundPage from './pages/NotFound/NotFoundPage'
import PortalLayout, { RequireRole } from './components/layout/PortalLayout'
import RegisterPage from './pages/Register/RegisterPage'
import RegistrationStatusPage from './pages/Register/RegistrationStatusPage'
import AdminHomePage from './pages/Admin/AdminHomePage'
import ManageUsersPage from './pages/Admin/ManageUsersPage'
import AccountLockPage from './pages/Admin/AccountLockPage'
import MasterDataPage from './pages/Admin/MasterDataPage'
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
        <Route path="register" element={<RegisterPage />} />
        <Route path="registration-status" element={<RegistrationStatusPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      {/* Signed-in portal: redirects to /login without a session */}
      <Route path="dashboard" element={<PortalLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="admin" element={<RequireRole roles={['Admin', 'Super Admin']}><AdminHomePage /></RequireRole>} />
        <Route path="admin/users" element={<RequireRole roles={['Super Admin']}><ManageUsersPage /></RequireRole>} />
        <Route path="admin/account-lock" element={<RequireRole roles={['Super Admin']}><AccountLockPage /></RequireRole>} />
        <Route path="admin/designations" element={<RequireRole roles={['Super Admin']}><MasterDataPage key="designations" kind="designations" /></RequireRole>} />
        <Route path="admin/offices" element={<RequireRole roles={['Super Admin']}><MasterDataPage key="offices" kind="offices" /></RequireRole>} />
        <Route path="admin/divisions" element={<RequireRole roles={['Super Admin']}><MasterDataPage key="divisions" kind="divisions" /></RequireRole>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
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
