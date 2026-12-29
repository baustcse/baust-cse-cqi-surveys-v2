export type Value = string | number | boolean | string[] | null
export type Answers = Record<string, Value | undefined>
export type Option = { value: string; label: string; detail?: string }

type Base = {
  /** Also the database column name. */
  id: string
  label: string
  /** Overrides the label on screen when it depends on other answers. */
  labelFor?: (answers: Answers) => string
  /** The answer a new form starts with. */
  initial?: Value
  /** Short tag shown before the label, such as PO1. */
  code?: string
  help?: string
  required?: boolean
  /** When this returns false the question is hidden and saved as NULL. */
  showIf?: (answers: Answers) => boolean
}

export type Question = Base &
  (
    | { type: 'text' | 'textarea' | 'email' | 'tel' | 'student_id' | 'year'; maxLength?: number; autoComplete?: string }
    | { type: 'single' | 'dropdown' | 'multi'; options: Option[] | ((answers: Answers) => Option[]); emptyText?: string }
    | { type: 'yesno' }
    /** `na` adds a "Not applicable" style choice, which is saved as NULL. */
    | { type: 'rating'; scale?: 'agreement' | 'relevance'; na?: string }
  )

export type Section = { title: string; note?: string; questions: Question[] }

export type Survey = {
  slug: string
  table: string
  number: string
  title: string
  navLabel: string
  audience: string
  summary: string
  intro: string
  sections: Section[]
  /** Fixed values the server saves with every response. */
  constants?: Record<string, string>
  /** Offered after submitting, with these answers carried over. */
  repeat?: { label: string; keep: string[] }
}
