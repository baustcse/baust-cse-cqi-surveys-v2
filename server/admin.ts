import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto'
import express, { type RequestHandler } from 'express'
import { SURVEYS } from '../shared/surveys.ts'
import { questionsOf } from '../shared/validate.ts'
import { pool } from './db.ts'

const COOKIE = 'admin_session'
const SESSION_MS = 8 * 60 * 60 * 1000
const MAX_FAILURES = 10
const LOCK_MS = 15 * 60 * 1000
export const PAGE_SIZE = 50

// Kept in memory, so on Vercel each running instance counts separately.
const failures = new Map<string, { count: number; until: number }>()

const digest = (text: string) => createHash('sha256').update(text).digest()
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b))

// Sessions are signed rather than stored, because Vercel may answer each request from a different instance.
// The key comes from the sign-in details, so changing the password signs everyone out.
let key: Buffer | undefined
function sign(expires: number) {
  key ??= scryptSync(process.env.ADMIN_PASSWORD ?? '', `cqi-admin:${process.env.ADMIN_EMAIL}`, 32)
  return `${expires}.${createHmac('sha256', key).update(String(expires)).digest('hex')}`
}

function sessionToken(cookies: string | undefined) {
  const found = cookies?.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))
  return found?.slice(COOKIE.length + 1) ?? ''
}

const requireAdmin: RequestHandler = (req, res, next) => {
  const token = sessionToken(req.headers.cookie)
  const expires = Number(token.split('.')[0])
  const ready = process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
  if (ready && expires > Date.now() && same(token, sign(expires))) return next()
  res.status(401).json({ message: 'Sign in to continue.' })
}

const dhakaTime = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka', dateStyle: 'short', timeStyle: 'medium' })

function csvCell(value: unknown) {
  let text = value === null || value === undefined ? '' : Array.isArray(value) ? value.join('; ') : String(value)
  // Stops a spreadsheet from running a typed answer as a formula.
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export const admin = express.Router()

admin.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

admin.post('/login', (req, res) => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    res.status(503).json({ message: 'Admin sign-in is not set up on the server.' })
    return
  }
  const now = Date.now()
  for (const [ip, f] of failures) if (f.until <= now) failures.delete(ip)

  const from = req.ip ?? ''
  const failed = failures.get(from)
  if (failed && failed.count >= MAX_FAILURES) {
    res.status(429).json({ message: 'Too many failed attempts. Try again in 15 minutes.' })
    return
  }
  const { email, password } = (req.body ?? {}) as Record<string, unknown>
  const emailOk = same(String(email ?? '').trim().toLowerCase(), ADMIN_EMAIL.toLowerCase())
  const passwordOk = same(String(password ?? ''), ADMIN_PASSWORD)
  if (!emailOk || !passwordOk) {
    failures.set(from, { count: (failed?.count ?? 0) + 1, until: now + LOCK_MS })
    res.status(401).json({ message: 'The e-mail address or password is incorrect.' })
    return
  }
  failures.delete(from)
  res.cookie(COOKIE, sign(now + SESSION_MS), { httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api/admin', maxAge: SESSION_MS })
  res.json({ ok: true })
})

admin.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE, { path: '/api/admin' })
  res.json({ ok: true })
})

admin.use(requireAdmin)

/** Number of responses to each survey. */
admin.get('/surveys', async (_req, res) => {
  const counts = await Promise.all(SURVEYS.map(async (s) => {
    const { rows } = await pool.query(`SELECT count(*)::int AS total FROM ${s.table}`)
    return [s.slug, rows[0].total] as const
  }))
  res.json({ counts: Object.fromEntries(counts) })
})

admin.get('/surveys/:slug/responses', async (req, res) => {
  const survey = SURVEYS.find((s) => s.slug === req.params.slug)
  if (!survey) {
    res.status(404).json({ message: 'Survey not found.' })
    return
  }
  const page = Math.min(Math.max(Math.trunc(Number(req.query.page)) || 1, 1), 1_000_000)
  const [rows, count] = await Promise.all([
    pool.query(`SELECT * FROM ${survey.table} ORDER BY id DESC LIMIT $1 OFFSET $2`, [PAGE_SIZE, (page - 1) * PAGE_SIZE]),
    pool.query(`SELECT count(*)::int AS total FROM ${survey.table}`),
  ])
  res.json({ rows: rows.rows, total: count.rows[0].total, pageSize: PAGE_SIZE })
})

admin.get('/surveys/:slug/responses.csv', async (req, res) => {
  const survey = SURVEYS.find((s) => s.slug === req.params.slug)
  if (!survey) {
    res.status(404).json({ message: 'Survey not found.' })
    return
  }
  const { rows } = await pool.query(`SELECT * FROM ${survey.table} ORDER BY id`)
  const constants = Object.keys(survey.constants ?? {})
  const questions = questionsOf(survey)
  const lines = [
    ['ID', 'Submitted at (Bangladesh time)', 'IP address', 'Device ID', ...constants, ...questions.map((q) => (q.code ? `${q.code}: ` : '') + q.label)],
    ...rows.map((r) => [
      Number(r.id), dhakaTime.format(r.submitted_at), r.ip_address, r.device_id,
      ...constants.map((name) => r[name]), ...questions.map((q) => r[q.id]),
    ]),
  ]
  res.attachment(`${survey.slug}-responses.csv`)
  // The byte order mark makes Excel read Bangla text correctly.
  res.type('text/csv').send('\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n'))
})
