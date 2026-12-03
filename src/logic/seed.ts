// fake data
import type { Cleaner, Job, JobStatus, State } from './types'

const cleaners: Cleaner[] = [
  { id: 'c1', name: 'Työntekijä 1', homeArea: '00510', workStart: '08:00', workEnd: '16:00', doesWindows: true, petAllergy: false, sick: false },
  { id: 'c2', name: 'Työntekijä 2', homeArea: '00100', workStart: '08:00', workEnd: '16:00', doesWindows: true, petAllergy: true, sick: false },
  { id: 'c3', name: 'Työntekijä 3', homeArea: '00930', workStart: '08:00', workEnd: '16:00', doesWindows: false, petAllergy: false, sick: false },
  { id: 'c4', name: 'Työntekijä 4', homeArea: '02100', workStart: '08:00', workEnd: '16:00', doesWindows: true, petAllergy: false, sick: false },
  { id: 'c5', name: 'Työntekijä 5', homeArea: '00700', workStart: '08:00', workEnd: '16:00', doesWindows: false, petAllergy: false, sick: false },
  { id: 'c6', name: 'Työntekijä 6', homeArea: '01600', workStart: '08:00', workEnd: '16:00', doesWindows: true, petAllergy: true, sick: false },
]

const assigned: JobStatus = 'assigned'
const defaults = { hasPets: false, windows: false, keyPickup: false, notes: '', knownCleanerIds: [] as string[], status: assigned }

const jobs: Job[] = [
  // Työntekijä 1 gets sick in the demo. j1: nobody free, j2: one option, j3: two
  { ...defaults, id: 'j1', customerName: 'Asiakas Koivu', customerPhone: '040 000 0101', address: 'Katu 1', postalCode: '00510', start: '08:30', durationMin: 120, hasPets: true, notes: 'Kissa, ei saa päästää ulos', cleanerId: 'c1' },
  { ...defaults, id: 'j2', customerName: 'Asiakas Lehto', customerPhone: '040 000 0102', address: 'Katu 2', postalCode: '00100', start: '11:00', durationMin: 180, windows: true, knownCleanerIds: ['c2'], cleanerId: 'c1' },
  { ...defaults, id: 'j3', customerName: 'Asiakas Mänty', customerPhone: '040 000 0103', address: 'Katu 3', postalCode: '00380', start: '15:00', durationMin: 60, hasPets: true, keyPickup: true, notes: 'Koira kotona, avain toimistolta', knownCleanerIds: ['c4'], cleanerId: 'c1' },

  { ...defaults, id: 'j4', customerName: 'Asiakas Niemi', customerPhone: '040 000 0104', address: 'Katu 4', postalCode: '00200', start: '08:00', durationMin: 120, cleanerId: 'c2' },
  { ...defaults, id: 'j5', customerName: 'Asiakas Ojala', customerPhone: '040 000 0105', address: 'Katu 5', postalCode: '00100', start: '14:00', durationMin: 120, cleanerId: 'c2' },

  { ...defaults, id: 'j6', customerName: 'Asiakas Peltonen', customerPhone: '040 000 0106', address: 'Katu 6', postalCode: '00930', start: '08:00', durationMin: 180, hasPets: true, cleanerId: 'c3' },
  { ...defaults, id: 'j7', customerName: 'Asiakas Rinne', customerPhone: '040 000 0107', address: 'Katu 7', postalCode: '00930', start: '12:00', durationMin: 180, cleanerId: 'c3' },

  { ...defaults, id: 'j8', customerName: 'Asiakas Salo', customerPhone: '040 000 0108', address: 'Katu 8', postalCode: '02100', start: '08:00', durationMin: 150, windows: true, cleanerId: 'c4' },
  { ...defaults, id: 'j9', customerName: 'Asiakas Toivonen', customerPhone: '040 000 0109', address: 'Katu 9', postalCode: '02600', start: '11:00', durationMin: 120, cleanerId: 'c4' },

  { ...defaults, id: 'j10', customerName: 'Asiakas Uusitalo', customerPhone: '040 000 0110', address: 'Katu 10', postalCode: '00700', start: '09:00', durationMin: 180, hasPets: true, cleanerId: 'c5' },
  { ...defaults, id: 'j11', customerName: 'Asiakas Valli', customerPhone: '040 000 0111', address: 'Katu 11', postalCode: '01300', start: '13:15', durationMin: 165, cleanerId: 'c5' },

  { ...defaults, id: 'j12', customerName: 'Asiakas Wiik', customerPhone: '040 000 0112', address: 'Katu 12', postalCode: '01600', start: '08:00', durationMin: 240, windows: true, cleanerId: 'c6' },
  { ...defaults, id: 'j13', customerName: 'Asiakas Ylinen', customerPhone: '040 000 0113', address: 'Katu 13', postalCode: '01600', start: '13:00', durationMin: 90, cleanerId: 'c6' },

  // no cleaner yet
  { ...defaults, id: 'j14', customerName: 'Asiakas Aalto', customerPhone: '040 000 0114', address: 'Katu 14', postalCode: '00700', start: '12:00', durationMin: 60, notes: 'Uusi asiakas, ensimmäinen käynti', cleanerId: null, status: 'unassigned' },
  { ...defaults, id: 'j15', customerName: 'Asiakas Berg', customerPhone: '040 000 0115', address: 'Katu 15', postalCode: '00510', start: '15:00', durationMin: 60, windows: true, knownCleanerIds: ['c4'], cleanerId: null, status: 'unassigned' },
]

// copies so the original data doesn't change
export function seedState(): State {
  return {
    cleaners: cleaners.map((c) => ({ ...c })),
    jobs: jobs.map((j) => ({ ...j })),
    log: [],
  }
}
