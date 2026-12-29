import { useId } from 'react'
import { SCALES } from '../shared/surveys.ts'
import type { Answers, Section, Value } from '../shared/types.ts'
import { isVisible } from '../shared/validate.ts'
import { QuestionField } from './QuestionField.tsx'

type Props = {
  section: Section
  answers: Answers
  errors: Record<string, string>
  onChange: (id: string, value: Value | undefined) => void
}

export function SectionCard({ section, answers, errors, onChange }: Props) {
  const headingId = useId()
  return (
    <section className="card" aria-labelledby={headingId}>
      <h2 id={headingId}>{section.title}</h2>
      {section.note && <p className="section-note">{section.note}</p>}
      {section.questions.some((q) => q.type === 'rating' && q.scale !== 'relevance') && (
        <p className="scale-note">{SCALES.agreement.map((label, i) => `${i + 1} = ${label}`).join(', ')}</p>
      )}
      {section.questions.filter((q) => isVisible(q, answers)).map((q) => (
        <QuestionField key={q.id} question={q} answers={answers} error={errors[q.id]} onChange={(v) => onChange(q.id, v)} />
      ))}
    </section>
  )
}
