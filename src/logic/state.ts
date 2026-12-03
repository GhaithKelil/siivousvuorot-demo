// all changes go through here and get logged
import { checkAssignment, cleanerJobs, jobsToMove } from './schedule'
import { seedState } from './seed'
import type { Job, State } from './types'

// no login, so always the same user
export const ACTOR = 'Työnjohtaja (demo)'

export type Action =
  | { type: 'assign'; jobId: string; cleanerId: string; notifyCleaner: boolean; notifyCustomer: boolean }
  | { type: 'unassign'; jobId: string }
  | { type: 'start'; jobId: string }
  | { type: 'done'; jobId: string }
  | { type: 'markSick'; cleanerId: string; nowMinutes: number }
  | { type: 'undoSick'; cleanerId: string }
  | { type: 'callCustomer'; jobId: string }
  | { type: 'rescheduled'; jobId: string }
  | { type: 'reset' }

function addLog(state: State, text: string): State {
  const entry = { at: new Date().toISOString(), actor: ACTOR, text }
  return { ...state, log: [...state.log, entry] }
}

function updateJob(state: State, jobId: string, changes: Partial<Job>): State {
  const jobs = state.jobs.map((j) => (j.id === jobId ? { ...j, ...changes } : j))
  return { ...state, jobs }
}

// 1 työ / 2 työtä
function jobCount(n: number): string {
  return n === 1 ? '1 työ' : n + ' työtä'
}

function cleanerName(state: State, cleanerId: string | null | undefined): string {
  const cleaner = state.cleaners.find((c) => c.id === cleanerId)
  return cleaner ? cleaner.name : '?'
}

export function reducer(state: State, action: Action): State {
  if (action.type === 'reset') {
    return seedState()
  }

  if (action.type === 'markSick') {
    const cleaner = state.cleaners.find((c) => c.id === action.cleanerId)
    if (!cleaner || cleaner.sick) return state

    // jobs that have not started yet go back to the list, earlier jobs stay
    const toMove = jobsToMove(cleaner.id, state.jobs, action.nowMinutes)
    const ids = toMove.map((j) => j.id)
    const notDone = cleanerJobs(cleaner.id, state.jobs).filter((j) => j.status !== 'done')
    const alreadyStarted = notDone.length - toMove.length

    const jobs = state.jobs.map((j) => {
      if (ids.includes(j.id)) {
        const freedJob: Job = { ...j, cleanerId: null, status: 'unassigned', sickCleanerId: cleaner.id }
        return freedJob
      }
      return j
    })
    const cleaners = state.cleaners.map((c) => (c.id === cleaner.id ? { ...c, sick: true } : c))

    let text = cleaner.name + ' on sairas. ' + jobCount(toMove.length) + ' tarvitsee uuden siivoojan.'
    if (alreadyStarted > 0) {
      text += ' ' + jobCount(alreadyStarted) + ' on jo alkanut, ne jäävät ennalleen.'
    }
    return addLog({ ...state, cleaners, jobs }, text)
  }

  if (action.type === 'undoSick') {
    const cleaner = state.cleaners.find((c) => c.id === action.cleanerId)
    if (!cleaner || !cleaner.sick) return state

    const healthyCleaner = { ...cleaner, sick: false }
    const cleaners = state.cleaners.map((c) => (c.id === cleaner.id ? healthyCleaner : c))

    // give back the jobs nobody took yet
    let returned = 0
    let kept = 0
    let jobs = state.jobs
    for (const j of state.jobs) {
      if (j.sickCleanerId !== cleaner.id) continue

      const waiting = j.status === 'unassigned' || j.status === 'call_customer'
      if (waiting && checkAssignment(j, healthyCleaner, jobs).ok) {
        const returnedJob: Job = { ...j, cleanerId: cleaner.id, status: 'assigned', sickCleanerId: undefined }
        jobs = jobs.map((x) => (x.id === j.id ? returnedJob : x))
        returned++
      } else {
        kept++
      }
    }

    let text = cleaner.name + ' ei ole enää sairas. ' + jobCount(returned) + ' palasi hänelle.'
    if (kept > 0) {
      text += ' ' + jobCount(kept) + ' jäi ennalleen.'
    }
    return addLog({ ...state, cleaners, jobs }, text)
  }

  const job = state.jobs.find((j) => j.id === action.jobId)
  if (!job) return state

  switch (action.type) {
    case 'assign': {
      const cleaner = state.cleaners.find((c) => c.id === action.cleanerId)
      if (!cleaner) return state
      if (job.status !== 'unassigned' && job.status !== 'call_customer') return state
      // check the rules here too
      if (!checkAssignment(job, cleaner, state.jobs).ok) return state

      let text = job.customerName + ' ' + job.start + ': uusi siivooja ' + cleaner.name + '.'
      if (job.sickCleanerId) {
        text += ' Ennen ' + cleanerName(state, job.sickCleanerId) + ' (sairas).'
      }
      const notify = []
      if (action.notifyCleaner) notify.push('siivoojalle')
      if (action.notifyCustomer) notify.push('asiakkaalle')
      if (notify.length > 0) {
        text += ' Viesti ' + notify.join(' ja ') + '.'
      }
      return addLog(updateJob(state, job.id, { cleanerId: cleaner.id, status: 'assigned' }), text)
    }

    case 'unassign':
      if (job.status !== 'assigned') return state
      return addLog(
        updateJob(state, job.id, { cleanerId: null, status: 'unassigned' }),
        job.customerName + ' ' + job.start + ': siivooja ' + cleanerName(state, job.cleanerId) + ' poistettu.',
      )

    case 'start':
      if (job.status !== 'assigned') return state
      return addLog(updateJob(state, job.id, { status: 'started' }), job.customerName + ': aloitettu.')

    case 'done':
      if (job.status !== 'started') return state
      return addLog(updateJob(state, job.id, { status: 'done' }), job.customerName + ': valmis.')

    case 'callCustomer':
      if (job.status !== 'unassigned') return state
      return addLog(updateJob(state, job.id, { status: 'call_customer' }), job.customerName + ': lisätty soittolistalle.')

    case 'rescheduled':
      if (job.status !== 'call_customer') return state
      return addLog(
        updateJob(state, job.id, { status: 'rescheduled' }),
        job.customerName + ': soitettu, siivous siirretty toiseen päivään.',
      )
  }
}
