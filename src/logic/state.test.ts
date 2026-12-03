import { describe, expect, it } from 'vitest'
import { seedState } from './seed'
import { ACTOR, reducer } from './state'
import type { State } from './types'

function findJob(state: State, id: string) {
  const job = state.jobs.find((j) => j.id === id)
  if (!job) throw new Error('No job ' + id)
  return job
}

function lastLog(state: State): string {
  return state.log[state.log.length - 1].text
}

const noNotify = { notifyCleaner: false, notifyCustomer: false }
const MORNING = 7 * 60 // 07:00, before any job starts

describe('reducer', () => {
  it('marking a cleaner sick frees their open jobs and writes a log line', () => {
    const state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })

    expect(state.cleaners[0].sick).toBe(true)
    const freed = state.jobs.filter((j) => j.sickCleanerId === 'c1')
    expect(freed.map((j) => j.id)).toEqual(['j1', 'j2', 'j3'])
    for (const job of freed) {
      expect(job.cleanerId).toBe(null)
      expect(job.status).toBe('unassigned')
    }
    expect(state.log[0].actor).toBe(ACTOR)
    expect(lastLog(state)).toBe('Työntekijä 1 on sairas. 3 työtä tarvitsee uuden siivoojan.')
  })

  it('does not move a job that is already done', () => {
    let state = seedState()
    state = reducer(state, { type: 'start', jobId: 'j1' })
    state = reducer(state, { type: 'done', jobId: 'j1' })
    state = reducer(state, { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })
    expect(findJob(state, 'j1').status).toBe('done')
  })

  it('logs whose job a replacement took and who was notified', () => {
    let state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })
    state = reducer(state, { type: 'assign', jobId: 'j2', cleanerId: 'c2', notifyCleaner: true, notifyCustomer: false })
    expect(findJob(state, 'j2').cleanerId).toBe('c2')
    expect(lastLog(state)).toContain('Ennen Työntekijä 1 (sairas)')
    expect(lastLog(state)).toContain('Viesti siivoojalle')
  })

  it('refuses an assignment that breaks the rules', () => {
    // Työntekijä 3 is busy 12-15
    const before = seedState()
    const after = reducer(before, { type: 'assign', jobId: 'j14', cleanerId: 'c3', ...noNotify })
    expect(after).toBe(before)
  })

  it('moves a job through the call list', () => {
    let state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })
    state = reducer(state, { type: 'callCustomer', jobId: 'j1' })
    expect(findJob(state, 'j1').status).toBe('call_customer')
    state = reducer(state, { type: 'rescheduled', jobId: 'j1' })
    expect(findJob(state, 'j1').status).toBe('rescheduled')
  })

  it('only allows start after assign, and done after start', () => {
    let state = seedState()
    expect(reducer(state, { type: 'done', jobId: 'j4' })).toBe(state)
    state = reducer(state, { type: 'start', jobId: 'j4' })
    state = reducer(state, { type: 'done', jobId: 'j4' })
    expect(findJob(state, 'j4').status).toBe('done')
    expect(state.log).toHaveLength(2)
  })

  it('reset brings back the original data', () => {
    const state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })
    expect(reducer(state, { type: 'reset' })).toEqual(seedState())
  })
})

describe('sick in the middle of the day', () => {
  it('does not move a job that has already started', () => {
    // at 11:00 the 08:30 job has already started, 11:00 and 15:00 have not
    const state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: 11 * 60 })
    expect(findJob(state, 'j1').cleanerId).toBe('c1')
    expect(findJob(state, 'j1').status).toBe('assigned')
    expect(findJob(state, 'j2').status).toBe('unassigned')
    expect(findJob(state, 'j3').status).toBe('unassigned')
    expect(lastLog(state)).toBe('Työntekijä 1 on sairas. 2 työtä tarvitsee uuden siivoojan. 1 työ on jo alkanut, ne jäävät ennalleen.')
  })

  it('moves nothing if every job has already started', () => {
    const state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: 17 * 60 })
    expect(state.jobs.filter((j) => j.sickCleanerId === 'c1')).toHaveLength(0)
    expect(state.cleaners[0].sick).toBe(true)
  })
})

describe('undo sick', () => {
  it('gives all waiting jobs back to the cleaner', () => {
    let state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })
    state = reducer(state, { type: 'undoSick', cleanerId: 'c1' })

    expect(state.cleaners[0].sick).toBe(false)
    for (const id of ['j1', 'j2', 'j3']) {
      expect(findJob(state, id).cleanerId).toBe('c1')
      expect(findJob(state, id).status).toBe('assigned')
      expect(findJob(state, id).sickCleanerId).toBe(undefined)
    }
    expect(lastLog(state)).toBe('Työntekijä 1 ei ole enää sairas. 3 työtä palasi hänelle.')
  })

  it('returns a job from the call list too', () => {
    let state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })
    state = reducer(state, { type: 'callCustomer', jobId: 'j1' })
    state = reducer(state, { type: 'undoSick', cleanerId: 'c1' })
    expect(findJob(state, 'j1').cleanerId).toBe('c1')
    expect(findJob(state, 'j1').status).toBe('assigned')
  })

  it('keeps jobs that are already with a new cleaner or moved to another day', () => {
    let state = reducer(seedState(), { type: 'markSick', cleanerId: 'c1', nowMinutes: MORNING })
    state = reducer(state, { type: 'assign', jobId: 'j2', cleanerId: 'c2', ...noNotify })
    state = reducer(state, { type: 'callCustomer', jobId: 'j1' })
    state = reducer(state, { type: 'rescheduled', jobId: 'j1' })
    state = reducer(state, { type: 'undoSick', cleanerId: 'c1' })

    expect(findJob(state, 'j2').cleanerId).toBe('c2')
    expect(findJob(state, 'j1').status).toBe('rescheduled')
    expect(findJob(state, 'j3').cleanerId).toBe('c1')
    expect(lastLog(state)).toBe('Työntekijä 1 ei ole enää sairas. 1 työ palasi hänelle. 2 työtä jäi ennalleen.')
  })

  it('does nothing if the cleaner is not sick', () => {
    const before = seedState()
    expect(reducer(before, { type: 'undoSick', cleanerId: 'c1' })).toBe(before)
  })
})
