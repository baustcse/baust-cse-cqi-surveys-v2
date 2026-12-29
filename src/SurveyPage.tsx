import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { PRIVACY_NOTE } from '../shared/surveys.ts'
import type { Answers, Survey, Value } from '../shared/types.ts'
import { initialAnswers, isVisible, questionsOf, refreshErrors, validate } from '../shared/validate.ts'
import { SectionCard } from './SectionCard.tsx'
import { focusFirstError, sendResponse } from './submit.ts'

type Status = 'editing' | 'sending' | 'sent'

export function SurveyPage({ survey }: { survey: Survey }) {
  const [answers, setAnswers] = useState<Answers>(() => initialAnswers(survey))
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

  function setAnswer(id: string, value: Value | undefined) {
    const next = { ...answers, [id]: value }
    setAnswers(next)
    setErrors((old) => refreshErrors(survey, next, old))
  }

  function showErrors(found: Record<string, string>) {
    setErrors(found)
    focusFirstError(survey, found)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (status === 'sending') return
    setSendError('')
    const { errors: found } = validate(survey, answers)
    if (Object.keys(found).length > 0) return showErrors(found)

    setStatus('sending')
    const result = await sendResponse(survey, answers)
    if (result.ok) return setStatus('sent')
    setStatus('editing')
    if (result.errors) return showErrors(result.errors)
    setSendError(result.message)
  }

  function startAgain() {
    const keep = survey.repeat?.keep ?? []
    setAnswers({ ...initialAnswers(survey), ...Object.fromEntries(keep.map((id) => [id, answers[id]])) })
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
        {survey.sections.map((section) => (
          <SectionCard key={section.title} section={section} answers={answers} errors={errors} onChange={setAnswer} />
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
