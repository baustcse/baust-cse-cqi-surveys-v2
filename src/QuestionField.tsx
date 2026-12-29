import type { ReactNode } from 'react'
import { SCALES } from '../shared/surveys.ts'
import type { Answers, Question, Value } from '../shared/types.ts'
import { MAX_TEXT, MAX_TEXTAREA, optionsFor } from '../shared/validate.ts'

type Props = { question: Question; answers: Answers; error?: string; onChange: (value: Value | undefined) => void }

export function QuestionField({ question: q, answers, error, onChange }: Props) {
  const value = answers[q.id]
  const describedBy = [q.help && `${q.id}-help`, error && `${q.id}-error`].filter(Boolean).join(' ') || undefined
  const shared = { id: q.id, name: q.id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy }

  const label = (
    <>
      {q.code && <span className="code">{q.code}</span>}
      {q.labelFor?.(answers) ?? q.label}
      {!q.required && <span className="optional"> (optional)</span>}
    </>
  )
  const extras = (
    <>
      {q.help && <p className="help" id={`${q.id}-help`}>{q.help}</p>}
      {error && <p className="error" id={`${q.id}-error`}>{error}</p>}
    </>
  )

  // Single controls use a <label>; groups of choices use a <fieldset> and <legend>.
  const field = (control: ReactNode) => (
    <div className="question" id={`q-${q.id}`} data-invalid={error ? '' : undefined}>
      <label className="question-label" htmlFor={q.id}>{label}</label>
      {extras}
      {control}
    </div>
  )
  const group = (control: ReactNode) => (
    <fieldset className="question" id={`q-${q.id}`} data-invalid={error ? '' : undefined} aria-describedby={describedBy}>
      <legend className="question-label">{label}</legend>
      {extras}
      {control}
    </fieldset>
  )
  // Clicking a selected option again clears it.
  const radio = (key: string, checked: boolean, next: Value, content: ReactNode, className = 'choice') => (
    <label key={key} className={className}>
      <input
        type="radio"
        name={q.id}
        checked={checked}
        onChange={() => onChange(next)}
        onClick={checked ? () => onChange(undefined) : undefined}
        // Browsers ignore the space bar on a selected radio button, so it is handled here.
        onKeyUp={(e) => {
          if (e.key !== ' ' || !checked) return
          e.preventDefault()
          onChange(undefined)
        }}
      />
      {content}
    </label>
  )

  switch (q.type) {
    case 'rating':
      return group(
        <div className={q.na ? 'rating has-na' : 'rating'}>
          {SCALES[q.scale ?? 'agreement'].map((text, i) =>
            radio(String(i), value === i + 1, i + 1, <><b>{i + 1}</b>{text && <span>{text}</span>}</>, 'rate'),
          )}
          {q.na && radio('na', value === null, null, <span>{q.na}</span>, 'rate na')}
        </div>,
      )

    case 'yesno':
      return group(
        <div className="choices">
          {radio('yes', value === true, true, 'Yes')}
          {radio('no', value === false, false, 'No')}
        </div>,
      )

    case 'single':
      return group(
        <div className="choices">{optionsFor(q, answers).map((o) => radio(o.value, value === o.value, o.value, o.label))}</div>,
      )

    case 'multi': {
      const chosen = Array.isArray(value) ? value : []
      const available = optionsFor(q, answers)
      if (available.length === 0) return group(<p className="empty">{q.emptyText}</p>)
      return group(
        <div className={available.some((o) => o.detail) ? 'choices stacked' : 'choices'}>
          {available.map((o) => (
            <label key={o.value} className="choice">
              <input
                type="checkbox"
                name={q.id}
                checked={chosen.includes(o.value)}
                onChange={(e) => onChange(e.target.checked ? [...chosen, o.value] : chosen.filter((v) => v !== o.value))}
              />
              {o.detail ? <span><b>{o.label}</b> {o.detail}</span> : o.label}
            </label>
          ))}
        </div>,
      )
    }

    case 'dropdown': {
      const available = optionsFor(q, answers)
      return field(
        <select {...shared} value={typeof value === 'string' ? value : ''} disabled={available.length === 0} onChange={(e) => onChange(e.target.value)}>
          <option value="" disabled>{available.length === 0 ? q.emptyText : 'Select one'}</option>
          {available.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>,
      )
    }

    case 'textarea':
      return field(
        <textarea {...shared} rows={4} maxLength={q.maxLength ?? MAX_TEXTAREA} value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} />,
      )

    default: {
      const numeric = q.type === 'student_id' || q.type === 'year'
      return field(
        <input
          {...shared}
          type={q.type === 'email' || q.type === 'tel' ? q.type : 'text'}
          inputMode={numeric ? 'numeric' : undefined}
          autoComplete={q.autoComplete ?? (q.type === 'email' || q.type === 'tel' ? q.type : 'off')}
          maxLength={q.maxLength ?? MAX_TEXT}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        />,
      )
    }
  }
}
