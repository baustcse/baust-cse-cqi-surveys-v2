import { type FormEvent, useEffect, useRef } from 'react'
import { courseEvaluation as survey, PRIVACY_NOTE } from '../shared/surveys.ts'
import type { Answers, Value } from '../shared/types.ts'
import { optionsFor, questionsOf, refreshErrors, validate } from '../shared/validate.ts'
import { blankDraft, clearCourse, courseKey, type Draft, isStarted, openCourse, startOver, update, updateDraft, useCourseDrafts } from './courseDrafts.ts'
import { QuestionField } from './QuestionField.tsx'
import { SectionCard } from './SectionCard.tsx'
import { focusFirstError, sendResponse } from './submit.ts'

const question = (id: string) => questionsOf(survey).find((q) => q.id === id)!
const [, ...courseSections] = survey.sections

/** Dashboard columns, with the questions that decide whether each part is complete. */
const PARTS = [
  { title: 'Course teacher', ids: ['section_or_teacher'] },
  { title: 'POs', ids: ['achieved_pos'] },
  ...survey.sections.slice(2).map((s) => ({ title: s.title, ids: s.questions.map((q) => q.id) })),
]

const fullAnswers = (draft: Draft, studentId: string): Answers => ({
  ...draft.answers, student_id: studentId, level_term: draft.levelTerm, course: draft.course,
})

const courseName = (draft: Draft) =>
  optionsFor(question('course'), { level_term: draft.levelTerm }).find((o) => o.value === draft.course)?.label ?? draft.course

export function CoursePage() {
  const { studentId, studentIdError, levelTerm, active, drafts } = useCourseDrafts()
  const dashboard = useRef<HTMLHeadingElement>(null)
  const entries = Object.entries(drafts)
  const draft = drafts[active]
  const locked = entries.some(([, d]) => d.status !== 'editing')
  const unsent = entries.some(([, d]) => d.status !== 'submitted' && isStarted(d))

  // Every course of the chosen level-term, then courses started in another one, so no unsent answers are hidden.
  const rows = [
    ...optionsFor(question('course'), { level_term: levelTerm }).map(({ value }) =>
      drafts[courseKey(levelTerm, String(value))] ?? blankDraft(levelTerm, String(value))),
    ...entries.map(([, d]) => d).filter((d) => d.levelTerm !== levelTerm && (isStarted(d) || d.status !== 'editing')),
  ]

  const counted = levelTerm ? rows.filter((d) => d.levelTerm === levelTerm) : rows

  // Warn before a reload or closed tab discards answers that were not submitted.
  useEffect(() => {
    if (!unsent) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsent])

  function setStudentId(value: Value | undefined) {
    const next = String(value ?? '')
    const flagged: Record<string, string> = studentIdError ? { student_id: studentIdError } : {}
    update({ studentId: next, studentIdError: refreshErrors(survey, { student_id: next }, flagged).student_id ?? '' })
  }

  function setAnswer(id: string, value: Value | undefined) {
    const answers = { ...draft.answers, [id]: value }
    updateDraft(active, { answers, errors: refreshErrors(survey, fullAnswers({ ...draft, answers }, studentId), draft.errors) })
  }

  function showErrors(key: string, found: Record<string, string>) {
    const { student_id = '', ...errors } = found
    update({ studentIdError: student_id })
    updateDraft(key, { errors })
    focusFirstError(survey, found)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (draft.status !== 'editing') return
    const key = active
    const answers = fullAnswers(draft, studentId)
    const { errors } = validate(survey, answers)
    updateDraft(key, { sendError: '' })
    if (Object.keys(errors).length > 0) return showErrors(key, errors)

    updateDraft(key, { status: 'sending' })
    const result = await sendResponse(survey, answers)
    if (result.ok) {
      updateDraft(key, { status: 'submitted', errors: {} })
      dashboard.current?.scrollIntoView()
      dashboard.current?.focus({ preventScroll: true })
      return
    }
    updateDraft(key, { status: 'editing' })
    if (result.errors) showErrors(key, result.errors)
    else updateDraft(key, { sendError: result.message })
  }

  function confirmClear(key: string, d: Draft) {
    if (window.confirm(`Clear your answers for ${courseName(d)}?`)) clearCourse(key)
  }

  function confirmStartOver() {
    if (!unsent || window.confirm('Clear the student ID and every course, including answers you have not submitted?')) {
      startOver()
      window.scrollTo(0, 0)
    }
  }

  const errorCount = draft ? Object.keys(draft.errors).length + (studentIdError ? 1 : 0) : 0

  return (
    <div className="page form-page">
      <h1>{survey.title}</h1>
      <p className="lead">{survey.intro}</p>
      <p className="privacy">{PRIVACY_NOTE}</p>

      <section className="card first" aria-labelledby="choose-course">
        <h2 id="choose-course">Student and course</h2>
        {locked ? (
          <div className="question">
            <p className="question-label">Student ID</p>
            <p>{studentId}</p>
          </div>
        ) : (
          <QuestionField question={question('student_id')} answers={{ student_id: studentId }} error={studentIdError || undefined} onChange={setStudentId} />
        )}
        <QuestionField
          question={question('level_term')}
          answers={{ level_term: levelTerm }}
          onChange={(v) => update({ levelTerm: String(v ?? ''), active: '' })}
        />
        <QuestionField
          question={question('course')}
          answers={{ level_term: levelTerm, course: draft?.course }}
          onChange={(v) => openCourse(levelTerm, String(v))}
        />
      </section>

      {entries.length > 0 && rows.length > 0 && (
        <section className="card" aria-labelledby="your-courses">
          <h2 id="your-courses" ref={dashboard} tabIndex={-1}>{levelTerm ? `Your progress in level-term ${levelTerm}` : 'Your courses'}</h2>
          <div className="dashboard-help">
            <p role="status">
              {!draft ? (
                'Select a course you took, from the dropdown above or the table below.'
              ) : draft.status === 'submitted' ? (
                <><strong>{courseName(draft)}</strong> is submitted. Select another course you took to continue.</>
              ) : (
                <>You are now evaluating <strong>{courseName(draft)}</strong>, the highlighted row. Answer its questions below the table, then press “Submit {draft.course}”.</>
              )}
            </p>
            <p>
              The table lists {levelTerm ? 'every course in this level-term' : 'the courses you have started'} and shows which parts you have completed.
              To evaluate another course, select its name. Each course has its own answers and is saved only when you submit it.
            </p>
            <p>{counted.filter((d) => d.status === 'submitted').length} of {counted.length} courses submitted.</p>
          </div>
          <div className="table-scroll">
            <table className="dashboard">
              <thead>
                <tr>
                  <th scope="col">Course</th>
                  {PARTS.map((part) => <th key={part.title} scope="col">{part.title}</th>)}
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => {
                  const key = courseKey(d.levelTerm, d.course)
                  const started = isStarted(d)
                  const missing = validate(survey, fullAnswers(d, studentId)).errors
                  return (
                    <tr key={key} className={key === active ? 'current' : started ? undefined : 'untouched'}>
                      <th scope="row">
                        <button type="button" className="link" aria-current={key === active || undefined} onClick={() => openCourse(d.levelTerm, d.course)}>
                          {courseName(d)}
                        </button>
                        {d.levelTerm !== levelTerm && <span className="row-note">Level-term {d.levelTerm}</span>}
                        {key === active && <span className="row-tag">Selected course</span>}
                      </th>
                      {PARTS.map((part) => {
                        const pos = d.answers.achieved_pos
                        if (part.title === 'POs' && !(Array.isArray(pos) && pos.length > 0)) {
                          return <td key={part.title} data-label={part.title} className="none">None selected</td>
                        }
                        const complete = part.ids.every((id) => !missing[id])
                        return (
                          <td key={part.title} data-label={part.title} className={complete ? 'complete' : started ? 'incomplete' : 'none'}>
                            {complete ? '✓ Completed' : 'Not completed'}
                          </td>
                        )
                      })}
                      <td data-label="Status" className={d.status === 'submitted' ? 'complete' : started ? undefined : 'none'}>
                        {d.status === 'submitted' ? '✓ Submitted' : d.status === 'sending' ? 'Submitting…' : !started ? 'Not started' : (
                          <>
                            Not submitted
                            <button type="button" className="link remove" aria-label={`Clear answers for ${courseName(d)}`} onClick={() => confirmClear(key, d)}>Clear answers</button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {locked && <button type="button" className="link start-over" onClick={confirmStartOver}>Start over with another student ID</button>}
        </section>
      )}

      {draft?.status === 'submitted' && (
        <section className="card">
          <h2>{courseName(draft)}</h2>
          <p className="section-note">Your evaluation of this course is submitted. Select another course above to continue.</p>
        </section>
      )}

      {draft && draft.status !== 'submitted' && (
        <form key={active} onSubmit={submit} noValidate aria-label={courseName(draft)}>
          <p className="course-heading">{courseName(draft)}</p>
          {/* A disabled fieldset stops edits that would be lost while the answers are being sent. */}
          <fieldset className="plain" disabled={draft.status === 'sending'}>
            {courseSections.map((section) => (
              <SectionCard key={section.title} section={section} answers={fullAnswers(draft, studentId)} errors={draft.errors} onChange={setAnswer} />
            ))}
          </fieldset>
          <div className="submit-row">
            <div role="alert">
              {errorCount > 0 && (
                <p className="error">{errorCount === 1 ? '1 question needs' : `${errorCount} questions need`} an answer or a correction.</p>
              )}
              {draft.sendError && <p className="error">{draft.sendError}</p>}
            </div>
            <button className="button" type="submit" disabled={draft.status === 'sending'}>
              {draft.status === 'sending' ? 'Submitting…' : `Submit ${draft.course}`}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
