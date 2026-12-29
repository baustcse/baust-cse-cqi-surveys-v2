import { useSyncExternalStore } from 'react'
import { courseEvaluation } from '../shared/surveys.ts'
import type { Answers } from '../shared/types.ts'
import { initialAnswers } from '../shared/validate.ts'

export type Draft = {
  levelTerm: string
  course: string
  answers: Answers
  errors: Record<string, string>
  status: 'editing' | 'sending' | 'submitted'
  sendError: string
}

type State = {
  studentId: string
  studentIdError: string
  levelTerm: string
  /** Key of the course on screen. */
  active: string
  drafts: Record<string, Draft>
}

const EMPTY: State = { studentId: '', studentIdError: '', levelTerm: '', active: '', drafts: {} }

// Kept outside the page so that visiting another survey and coming back loses nothing.
// It is never written to the browser's storage, because lab computers are shared.
let state = EMPTY
const listeners = new Set<() => void>()

export function update(change: Partial<State> | ((state: State) => Partial<State>)) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) }
  for (const listener of listeners) listener()
}

export function updateDraft(key: string, change: Partial<Draft>) {
  update((s) => (s.drafts[key] ? { drafts: { ...s.drafts, [key]: { ...s.drafts[key], ...change } } } : {}))
}

/** Shows a course. A course opened for the first time starts with a fresh set of answers. */
export function openCourse(levelTerm: string, course: string) {
  // CSE 4000 is offered in two level-terms, so the code alone is not unique.
  const key = `${levelTerm}|${course}`
  update((s) => ({
    levelTerm,
    active: key,
    drafts: s.drafts[key]
      ? s.drafts
      : { ...s.drafts, [key]: { levelTerm, course, answers: initialAnswers(courseEvaluation), errors: {}, status: 'editing', sendError: '' } },
  }))
}

export function removeCourse(key: string) {
  update((s) => {
    const { [key]: _removed, ...drafts } = s.drafts
    return { drafts, active: s.active === key ? '' : s.active }
  })
}

export const startOver = () => update(EMPTY)

export const useCourseDrafts = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => state)
