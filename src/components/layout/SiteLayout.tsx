import { Outlet, useLocation } from 'react-router-dom'
import UtilityBar from './UtilityBar'
import Header from './Header'
import Footer from './Footer'
import styles from './SiteLayout.module.css'

export default function SiteLayout() {
  // On the homepage the header floats transparently over the hero photo.
  const overlay = useLocation().pathname === '/'

  return (
    <>
      <UtilityBar />
      <div className={styles.shell}>
        <Header overlay={overlay} />
        <main id="main-content" tabIndex={-1} className={styles.main}>
          <Outlet />
        </main>
      </div>
      <Footer />
    </>
  )
}
