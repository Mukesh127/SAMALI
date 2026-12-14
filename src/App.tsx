import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AccessibilityProvider } from './context/AccessibilityContext'
import SiteLayout from './components/layout/SiteLayout'
import HomePage from './pages/Home/HomePage'
import LoginPage from './pages/Login/LoginPage'
import ParichayRedirect from './pages/Login/ParichayRedirect'
import NotFoundPage from './pages/NotFound/NotFoundPage'

// Inner pages (dashboards etc.) get added here as they are designed.
export default function App() {
  return (
    <AccessibilityProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="login/parichay" element={<ParichayRedirect />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AccessibilityProvider>
  )
}
