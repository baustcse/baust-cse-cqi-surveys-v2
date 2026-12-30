import { SURVEYS } from '../shared/surveys.ts'
import type { Question, Survey } from '../shared/types.ts'
import { questionsOf } from '../shared/validate.ts'

const literal = (text: string) => `'${text.replaceAll("'", "''")}'`

function column(q: Question) {
  const alwaysAnswered = q.required && !q.showIf
  const notNull = alwaysAnswered && !(q.type === 'rating' && q.na) ? ' NOT NULL' : ''
  if (q.type === 'rating') return `${q.id} smallint${notNull} CHECK (${q.id} BETWEEN 1 AND 4)`
  if (q.type === 'yesno') return `${q.id} boolean${notNull}`
  if (q.type === 'multi') return `${q.id} text[]${notNull}`
  return `${q.id} text${notNull}`
}

const ORIGIN_COLUMNS = ['ip_address text', 'device_id text']

function tableSql(survey: Survey) {
  const columns = [
    'id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY',
    'submitted_at timestamptz NOT NULL DEFAULT now()',
    ...ORIGIN_COLUMNS,
    ...Object.keys(survey.constants ?? {}).map((name) => `${name} text NOT NULL`),
    ...questionsOf(survey).map(column),
  ]
  const comments = questionsOf(survey).map((q) => {
    const na = q.type === 'rating' && q.na ? ` (NULL = ${q.na})` : ''
    return `COMMENT ON COLUMN ${survey.table}.${q.id} IS ${literal((q.code ? `${q.code}: ` : '') + q.label + na)};`
  })
  // Tables created before these columns existed.
  const added = ORIGIN_COLUMNS.map((c) => `ALTER TABLE ${survey.table} ADD COLUMN IF NOT EXISTS ${c};`).join('\n')
  return `CREATE TABLE IF NOT EXISTS ${survey.table} (\n  ${columns.join(',\n  ')}\n);\n${added}\n${comments.join('\n')}\n`
}

/** One table per survey, one column per question. */
export const schemaSql = () => SURVEYS.map(tableSql).join('\n')
