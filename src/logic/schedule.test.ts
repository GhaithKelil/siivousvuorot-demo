import { describe, expect, it } from 'vitest'
import { distanceKm } from './areas'
import { checkAssignment, customerMessage, formatDuration, formatKm, jobsToMove, overlaps, rankReplacements, toMinutes, toTime } from './schedule'
import { seedState } from './seed'
import type { Job } from './types'

// helper for test jobs
function makeJob(changes: Partial<Job>): Job {
  const job: Job = {
    id: 'x',
    customerName: 'Testi',
    customerPhone: '040 000 0000',
    address: 'Katu 1',
    postalCode: '00100',
    start: '10:00',
    durationMin: 60,
    hasPets: false,
    windows: false,
    keyPickup: false,
    notes: '',
    knownCleanerIds: [],
    cleanerId: null,
    status: 'unassigned',
  }
  return { ...job, ...changes }
}

function findJob(jobs: Job[], id: string): Job {
  const job = jobs.find((j) => j.id === id)
  if (!job) throw new Error('No job ' + id)
  return job
}

describe('time helpers', () => {
  it('converts HH:MM to minutes', () => {
    expect(toMinutes('08:30')).toBe(510)
  })

  it('converts minutes back to HH:MM with a leading zero', () => {
    expect(toTime(570)).toBe('09:30')
    expect(toTime(810)).toBe('13:30')
  })

  it('formats durations in Finnish style', () => {
    expect(formatDuration(345)).toBe('5 h 45 min')
    expect(formatDuration(120)).toBe('2 h')
    expect(formatDuration(45)).toBe('45 min')
  })

  it('does not count touching jobs as overlapping', () => {
    expect(overlaps(makeJob({ start: '10:00' }), makeJob({ start: '11:00' }))).toBe(false)
    expect(overlaps(makeJob({ start: '10:00' }), makeJob({ start: '10:59' }))).toBe(true)
  })

  it('shows distance with one decimal', () => {
    expect(formatKm(10.05)).toBe('10,1 km')
    expect(formatKm(5)).toBe('5,0 km')
  })

  it('gives Infinity for an unknown postal code', () => {
    expect(distanceKm('00100', '99999')).toBe(Infinity)
  })
})

describe('checkAssignment', () => {
  const { cleaners, jobs } = seedState()
  const worker2 = cleaners[1]
  const worker3 = cleaners[2]
  const worker4 = cleaners[3]

  it('blocks a job that overlaps an existing one', () => {
    const result = checkAssignment(makeJob({ start: '09:00' }), worker2, jobs)
    expect(result.ok).toBe(false)
    expect(result.errors[0]).toContain('Toinen työ samaan aikaan')
  })

  it('blocks a home with pets for a cleaner with a pet allergy', () => {
    const result = checkAssignment(makeJob({ start: '11:00', hasPets: true }), worker2, jobs)
    expect(result.errors).toContain('Allerginen lemmikeille')
  })

  it('blocks window cleaning for a cleaner who does not do windows', () => {
    const result = checkAssignment(makeJob({ start: '11:00', windows: true }), worker3, jobs)
    expect(result.errors).toContain('Ei pese ikkunoita')
  })

  it('blocks a job outside working hours', () => {
    expect(checkAssignment(makeJob({ start: '15:30' }), worker2, []).ok).toBe(false)
  })

  it('blocks a sick cleaner', () => {
    expect(checkAssignment(makeJob({}), { ...worker2, sick: true }, []).ok).toBe(false)
  })

  it('allows a free slot but warns about a long drive', () => {
    // Työntekijä 4 is in Leppävaara till 13:00, Vallila ~12 km
    const result = checkAssignment(findJob(jobs, 'j15'), worker4, jobs)
    expect(result.ok).toBe(true)
    expect(result.warnings[0]).toContain('Pitkä matka')
  })

  it('does not compare a job with itself', () => {
    expect(checkAssignment(findJob(jobs, 'j4'), worker2, jobs).ok).toBe(true)
  })
})

describe('rankReplacements in the normal workflow', () => {
  it('puts the cleaner already working in the same area first', () => {
    const { cleaners, jobs } = seedState()
    const result = rankReplacements(findJob(jobs, 'j14'), cleaners, jobs)
    expect(result.suggestions[0].cleaner.name).toBe('Työntekijä 5')
    expect(result.suggestions[0].warnings).toEqual([])
  })

  it('puts a cleaner who has no time to travel after one who does', () => {
    // Työntekijä 6 is closer but has 0 min to travel (needs ~25)
    const { cleaners, jobs } = seedState()
    const result = rankReplacements(findJob(jobs, 'j14'), cleaners, jobs)
    const names = result.suggestions.map((s) => s.cleaner.name)
    expect(names).toEqual(['Työntekijä 5', 'Työntekijä 2', 'Työntekijä 6'])
    expect(result.suggestions[1].tooLittleTime).toBe(false)
    expect(result.suggestions[2].tooLittleTime).toBe(true)
  })

  it('uses less work today as the tie-breaker', () => {
    const { cleaners } = seedState()
    const a = { ...cleaners[3], id: 'a', homeArea: '00100' }
    const b = { ...cleaners[3], id: 'b', homeArea: '00100' }
    const busyJob = makeJob({ id: 'busy', start: '08:00', cleanerId: 'b', status: 'assigned' })
    const result = rankReplacements(makeJob({ start: '12:00' }), [b, a], [busyJob])
    expect(result.suggestions.map((s) => s.cleaner.id)).toEqual(['a', 'b'])
  })
})

describe('rankReplacements when Työntekijä 1 is sick', () => {
  const { cleaners, jobs } = seedState()
  const others = cleaners.slice(1) // without Työntekijä 1

  it('finds nobody for the 8:30 home with a cat', () => {
    const result = rankReplacements(findJob(jobs, 'j1'), others, jobs)
    expect(result.suggestions).toHaveLength(0)
    expect(result.rejected).toHaveLength(5)
  })

  it('suggests only Työntekijä 2 for the window job in Kamppi', () => {
    const result = rankReplacements(findJob(jobs, 'j2'), others, jobs)
    expect(result.suggestions.map((s) => s.cleaner.name)).toEqual(['Työntekijä 2'])
    expect(result.suggestions[0].freeFrom).toBe('10:00')
    expect(result.suggestions[0].freeTo).toBe('14:00')
  })

  it('ranks the closest cleaner first and leaves out the allergic one', () => {
    const result = rankReplacements(findJob(jobs, 'j3'), others, jobs)
    expect(result.suggestions.map((s) => s.cleaner.name)).toEqual(['Työntekijä 4', 'Työntekijä 3'])
    const worker6 = result.rejected.find((r) => r.cleaner.id === 'c6')
    expect(worker6?.reasons).toContain('Allerginen lemmikeille')
  })

  it('leaves sick cleaners out of both lists', () => {
    const withSick = cleaners.map((c) => (c.id === 'c1' ? { ...c, sick: true } : c))
    const freedJob = { ...findJob(jobs, 'j1'), cleanerId: null }
    const result = rankReplacements(freedJob, withSick, jobs)
    const all = [...result.suggestions, ...result.rejected]
    expect(all.some((x) => x.cleaner.id === 'c1')).toBe(false)
  })
})

describe('own cleaner first', () => {
  it('puts a cleaner who knows the customer first, even if another is closer', () => {
    // Työntekijä 6 is closer to Asiakas Berg, but Työntekijä 4 has cleaned there before
    const { cleaners, jobs } = seedState()
    const result = rankReplacements(findJob(jobs, 'j15'), cleaners, jobs)
    const names = result.suggestions.map((s) => s.cleaner.name)
    expect(names).toEqual(['Työntekijä 4', 'Työntekijä 6'])
    expect(result.suggestions[0].knowsCustomer).toBe(true)
    expect(result.suggestions[1].knowsCustomer).toBe(false)
  })

  it('still puts a cleaner with no time to travel last, even if they know the customer', () => {
    const { cleaners } = seedState()
    const a = { ...cleaners[3], id: 'a', homeArea: '00100' }
    const b = { ...cleaners[3], id: 'b', homeArea: '00100' }
    // b knows the customer, but has a job far away ending right before
    const bFar = makeJob({ id: 'far', start: '11:00', postalCode: '01300', cleanerId: 'b', status: 'assigned' })
    const job = makeJob({ start: '12:00', knownCleanerIds: ['b'] })
    const result = rankReplacements(job, [a, b], [bFar])
    expect(result.suggestions.map((s) => s.cleaner.id)).toEqual(['a', 'b'])
  })
})

describe('jobsToMove', () => {
  it('only returns jobs that have not started yet', () => {
    const { jobs } = seedState()
    expect(jobsToMove('c1', jobs, 7 * 60).map((j) => j.id)).toEqual(['j1', 'j2', 'j3'])
    expect(jobsToMove('c1', jobs, 11 * 60).map((j) => j.id)).toEqual(['j2', 'j3'])
    expect(jobsToMove('c1', jobs, 16 * 60)).toEqual([])
  })
})

describe('customerMessage', () => {
  it('mentions the start time of the visit', () => {
    expect(customerMessage(makeJob({ start: '08:30' }))).toContain('klo 08:30')
  })

  it('says the cleaner is sick only when the job lost its cleaner to sickness', () => {
    const fromSickCleaner = makeJob({ sickCleanerId: 'c1' })
    const newJob = makeJob({})
    expect(customerMessage(fromSickCleaner)).toContain('sairas')
    expect(customerMessage(newJob)).not.toContain('sairas')
    expect(customerMessage(newJob)).toContain('Meillä ei ole vapaata siivoojaa')
  })
})
