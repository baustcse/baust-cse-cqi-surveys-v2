import type { Answers, Survey } from '../shared/types.ts'
import { questionsOf } from '../shared/validate.ts'
import { deviceId } from './device.ts'

type Result = { ok: true } | { ok: false; errors?: Record<string, string>; message: string }

export async function sendResponse(survey: Survey, answers: Answers): Promise<Result> {
  const message = 'Your response was not saved because the server could not be reached. Your answers are still here, so please try again in a moment.'
  try {
    const response = await fetch(`/api/surveys/${survey.slug}/responses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device-Id': deviceId() },
      body: JSON.stringify(answers),
    })
    if (response.ok) return { ok: true }
    const body = await response.json().catch(() => null)
    return { ok: false, errors: response.status === 422 ? body?.errors : undefined, message }
  } catch {
    return { ok: false, message }
  }
}

export function focusFirstError(survey: Survey, errors: Record<string, string>) {
  const first = questionsOf(survey).find((q) => errors[q.id])
  if (!first) return
  requestAnimationFrame(() => {
    const block = document.getElementById(`q-${first.id}`)
    block?.scrollIntoView({ block: 'center' })
    block?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true })
  })
}
