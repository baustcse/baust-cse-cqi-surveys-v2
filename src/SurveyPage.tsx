import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { PRIVACY_NOTE, SCALES } from '../shared/surveys.ts'
import type { Answers, Survey, Value } from '../shared/types.ts'
import { isVisible, questionsOf, validate } from '../shared/validate.ts'
import { QuestionField } from './QuestionField.tsx'

type Status = 'editing' | 'sending' | 'sent'

export function SurveyPage({ survey }: { survey: Survey }) {
  const [answers, setAnswers] = useState<Answers>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Status>('editing')
  const [sendError, setSendError] = useState('')
  const doneHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (status === 'sent') {
      window.scrollTo(0, 0)
      doneHeading.current?.focus()
    }
  }, [status])

  const allQuestions = questionsOf(survey)
  const required = allQuestions.filter((q) => q.required && isVisible(q, answers))
  const outstanding = validate(survey, answers).errors
  const done = required.filter((q) => !outstanding[q.id]).length
  const errorCount = Object.keys(errors).length

  function setAnswer(id: string, value: Value) {
    const next = { ...answers, [id]: value }
    const resets = allQuestions.find((q) => q.id === id)?.resets ?? []
    for (const other of resets) delete next[other]
    setAnswers(next)
    // Re-check only what is already flagged, so nobody is told off while still typing.
    const latest = validate(survey, next).errors
    setErrors((old) => Object.fromEntries(Object.keys(old).filter((key) => latest[key]).map((key) => [key, latest[key]])))
  }

  function showErrors(found: Record<string, string>) {
    setErrors(found)
    const first = allQuestions.find((q) => found[q.id])
    if (!first) return
    requestAnimationFrame(() => {
      const block = document.getElementById(`q-${first.id}`)
      block?.scrollIntoView({ block: 'center' })
      block?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true })
    })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (status === 'sending') return
    setSendError('')
    const { errors: found } = validate(survey, answers)
    if (Object.keys(found).length > 0) return showErrors(found)

    setStatus('sending')
    try {
      const response = await fetch(`/api/surveys/${survey.slug}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(answers),
      })
      if (response.ok) return setStatus('sent')
      setStatus('editing')
      const result = await response.json().catch(() => null)
      if (response.status === 422 && result?.errors) return showErrors(result.errors)
    } catch {
      setStatus('editing')
    }
    setSendError('Your response was not saved because the server could not be reached. Your answers are still here, so please try again in a moment.')
  }

  function startAgain() {
    const keep = survey.repeat?.keep ?? []
    setAnswers(Object.fromEntries(keep.map((id) => [id, answers[id]])))
    setErrors({})
    setStatus('editing')
    window.scrollTo(0, 0)
  }

  if (status === 'sent') {
    return (
      <div className="page message">
        <h1 ref={doneHeading} tabIndex={-1}>Response saved</h1>
        <p>Thank you. The department will use your answers to improve the program.</p>
        <div className="actions">
          {survey.repeat && <button className="button" type="button" onClick={startAgain}>{survey.repeat.label}</button>}
          <Link className={survey.repeat ? 'button secondary' : 'button'} to="/">See all surveys</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page form-page">
      <h1>{survey.title}</h1>
      <p className="lead">{survey.intro}</p>
      <p className="privacy">{PRIVACY_NOTE}</p>

      <div className="progress">
        <progress max={required.length} value={done} aria-label="Required questions answered" />
        <span>{done} of {required.length} required</span>
      </div>

      <form onSubmit={submit} noValidate>
        {survey.sections.map((section, i) => (
          <section key={section.title} aria-labelledby={`section-${i}`}>
            <h2 id={`section-${i}`}>{section.title}</h2>
            {section.note && <p className="section-note">{section.note}</p>}
            {section.questions.some((q) => q.type === 'rating' && q.scale !== 'relevance') && (
              <p className="scale-note">{SCALES.agreement.map((label, n) => `${n + 1} = ${label}`).join(', ')}</p>
            )}
            {section.questions.filter((q) => isVisible(q, answers)).map((q) => (
              <QuestionField key={q.id} question={q} answers={answers} error={errors[q.id]} onChange={(v) => setAnswer(q.id, v)} />
            ))}
          </section>
        ))}

        <div className="submit-row">
          <div role="alert">
            {errorCount > 0 && (
              <p className="error">{errorCount === 1 ? '1 question needs' : `${errorCount} questions need`} an answer or a correction.</p>
            )}
            {sendError && <p className="error">{sendError}</p>}
          </div>
          <button className="button" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Submitting…' : 'Submit response'}
          </button>
        </div>
      </form>
    </div>
  )
}
