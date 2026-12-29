import { useSyncExternalStore } from 'react'
import type { Answers } from '../shared/types.ts'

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

// CSE 4000 is offered in two level-terms, so the code alone is not unique.
export const courseKey = (levelTerm: string, course: string) => `${levelTerm}|${course}`

export const blankDraft = (levelTerm: string, course: string): Draft =>
  ({ levelTerm, course, answers: {}, errors: {}, status: 'editing', sendError: '' })

/** Whether the student has answered anything for this course. */
export const isStarted = (draft: Draft) =>
  Object.values(draft.answers).some((v) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0))

/** Shows a course. A course opened for the first time starts blank. */
export function openCourse(levelTerm: string, course: string) {
  const key = courseKey(levelTerm, course)
  update((s) => ({
    levelTerm,
    active: key,
    drafts: s.drafts[key] ? s.drafts : { ...s.drafts, [key]: blankDraft(levelTerm, course) },
  }))
}

export function clearCourse(key: string) {
  update((s) => (s.drafts[key]
    ? { drafts: { ...s.drafts, [key]: blankDraft(s.drafts[key].levelTerm, s.drafts[key].course) } }
    : {}))
}

export const startOver = () => update(EMPTY)

export const useCourseDrafts = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => state)
