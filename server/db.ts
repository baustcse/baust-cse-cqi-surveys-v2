import pg from 'pg'
import type { Survey, Value } from '../shared/types.ts'

for (const name of ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']) {
  if (process.env[name] === undefined) throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`)
}

export const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // A hosted database usually needs an encrypted connection.
  ssl: { require: { rejectUnauthorized: false }, verify: true }[process.env.DB_SSL ?? ''] ?? false,
  max: 10,
  connectionTimeoutMillis: 8000,
})

// Without this, a dropped idle connection would crash the server.
pool.on('error', (error) => console.error('Idle database connection failed:', error.message))

export type Origin = { ip_address: string | null; device_id: string | null }

export async function saveResponse(survey: Survey, values: Record<string, Value>, origin: Origin, client: pg.Pool | pg.PoolClient = pool) {
  const row = { ...values, ...survey.constants, ...origin }
  // Column names come from the survey definitions, never from the request.
  const names = Object.keys(row)
  const placeholders = names.map((_, i) => `$${i + 1}`)
  await client.query(`INSERT INTO ${survey.table} (${names.join(', ')}) VALUES (${placeholders.join(', ')})`, Object.values(row))
}
