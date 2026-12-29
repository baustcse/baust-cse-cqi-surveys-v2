import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SURVEYS } from './surveys.ts'
import type { Answers, Survey } from './types.ts'
import { initialAnswers, optionsFor, questionsOf, validate } from './validate.ts'

const survey = (slug: string) => SURVEYS.find((s) => s.slug === slug)!

/** Fills every required question, answering in order so dependent options resolve. */
export function fill(s: Survey): Answers {
  const a: Answers = {}
  for (const q of questionsOf(s)) {
    if (!q.required) continue
    if (q.type === 'rating') a[q.id] = 3
    else if (q.type === 'yesno') a[q.id] = true
    else if (q.type === 'multi') a[q.id] = [optionsFor(q, a)[0].value]
    else if (q.type === 'single' || q.type === 'dropdown') a[q.id] = optionsFor(q, a)[0].value
    else a[q.id] = { student_id: '220201013', email: 'test@example.com', tel: '01700000000', year: '2024' }[q.type as string] ?? 'Test'
  }
  return a
}

for (const s of SURVEYS) {
  test(`${s.slug}: complete answers pass, empty answers fail on every required question`, () => {
    assert.deepEqual(validate(s, fill(s)).errors, {})
    const required = questionsOf(s).filter((q) => q.required && !q.showIf).map((q) => q.id)
    assert.deepEqual(Object.keys(validate(s, {}).errors), required)
  })
  test(`${s.slug}: question ids are unique`, () => {
    const ids = questionsOf(s).map((q) => q.id)
    assert.equal(new Set(ids).size, ids.length)
  })
}

test('only Course Evaluation and PO Attainment start on Strongly agree', () => {
  for (const s of SURVEYS) {
    const ratingIds = questionsOf(s).filter((q) => q.type === 'rating').map((q) => q.id)
    const expected = ['course-evaluation', 'po-attainment'].includes(s.slug) ? Object.fromEntries(ratingIds.map((id) => [id, 4])) : {}
    assert.deepEqual(initialAnswers(s), expected)
  }
})

test('an unselected rating is reported as missing', () => {
  const s = survey('po-attainment')
  assert.deepEqual(Object.keys(validate(s, { ...fill(s), po3: undefined }).errors), ['po3'])
})

test('the improvement question names the course', () => {
  const q = questionsOf(survey('course-evaluation')).find((x) => x.id === 'improvement')!
  assert.equal(q.labelFor!({ level_term: '2 - I', course: 'CSE 2101' }), 'How can CSE 2101: Digital Logic Design be improved?')
})

test('no achieved PO is valid and saved as an empty list', () => {
  const s = survey('course-evaluation')
  const { values, errors } = validate(s, fill(s))
  assert.deepEqual(errors, {})
  assert.deepEqual(values.achieved_pos, [])
})

test('a PO that is not mapped to the course is rejected', () => {
  const s = survey('course-evaluation')
  assert.ok(validate(s, { ...fill(s), achieved_pos: ['PO12'] }).errors.achieved_pos)
})

test('Not applicable is saved as null, but only where it is offered', () => {
  const s = survey('po-attainment')
  const { values, errors } = validate(s, { ...fill(s), advisor_guidance: null, po1: null })
  assert.equal(values.advisor_guidance, null)
  assert.deepEqual(Object.keys(errors), ['po1'])
})

test('hidden follow-ups are not required and their stale answers are dropped', () => {
  const s = survey('alumni-survey')
  const { values, errors } = validate(s, { ...fill(s), supervisor_consent: false, supervisor_email: 'old@example.com', peo4_sdg_contribution: 1 })
  assert.deepEqual(errors, {})
  assert.equal(values.supervisor_email, null)
  assert.equal(values.peo4_sdgs, null)
})

test('student ID accepts the two known formats only', () => {
  const s = survey('course-evaluation')
  const ok = (id: string) => !validate(s, { ...fill(s), student_id: id }).errors.student_id
  assert.ok(ok('0802510102161003') && ok('220201013'))
  assert.ok(!ok('1802510102161003') && !ok('12345') && !ok('22020101a'))
})
