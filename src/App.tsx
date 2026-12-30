import { lazy, Suspense, useEffect } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { SURVEYS } from '../shared/surveys.ts'
import { CoursePage } from './CoursePage.tsx'
import { Home } from './Home.tsx'
import { SurveyPage } from './SurveyPage.tsx'

// Not linked from anywhere, and loaded only when its address is opened.
const AdminPage = lazy(() => import('./AdminPage.tsx').then((m) => ({ default: m.AdminPage })))

export function App() {
  const { pathname } = useLocation()
  const survey = SURVEYS.find((s) => `/${s.slug}` === pathname)

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = survey ? `${survey.title} | BAUST CSE CQI Surveys` : 'BAUST CSE CQI Surveys'
  }, [pathname, survey])

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">CSE</span>
            <span>
              <strong>BAUST CSE CQI Surveys</strong>
              <small>Continuous Quality Improvement</small>
            </span>
          </Link>
          <nav aria-label="Surveys">
            {SURVEYS.map((s) => (
              <NavLink key={s.slug} to={`/${s.slug}`}>{s.navLabel}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          {SURVEYS.map((s) => (
            <Route key={s.slug} path={`/${s.slug}`} element={s.slug === 'course-evaluation' ? <CoursePage /> : <SurveyPage key={s.slug} survey={s} />} />
          ))}
          <Route path="/super-admin" element={<Suspense fallback={null}><AdminPage /></Suspense>} />
          <Route
            path="*"
            element={
              <div className="page message">
                <h1>Page not found</h1>
                <p>This address does not match any survey.</p>
                <Link className="button" to="/">See all surveys</Link>
              </div>
            }
          />
        </Routes>
      </main>
      <footer className="site-footer">
        Department of Computer Science and Engineering, Bangladesh Army University of Science and Technology (BAUST), Saidpur
      </footer>
    </>
  )
}
