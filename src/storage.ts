// save to localStorage so a reload keeps the changes
import { seedState } from './logic/seed'
import type { State } from './logic/types'

const KEY = 'siivousvuorot-demo-v2'

export function loadState(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as State
      if (Array.isArray(parsed.cleaners) && Array.isArray(parsed.jobs) && Array.isArray(parsed.log)) {
        return parsed
      }
    }
  } catch {
    // ignore
  }
  return seedState()
}

export function saveState(state: State): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
}
