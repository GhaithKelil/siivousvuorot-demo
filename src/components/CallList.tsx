import { useState } from 'react'
import { customerMessage } from '../logic/schedule'
import type { Action } from '../logic/state'
import type { Job } from '../logic/types'

type Props = {
  jobs: Job[]
  dispatch: (action: Action) => void
}

export function CallList({ jobs, dispatch }: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const toCall = jobs.filter((j) => j.status === 'call_customer')
  const handled = jobs.filter((j) => j.status === 'rescheduled')

  async function copyMessage(job: Job) {
    try {
      await navigator.clipboard.writeText(customerMessage(job))
      setCopiedId(job.id)
    } catch {
      // clipboard can fail, just ignore
      setCopiedId(null)
    }
  }

  return (
    <section className="panel page-panel">
      <h2>Soittolista</h2>

      {toCall.length === 0 && (
        <p className="empty">Ei soitettavia. Työ tulee tänne, jos kukaan ei voi ottaa sitä.</p>
      )}

      {toCall.map((job) => (
        <div key={job.id} className="call">
          <div className="call-head">
            <div>
              <strong>{job.customerName}</strong>, klo {job.start}
              <div className="muted small">Puh. {job.customerPhone} (keksitty)</div>
            </div>
            <button onClick={() => dispatch({ type: 'rescheduled', jobId: job.id })}>Soitettu</button>
          </div>
          <p className="message">{customerMessage(job)}</p>
          <button className="link-button" onClick={() => copyMessage(job)}>
            {copiedId === job.id ? 'Kopioitu' : 'Kopioi viesti'}
          </button>
        </div>
      ))}

      {handled.length > 0 && (
        <p className="muted small">Hoidettu: {handled.map((j) => j.customerName).join(', ')}</p>
      )}
    </section>
  )
}
