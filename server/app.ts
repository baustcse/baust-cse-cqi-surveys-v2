import express, { type ErrorRequestHandler } from 'express'
import { SURVEYS } from '../shared/surveys.ts'
import { validate } from '../shared/validate.ts'
import { admin } from './admin.ts'
import { pool, saveResponse } from './db.ts'
import { schemaSql } from './schema.ts'

/** The API only. server/index.ts adds the website and api/index.ts runs this on Vercel. */
export const app = express()
app.disable('x-powered-by')
// Proxies whose X-Forwarded-For header is believed. Vercel replaces that header itself, so it is safe there.
// Elsewhere the default covers the Vite dev server.
const trust = process.env.TRUST_PROXY ?? 'loopback'
app.set('trust proxy', process.env.VERCEL ? true : /^\d+$/.test(trust) ? Number(trust) : trust)
app.use(express.json({ limit: '100kb' }))

// Vercel has no shell in which to run `npm run db:setup`, and a hosted database may be a different
// branch than the one that was set up locally, so each instance creates any missing tables before
// it answers. The statements only add what is absent, so running them again changes nothing.
let ready: Promise<unknown> | undefined
app.use(async (_req, _res, next) => {
  try {
    ready ??= pool.query(`BEGIN;\n${schemaSql()}\nCOMMIT;`)
    await ready
    next()
  } catch (error) {
    ready = undefined // the next request tries again
    next(error)
  }
})

app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true })
})

app.post('/api/surveys/:slug/responses', async (req, res) => {
  const survey = SURVEYS.find((s) => s.slug === req.params.slug)
  if (!survey) {
    res.status(404).json({ message: 'Survey not found.' })
    return
  }
  const body: unknown = req.body
  const answers = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
  const { values, errors } = validate(survey, answers as Record<string, never>)
  if (Object.keys(errors).length > 0) {
    res.status(422).json({ message: 'Some answers need attention.', errors })
    return
  }
  const device = req.get('X-Device-Id') ?? ''
  await saveResponse(survey, values, {
    ip_address: req.ip?.replace(/^::ffff:/, '') ?? null,
    device_id: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(device) ? device : null,
  })
  res.status(201).json({ ok: true })
})

app.use('/api/admin', admin)

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Not found.' })
})

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = typeof error.status === 'number' && error.status < 500 ? error.status : 500
  // Log the message only: the full error can contain the respondent's answers.
  if (status === 500) console.error('Request failed:', error.code ?? '', error.message)
  res.status(status).json({ message: status === 500 ? 'The server could not complete the request.' : 'The request could not be read.' })
}
app.use(onError)
