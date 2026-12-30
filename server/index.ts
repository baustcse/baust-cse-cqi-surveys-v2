import { existsSync } from 'node:fs'
import path from 'node:path'
import express from 'express'
import { app } from './app.ts'

const server = express()
server.disable('x-powered-by')

const dist = path.resolve(import.meta.dirname, '../dist')
if (existsSync(dist)) {
  server.use(express.static(dist))
  server.get(/^\/(?!api(\/|$))/, (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}
server.use(app)

const port = Number(process.env.PORT ?? 8787)
const host = process.env.HOST ?? '127.0.0.1'
server.listen(port, host, (error) => {
  if (error) throw error
  console.log(`API ready on http://${host}:${port}`)
})
