import { Link } from 'react-router'
import { PRIVACY_NOTE, SURVEYS } from '../shared/surveys.ts'

export function Home() {
  return (
    <div className="page home">
      <div className="home-intro">
        <h1>Help improve the CSE program at BAUST</h1>
        <p className="lead">
          The department uses these surveys to review its courses and program outcomes. Choose the one that matches your role.
        </p>
        <p className="privacy">{PRIVACY_NOTE}</p>
      </div>
      <ul className="survey-list">
        {SURVEYS.map((s) => (
          <li key={s.slug}>
            <Link to={`/${s.slug}`}>
              <span className="audience">{s.audience}</span>
              <span className="survey-text">
                <strong>{s.title}</strong>
                <span>{s.summary}</span>
              </span>
              <span className="go" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
