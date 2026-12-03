import { areaName, distanceKm, travelMinutes } from './areas'
import type { Cleaner, Job } from './types'

export const LONG_JUMP_KM = 10

export function toMinutes(time: string): number {
  const parts = time.split(':')
  return Number(parts[0]) * 60 + Number(parts[1])
}

export function toTime(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0')
}

// 345 -> "5 h 45 min"
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return m + ' min'
  if (m === 0) return h + ' h'
  return h + ' h ' + m + ' min'
}

// 10.05 -> "10,1 km"
export function formatKm(km: number): string {
  return km.toFixed(1).replace('.', ',') + ' km'
}

export function specialNeeds(job: Job): string[] {
  const needs: string[] = []
  if (job.hasPets) needs.push('Lemmikki')
  if (job.windows) needs.push('Ikkunat')
  if (job.keyPickup) needs.push('Avain')
  return needs
}

export function jobEnd(job: Job): number {
  return toMinutes(job.start) + job.durationMin
}

// ending 10:00 and starting 10:00 is ok
export function overlaps(a: Job, b: Job): boolean {
  return toMinutes(a.start) < jobEnd(b) && toMinutes(b.start) < jobEnd(a)
}

export function cleanerJobs(cleanerId: string, jobs: Job[]): Job[] {
  const result = jobs.filter(
    (j) =>
      j.cleanerId === cleanerId &&
      (j.status === 'assigned' || j.status === 'started' || j.status === 'done'),
  )
  result.sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
  return result
}

export type CheckResult = {
  ok: boolean
  errors: string[] // can't assign
  warnings: string[] // can assign, but show warning
  tooLittleTime: boolean
  prevJob: Job | null
  nextJob: Job | null
}

export function checkAssignment(job: Job, cleaner: Cleaner, jobs: Job[]): CheckResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (cleaner.sick) {
    errors.push('On sairas')
  }
  if (job.hasPets && cleaner.petAllergy) {
    errors.push('Allerginen lemmikeille')
  }
  if (job.windows && !cleaner.doesWindows) {
    errors.push('Ei pese ikkunoita')
  }

  const start = toMinutes(job.start)
  const end = jobEnd(job)
  if (start < toMinutes(cleaner.workStart) || end > toMinutes(cleaner.workEnd)) {
    errors.push('Työaika on vain ' + cleaner.workStart + '–' + cleaner.workEnd)
  }

  let prevJob: Job | null = null
  let nextJob: Job | null = null

  for (const other of cleanerJobs(cleaner.id, jobs)) {
    if (other.id === job.id) continue

    if (overlaps(job, other)) {
      errors.push('Toinen työ samaan aikaan (' + other.start + '–' + toTime(jobEnd(other)) + ')')
    } else if (jobEnd(other) <= start) {
      prevJob = other // sorted, so last one is closest
    } else if (nextJob === null) {
      nextJob = other
    }
  }

  let tooLittleTime = false
  if (prevJob) {
    const gap = start - jobEnd(prevJob)
    if (addTravelWarnings(warnings, prevJob.postalCode, job.postalCode, gap)) tooLittleTime = true
  }
  if (nextJob) {
    const gap = toMinutes(nextJob.start) - end
    if (addTravelWarnings(warnings, job.postalCode, nextJob.postalCode, gap)) tooLittleTime = true
  }

  return { ok: errors.length === 0, errors, warnings, tooLittleTime, prevJob, nextJob }
}

// returns true if there's not enough time to travel
function addTravelWarnings(warnings: string[], from: string, to: string, gapMin: number): boolean {
  const km = distanceKm(from, to)
  const needed = travelMinutes(km)
  const route = areaName(from) + ' → ' + areaName(to)

  // round first so 10,0 km doesn't warn
  const roundedKm = Math.round(km * 10) / 10
  if (roundedKm > LONG_JUMP_KM) {
    warnings.push('Pitkä matka: ' + formatKm(km) + ' (' + route + ')')
  }
  if (gapMin < needed) {
    warnings.push('Liian vähän aikaa matkaan: ' + gapMin + ' min, tarvitaan noin ' + needed + ' min (' + route + ')')
    return true
  }
  return false
}

export type Suggestion = {
  cleaner: Cleaner
  distanceKm: number // to closest own job, or home
  bookedMin: number
  freeFrom: string
  freeTo: string
  warnings: string[]
  tooLittleTime: boolean
  knowsCustomer: boolean // has cleaned this home before
}

export type Rejected = {
  cleaner: Cleaner
  reasons: string[]
}

// sort: has time first, then knows the customer, then distance, then less work
export function rankReplacements(job: Job, cleaners: Cleaner[], jobs: Job[]) {
  const suggestions: Suggestion[] = []
  const rejected: Rejected[] = []

  for (const cleaner of cleaners) {
    // skip current and sick cleaners
    if (cleaner.id === job.cleanerId || cleaner.sick) continue

    const check = checkAssignment(job, cleaner, jobs)
    if (!check.ok) {
      rejected.push({ cleaner, reasons: check.errors })
      continue
    }

    let km = distanceKm(cleaner.homeArea, job.postalCode)
    if (check.prevJob || check.nextJob) {
      km = Infinity
      if (check.prevJob) km = Math.min(km, distanceKm(check.prevJob.postalCode, job.postalCode))
      if (check.nextJob) km = Math.min(km, distanceKm(check.nextJob.postalCode, job.postalCode))
    }

    let booked = 0
    for (const j of cleanerJobs(cleaner.id, jobs)) {
      booked += j.durationMin
    }

    suggestions.push({
      cleaner,
      distanceKm: km,
      bookedMin: booked,
      freeFrom: check.prevJob ? toTime(jobEnd(check.prevJob)) : cleaner.workStart,
      freeTo: check.nextJob ? check.nextJob.start : cleaner.workEnd,
      warnings: check.warnings,
      tooLittleTime: check.tooLittleTime,
      knowsCustomer: job.knownCleanerIds.includes(cleaner.id),
    })
  }

  suggestions.sort((a, b) => {
    if (a.tooLittleTime !== b.tooLittleTime) return a.tooLittleTime ? 1 : -1
    if (a.knowsCustomer !== b.knowsCustomer) return a.knowsCustomer ? -1 : 1
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm
    return a.bookedMin - b.bookedMin
  })

  return { suggestions, rejected }
}

// when a cleaner gets sick, only jobs that have not started yet need a new cleaner
export function jobsToMove(cleanerId: string, jobs: Job[], nowMinutes: number): Job[] {
  return cleanerJobs(cleanerId, jobs).filter(
    (j) => j.status === 'assigned' && toMinutes(j.start) >= nowMinutes,
  )
}

// only mention sickness if the cleaner was sick
export function customerMessage(job: Job): string {
  let reason = 'Meillä ei ole vapaata siivoojaa klo ' + job.start + '. '
  if (job.sickCleanerId) {
    reason = 'Siivoojanne on sairas tänään, emmekä löydä toista siivoojaa klo ' + job.start + '. '
  }
  return 'Hei! ' + reason + 'Voimmeko siirtää siivouksen toiseen päivään? Pahoittelemme.'
}
