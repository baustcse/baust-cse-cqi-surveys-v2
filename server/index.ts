import { existsSync } from 'node:fs'
import path from 'node:path'
import express, { type ErrorRequestHandler } from 'express'
import { SURVEYS } from '../shared/surveys.ts'
import { validate } from '../shared/validate.ts'
import { admin } from './admin.ts'
import { pool, saveResponse } from './db.ts'

const app = express()
app.disable('x-powered-by')
// Proxies whose X-Forwarded-For header is believed. The default covers the Vite dev server.
const trust = process.env.TRUST_PROXY ?? 'loopback'
app.set('trust proxy', /^\d+$/.test(trust) ? Number(trust) : trust)
app.use(express.json({ limit: '100kb' }))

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

const dist = path.resolve(import.meta.dirname, '../dist')
if (existsSync(dist)) {
  app.use(express.static(dist))
  app.get('/{*page}', (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = typeof error.status === 'number' && error.status < 500 ? error.status : 500
  // Log the message only: the full error can contain the respondent's answers.
  if (status === 500) console.error('Request failed:', error.code ?? '', error.message)
  res.status(status).json({ message: status === 500 ? 'The server could not complete the request.' : 'The request could not be read.' })
}
app.use(onError)

const port = Number(process.env.PORT ?? 8787)
const host = process.env.HOST ?? '127.0.0.1'
app.listen(port, host, (error) => {
  if (error) throw error
  console.log(`API ready on http://${host}:${port}`)
})
