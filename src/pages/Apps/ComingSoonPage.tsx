import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import { usePortal } from "../../components/layout/PortalLayout";
import { usePageTitle } from "../../hooks/usePageTitle";
import { applications } from "../../data/home";
import styles from "./ComingSoonPage.module.css";

/** Shown for applications that aren't live in SAMALI yet (MILAN, ARISE, AEBAS) */
export default function ComingSoonPage() {
  const { app: slug } = useParams();
  const { pathname } = useLocation();
  const { user } = usePortal();
  const app = applications.find((a) => a.slug === slug && a.slug !== "stira");
  usePageTitle(app?.name);
  if (!app) return <Navigate to="/dashboard" replace />;

  // If they followed a link to one feature, name it
  const feature = app.menuLinks.find((l) => pathname.startsWith(l.to));
  const stira = applications.find((a) => a.slug === "stira")!;

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="soon-title">
        <img className={styles.photo} src={app.image} alt="" />
        <div className={styles.copy}>
          <p className={styles.badge}>
            <span className={styles.dot} aria-hidden="true" />
            Being built
          </p>
          <h1 id="soon-title" className={styles.title}>
            {app.name} is on its way
          </h1>
          <p className={styles.fullName}>{app.fullName}</p>
          <p className={styles.lead}>
            {feature ? (
              <>
                <strong>{feature.label}</strong> is part of {app.name},
                which{" "}
              </>
            ) : (
              `${app.name} `
            )}
            isn’t available in SAMALI yet. We’re building it now, and it will
            appear on your dashboard when it’s ready. Until then, carry on with
            the current process.
          </p>
          <div className={styles.actions}>
            <Link to="/dashboard" className={`${styles.btn} ${styles.primary}`}>
              <Icon name="chevronLeft" size={16} />
              Back to my dashboard
            </Link>
            <Link to="/dashboard/feedback" className={styles.btn}>
              Tell us what you need
            </Link>
          </div>
        </div>
      </section>

      <div className={user.apps.includes("STIRA") ? styles.grid : undefined}>
        <section className={styles.card} aria-labelledby="soon-plan">
          <h2 id="soon-plan" className={styles.cardTitle}>
            What you’ll be able to do
          </h2>
          <ul className={styles.list}>
            {app.menuLinks.map((l) => (
              <li key={l.to} aria-current={l === feature || undefined}>
                <Icon name="history" size={16} />
                {l.label}
              </li>
            ))}
          </ul>
        </section>

        {user.apps.includes("STIRA") && (
          <section className={styles.card} aria-labelledby="soon-live">
            <h2 id="soon-live" className={styles.cardTitle}>
              Ready to use now
            </h2>
            <p className={styles.cardText}>
              <strong>{stira.name}</strong> · {stira.fullName}
            </p>
            <Link to={stira.href} className={styles.textLink}>
              Open {stira.name}
              <Icon name="arrowRight" size={14} />
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
