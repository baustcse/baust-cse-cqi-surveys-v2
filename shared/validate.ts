import type { Answers, Option, Question, Survey, Value } from './types.ts'

export const MAX_TEXT = 300
export const MAX_TEXTAREA = 2000

const PATTERNS: Partial<Record<Question['type'], [RegExp, string]>> = {
  student_id: [/^(080\d{13}|\d{9})$/, 'Enter a 16-digit ID starting with 080, or a 9-digit ID.'],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a full e-mail address, such as name@example.com.'],
  tel: [/^\+?[\d\s()-]{6,20}$/, 'Enter a phone number using digits, such as 01712345678.'],
  year: [/^20\d{2}$/, 'Enter a four-digit year, such as 2024.'],
}

export const isVisible = (q: Question, answers: Answers) => !q.showIf || q.showIf(answers)

export const optionsFor = (q: Question, answers: Answers): Option[] =>
  'options' in q ? (typeof q.options === 'function' ? q.options(answers) : q.options) : []

export const questionsOf = (survey: Survey) => survey.sections.flatMap((s) => s.questions)

/** The answers a blank form starts with. */
export const initialAnswers = (survey: Survey): Answers =>
  Object.fromEntries(questionsOf(survey).filter((q) => q.initial !== undefined).map((q) => [q.id, q.initial]))

/** Re-checks only what is already flagged, so nobody is told off while still typing. */
export function refreshErrors(survey: Survey, answers: Answers, flagged: Record<string, string>) {
  const latest = validate(survey, answers).errors
  return Object.fromEntries(Object.keys(flagged).filter((id) => latest[id]).map((id) => [id, latest[id]]))
}

/** Checks one visible answer. Returns the value to save, or an error message. */
function check(q: Question, answers: Answers): { value: Value } | { error: string } {
  const raw = answers[q.id]

  switch (q.type) {
    case 'rating':
      // "Not applicable" is an explicit null, so a skipped question is still an error.
      if (raw === null && q.na) return { value: null }
      if (typeof raw === 'number' && [1, 2, 3, 4].includes(raw)) return { value: raw }
      return { error: q.na ? `Choose a rating or “${q.na}”.` : 'Choose a rating.' }

    case 'yesno':
      return typeof raw === 'boolean' ? { value: raw } : { error: 'Choose Yes or No.' }

    case 'multi': {
      const chosen = raw ?? []
      const allowed = optionsFor(q, answers).map((o) => o.value)
      if (!Array.isArray(chosen) || !chosen.every((v) => allowed.includes(v))) return { error: 'Choose from the options listed.' }
      if (q.required && chosen.length === 0) return { error: 'Choose at least one option.' }
      return { value: allowed.filter((v) => chosen.includes(v)) }
    }

    case 'single':
    case 'dropdown':
      if (raw === undefined || raw === null || raw === '') return q.required ? { error: 'Choose an option.' } : { value: null }
      return optionsFor(q, answers).some((o) => o.value === raw) ? { value: raw } : { error: 'Choose from the options listed.' }

    default: {
      if (raw !== undefined && raw !== null && typeof raw !== 'string') return { error: 'Enter text.' }
      const text = (raw ?? '').trim()
      if (!text) return q.required ? { error: 'Fill in this field.' } : { value: null }
      const max = q.maxLength ?? (q.type === 'textarea' ? MAX_TEXTAREA : MAX_TEXT)
      if (text.length > max) return { error: `Use ${max} characters or fewer.` }
      if (text.includes('\0')) return { error: 'Remove the unsupported characters.' }
      const pattern = PATTERNS[q.type]
      if (pattern && !pattern[0].test(text)) return { error: pattern[1] }
      return { value: text }
    }
  }
}

/** Used by the browser for instant feedback and by the server before saving. */
export function validate(survey: Survey, answers: Answers) {
  const values: Record<string, Value> = {}
  const errors: Record<string, string> = {}
  for (const q of questionsOf(survey)) {
    if (!isVisible(q, answers)) {
      values[q.id] = null
      continue
    }
    const result = check(q, answers)
    if ('error' in result) errors[q.id] = result.error
    else values[q.id] = result.value
  }
  return { values, errors }
}
