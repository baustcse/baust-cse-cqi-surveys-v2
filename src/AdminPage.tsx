import { type FormEvent, Fragment, useEffect, useState } from 'react'
import { SCALES, SURVEYS } from '../shared/surveys.ts'
import type { Question, Survey, Value } from '../shared/types.ts'
import { optionsFor } from '../shared/validate.ts'

type Row = Record<string, Value> & { id: string; submitted_at: string; ip_address: string | null; device_id: string | null }
type Page = { rows: Row[]; total: number; pageSize: number }

/** Columns that identify a response in the list. Everything else is under "View answers". */
const SUMMARY: Record<string, string[]> = {
  'course-evaluation': ['student_id', 'course'],
  'po-attainment': ['student_id', 'student_name'],
  'employer-feedback': ['employer_name', 'organization_name'],
  'alumni-survey': ['student_name', 'student_id'],
}
const SHORT_LABELS: Record<string, string> = {
  student_id: 'Student ID', course: 'Course', student_name: 'Name', employer_name: 'Name', organization_name: 'Organization',
}

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'medium' })

class SignedOut extends Error {}

async function api<T>(path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/admin${path}`, body === undefined ? undefined : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } catch {
    throw new Error('The server could not be reached. Try again in a moment.')
  }
  const data = await response.json().catch(() => null)
  if (response.ok) return data
  const message = data?.message ?? 'The server could not complete the request.'
  throw response.status === 401 ? new SignedOut(message) : new Error(message)
}

function answerText(q: Question, value: Value | undefined, row: Row) {
  if (value === null || value === undefined) return q.type === 'rating' && q.na ? q.na : 'No answer'
  if (q.type === 'rating') return `${value} (${SCALES[q.scale ?? 'agreement'][Number(value) - 1]})`
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  const options = optionsFor(q, row)
  const name = (v: string) => options.find((o) => o.value === v)?.label ?? v
  if (Array.isArray(value)) return value.length > 0 ? value.map(name).join(', ') : 'None selected'
  return name(String(value))
}

export function AdminPage() {
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  const [signedOut, setSignedOut] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setError('')
    try {
      setCounts((await api<{ counts: Record<string, number> }>('/surveys')).counts)
      setSignedOut(false)
    } catch (e) {
      if (e instanceof SignedOut) setSignedOut(true)
      else setError((e as Error).message)
    }
  }
  useEffect(() => { void load() }, [])

  if (signedOut) return <SignIn onDone={load} />
  if (!counts) {
    return (
      <div className="page message">
        <h1>Survey responses</h1>
        {error ? <><p className="error" role="alert">{error}</p><button className="button" type="button" onClick={load}>Try again</button></> : <p>Loading…</p>}
      </div>
    )
  }
  return <Responses counts={counts} onRefresh={load} onSignedOut={() => { setCounts(null); setSignedOut(true) }} />
}

function SignIn({ onDone }: { onDone: () => Promise<void> }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await api('/login', { email: form.get('email'), password: form.get('password') })
      await onDone()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page sign-in">
      <h1>Admin sign in</h1>
      <form className="card" onSubmit={submit}>
        <label htmlFor="admin-email">E-mail address</label>
        <input id="admin-email" name="email" type="email" autoComplete="username" required />
        <label htmlFor="admin-password">Password</label>
        <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  )
}

function Responses({ counts, onRefresh, onSignedOut }: { counts: Record<string, number>; onRefresh: () => Promise<void>; onSignedOut: () => void }) {
  const [survey, setSurvey] = useState(SURVEYS[0])
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [data, setData] = useState<Page | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState('')

  useEffect(() => {
    let current = true
    setData(null)
    setError('')
    setOpen('')
    api<Page>(`/surveys/${survey.slug}/responses?page=${page}`).then(
      (result) => { if (current) setData(result) },
      (e) => {
        if (!current) return
        if (e instanceof SignedOut) onSignedOut()
        else setError(e.message)
      },
    )
    return () => { current = false }
  }, [survey, page, reload])

  async function signOut() {
    try {
      await api('/logout', {})
      onSignedOut()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const summary = SUMMARY[survey.slug]

  return (
    <div className="page admin">
      <div className="admin-head">
        <h1>Survey responses</h1>
        <button className="link" type="button" onClick={signOut}>Sign out</button>
      </div>

      <div className="admin-tabs" role="group" aria-label="Survey">
        {SURVEYS.map((s) => (
          <button key={s.slug} type="button" aria-pressed={s === survey} onClick={() => { setSurvey(s); setPage(1) }}>
            {s.navLabel} <span>{s === survey && data ? data.total : counts[s.slug]}</span>
          </button>
        ))}
      </div>

      <section className="card" aria-label={survey.title}>
        <div className="admin-head">
          <h2>{survey.title}</h2>
          <div className="actions">
            <button className="link" type="button" onClick={() => { setReload((n) => n + 1); void onRefresh() }}>Refresh</button>
            <a className="link" href={`/api/admin/surveys/${survey.slug}/responses.csv`} download>Download all as CSV</a>
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        {!data && !error && <p className="section-note">Loading…</p>}
        {data?.total === 0 && <p className="section-note">No responses yet.</p>}
        {data && data.rows.length > 0 && (
          <>
            <p className="section-note">Newest first. Times are in Bangladesh time.</p>
            <div className="table-scroll">
              <table className="responses">
                <thead>
                  <tr>
                    <th scope="col">Submitted</th>
                    {summary.map((id) => <th key={id} scope="col">{SHORT_LABELS[id]}</th>)}
                    <th scope="col">IP address</th>
                    <th scope="col">Device ID</th>
                    <th scope="col">Answers</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <Fragment key={row.id}>
                      <tr>
                        <td>{time.format(new Date(row.submitted_at))}</td>
                        {summary.map((id) => <td key={id}>{String(row[id] ?? '')}</td>)}
                        <td>{row.ip_address ?? 'Not recorded'}</td>
                        <td className="device">{row.device_id ?? 'Not recorded'}</td>
                        <td>
                          <button className="link" type="button" aria-expanded={open === row.id} onClick={() => setOpen(open === row.id ? '' : row.id)}>
                            {open === row.id ? 'Hide' : 'View'}
                          </button>
                        </td>
                      </tr>
                      {open === row.id && (
                        <tr><td colSpan={summary.length + 4}><AnswerList survey={survey} row={row} /></td></tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {pages > 1 && (
          <div className="pager">
            <button className="button secondary" type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button className="button secondary" type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </div>
  )
}

function AnswerList({ survey, row }: { survey: Survey; row: Row }) {
  return (
    <div className="answers">
      {Object.keys(survey.constants ?? {}).map((name) => <p key={name}>Semester: <strong>{String(row[name])}</strong></p>)}
      {survey.sections.map((section) => (
        <section key={section.title}>
          <h3>{section.title}</h3>
          <dl>
            {section.questions.map((q) => (
              <div key={q.id}>
                <dt>{q.code && `${q.code}: `}{q.labelFor?.(row) ?? q.label}</dt>
                <dd>{answerText(q, row[q.id], row)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
