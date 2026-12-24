import type { Role } from './data/users'
import { Navigate, RouterProvider, createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AccessibilityProvider } from './context/AccessibilityContext'
import SiteLayout from './components/layout/SiteLayout'
import HomePage from './pages/Home/HomePage'
import LoginPage from './pages/Login/LoginPage'
import ParichayRedirect from './pages/Login/ParichayRedirect'
import NotFoundPage from './pages/NotFound/NotFoundPage'
import PortalLayout, { RequireApp, RequireRole } from './components/layout/PortalLayout'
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
import StiraDashboard from './pages/Stira/StiraDashboard'
import StiraAdminDashboard from './pages/Stira/StiraAdminDashboard'
import RequisitionPage from './pages/Stira/RequisitionPage'
import ReturnPage from './pages/Stira/ReturnPage'
import TrackPage from './pages/Stira/TrackPage'
import ApprovalsPage from './pages/Stira/ApprovalsPage'
import ReturnApprovalsPage from './pages/Stira/ReturnApprovalsPage'
import IssuePage from './pages/Stira/IssuePage'
import StockPage from './pages/Stira/StockPage'
import ReportsPage from './pages/Stira/ReportsPage'
import ComingSoonPage from './pages/Apps/ComingSoonPage'

const STAFF: Role[] = ['Admin', 'Super Admin']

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
      {/* Applications, inside the same signed-in shell */}
      <Route path="apps" element={<PortalLayout />}>
        <Route path="stira" element={<RequireApp app="STIRA" />}>
          <Route index element={<StiraDashboard />} />
          <Route path="admin" element={<RequireRole roles={STAFF}><StiraAdminDashboard /></RequireRole>} />
          <Route path="approvals" element={<RequireRole roles={STAFF}><ApprovalsPage /></RequireRole>} />
          <Route path="return-approvals" element={<RequireRole roles={STAFF}><ReturnApprovalsPage /></RequireRole>} />
          <Route path="issue" element={<RequireRole roles={STAFF}><IssuePage /></RequireRole>} />
          <Route path="stock" element={<RequireRole roles={STAFF}><StockPage /></RequireRole>} />
          <Route path="reports" element={<RequireRole roles={STAFF}><ReportsPage /></RequireRole>} />
          <Route path="requisition" element={<RequisitionPage />} />
          <Route path="return" element={<ReturnPage />} />
          <Route path="requests" element={<TrackPage />} />
          <Route path="returns" element={<Navigate to="/apps/stira/requests?view=returns" replace />} />
          <Route path="*" element={<Navigate to="/apps/stira" replace />} />
        </Route>
        <Route path=":app/*" element={<ComingSoonPage />} />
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
