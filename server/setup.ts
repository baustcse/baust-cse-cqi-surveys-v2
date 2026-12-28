import { pool } from './db.ts'
import { schemaSql } from './schema.ts'

// Creates any missing survey tables. Existing tables and their data are left alone.
try {
  await pool.query(`BEGIN;\n${schemaSql()}\nCOMMIT;`)
  console.log('Survey tables are ready.')
} finally {
  await pool.end()
}
