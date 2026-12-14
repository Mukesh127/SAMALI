import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import { applications } from '../../data/home'
import styles from './MegaMenu.module.css'

interface MegaMenuProps {
  id: string
  open: boolean
  onNavigate: () => void
}

export default function MegaMenu({ id, open, onNavigate }: MegaMenuProps) {
  return (
    <div id={id} className={`${styles.panel} ${open ? styles.open : ''}`} inert={!open}>
      <nav className={`container ${styles.inner}`} aria-label="Applications">
        {applications.map((app) => (
          <div key={app.slug} className={styles.col}>
            <div className={styles.thumb}>
              <img src={app.image} alt="" loading="lazy" width={195} height={108} />
            </div>
            <h2 className={styles.name}>{app.name}</h2>
            <ul className={styles.links}>
              {app.menuLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={styles.link} onClick={onNavigate}>
                    <span>{link.label}</span>
                    <Icon name="chevronRight" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link to={app.href} className={styles.openApp} onClick={onNavigate}>
              <span>Open {app.name}</span>
              <Icon name="arrowRight" />
            </Link>
          </div>
        ))}
      </nav>
    </div>
  )
}
