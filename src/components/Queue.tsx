import { areaName } from '../logic/areas'
import { jobEnd, toMinutes, toTime } from '../logic/schedule'
import type { Job, State } from '../logic/types'
import { JobTags } from './JobTags'

type Props = {
  state: State
  onSelectJob: (id: string) => void
}

export function Queue({ state, onSelectJob }: Props) {
  const open = state.jobs.filter((j) => j.status === 'unassigned')
  open.sort((a, b) => toMinutes(a.start) - toMinutes(b.start))

  const fromSickness = open.filter((j) => j.sickCleanerId)
  const notAssigned = open.filter((j) => !j.sickCleanerId)

  function cleanerName(id: string | undefined): string {
    return state.cleaners.find((c) => c.id === id)?.name ?? ''
  }

  function renderJob(job: Job) {
    return (
      <li key={job.id}>
        <button className="queue-item" onClick={() => onSelectJob(job.id)}>
          <span className="queue-time">{job.start}–{toTime(jobEnd(job))}</span>
          <span className="queue-main">
            <strong>{job.customerName}</strong>
            <span className="muted">{areaName(job.postalCode)}</span>
            <JobTags job={job} />
          </span>
          {job.sickCleanerId && <span className="queue-note">Ennen: {cleanerName(job.sickCleanerId)}</span>}
        </button>
      </li>
    )
  }

  return (
    <section className="panel">
      <h2>Työt ilman siivoojaa</h2>

      {open.length === 0 && (
        <p className="empty">Kaikilla töillä on siivooja. Kokeile merkitä joku sairaaksi.</p>
      )}

      {fromSickness.length > 0 && (
        <>
          <h3 className="urgent">Sairaan siivoojan työt ({fromSickness.length})</h3>
          <ul className="queue">{fromSickness.map(renderJob)}</ul>
        </>
      )}

      {notAssigned.length > 0 && (
        <>
          <h3>Uudet työt ({notAssigned.length})</h3>
          <ul className="queue">{notAssigned.map(renderJob)}</ul>
        </>
      )}
    </section>
  )
}
