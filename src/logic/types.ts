// times are "HH:MM"

export type Cleaner = {
  id: string
  name: string
  homeArea: string // postal code
  workStart: string
  workEnd: string
  doesWindows: boolean
  petAllergy: boolean
  sick: boolean
}

export type JobStatus =
  | 'unassigned'
  | 'assigned'
  | 'started'
  | 'done'
  | 'call_customer' // nobody free, call the customer
  | 'rescheduled' // moved to another day

export type Job = {
  id: string
  customerName: string
  customerPhone: string
  address: string
  postalCode: string
  start: string
  durationMin: number
  hasPets: boolean
  windows: boolean
  keyPickup: boolean
  notes: string
  knownCleanerIds: string[] // cleaners who have cleaned this home before
  cleanerId: string | null
  status: JobStatus
  // set if the cleaner got sick
  sickCleanerId?: string
}

export type LogEntry = {
  at: string
  actor: string
  text: string
}

export type State = {
  cleaners: Cleaner[]
  jobs: Job[]
  log: LogEntry[]
}
