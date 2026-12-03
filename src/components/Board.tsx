import { useEffect, useRef, useState } from 'react'
import { areaName } from '../logic/areas'
import { cleanerJobs, formatDuration, jobEnd, jobsToMove, specialNeeds, toMinutes, toTime } from '../logic/schedule'
import type { Action } from '../logic/state'
import type { Cleaner, State } from '../logic/types'
import { ConfirmDialog } from './ConfirmDialog'

// whole day view scrolls sideways, 70 px per hour
const HOUR_WIDTH = 70
const FULL_DAY_WIDTH = 185 + 24 * HOUR_WIDTH + 24 // name column + hours + padding

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
}

type Props = {
  state: State
  nowMinutes: number // demo clock
  selectedJobId: string | null
  onSelectJob: (id: string) => void
  dispatch: (action: Action) => void
}

export function Board({ state, nowMinutes, selectedJobId, onSelectJob, dispatch }: Props) {
  const [sickCandidate, setSickCandidate] = useState<Cleaner | null>(null)
  const [fullDay, setFullDay] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // working day 06-18 or the whole day 00-24
  const dayStart = fullDay ? 0 : 6 * 60
  const dayEnd = fullDay ? 24 * 60 : 18 * 60
  const hours: number[] = []
  for (let h = dayStart / 60; h <= dayEnd / 60; h++) hours.push(h)

  function percent(minutes: number): number {
    return ((minutes - dayStart) / (dayEnd - dayStart)) * 100
  }

  // whole day starts scrolled to 07:00
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = fullDay ? 7 * HOUR_WIDTH : 0
  }, [fullDay])

  function sickButtons(cleaner: Cleaner) {
    if (cleaner.sick) {
      return (
        <div>
          <span className="sick-chip">Sairas tänään</span>
          <div>
            <button className="link-button" onClick={() => dispatch({ type: 'undoSick', cleanerId: cleaner.id })}>
              Peru sairaus
            </button>
          </div>
        </div>
      )
    }
    return (
      <button className="link-button" onClick={() => setSickCandidate(cleaner)}>
        Merkitse sairaaksi
      </button>
    )
  }

  // red line for the demo clock
  const showNow = nowMinutes > dayStart && nowMinutes < dayEnd

  return (
    <section className="panel board-panel">
      <div className="panel-title">
        <h1>Päivän vuorot</h1>
        <div className="legend">
          <span className="legend-item assigned">Jaettu</span>
          <span className="legend-item started">Aloitettu</span>
          <span className="legend-item done">Valmis</span>
        </div>
        <div className="range-switch">
          <button className={fullDay ? '' : 'active'} onClick={() => setFullDay(false)}>Työpäivä</button>
          <button className={fullDay ? 'active' : ''} onClick={() => setFullDay(true)}>Koko vuorokausi</button>
        </div>
      </div>

      <div className="board-scroll" ref={scrollRef}>
        <div className="board" style={fullDay ? { width: FULL_DAY_WIDTH } : undefined}>
          <div className="board-row board-head">
            <div className="cleaner-cell">Siivooja</div>
            <div className="track">
              {hours.map((h) => (
                <span key={h} className="hour-label" style={{ left: percent(h * 60) + '%' }}>
                  {String(h % 24).padStart(2, '0')}:00
                </span>
              ))}
              {showNow && (
                <span className="now-label" style={{ left: percent(nowMinutes) + '%' }}>
                  Nyt
                </span>
              )}
            </div>
          </div>

          {state.cleaners.map((cleaner, index) => (
            <div key={cleaner.id} className={cleaner.sick ? 'board-row sick' : 'board-row'} data-color={index}>
              <div className="cleaner-cell">
                <span className="avatar">{initials(cleaner.name)}</span>
                <div className="cleaner-info">
                  <div className="cleaner-name">{cleaner.name}</div>
                  <div className="cleaner-meta">
                    {areaName(cleaner.homeArea)}
                    {cleaner.doesWindows && ' · ikkunat'}
                    {cleaner.petAllergy && <span className="allergy"> · allergia</span>}
                  </div>
                  {sickButtons(cleaner)}
                </div>
              </div>

              <div className="track">
                {hours.map((h) => (
                  <span key={h} className="hour-line" style={{ left: percent(h * 60) + '%' }} />
                ))}
                {showNow && <span className="now-line" style={{ left: percent(nowMinutes) + '%' }} />}

                {cleanerJobs(cleaner.id, state.jobs).map((job) => {
                  const left = percent(toMinutes(job.start))
                  const width = percent(jobEnd(job)) - left
                  let className = 'job-block ' + job.status
                  if (job.id === selectedJobId) className += ' selected'

                  return (
                    <button
                      key={job.id}
                      className={className}
                      style={{ left: left + '%', width: width + '%' }}
                      onClick={() => onSelectJob(job.id)}
                      title={job.customerName + ', ' + job.start + '–' + toTime(jobEnd(job))}
                    >
                      <span className="job-time">
                        <span className="job-start">{job.start}</span> {formatDuration(job.durationMin)}
                        {job.status === 'started' && <span className="job-state">aloitettu</span>}
                        {job.status === 'done' && <span className="job-state">valmis</span>}
                      </span>
                      <span className="job-customer">{job.customerName}</span>
                      <span className="job-area">
                        {areaName(job.postalCode)}
                        {specialNeeds(job).length > 0 && ' · ' + specialNeeds(job).join(', ').toLowerCase()}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* phones: a simple list instead of the timeline */}
      <div className="agenda">
        {state.cleaners.map((cleaner, index) => {
          const jobs = cleanerJobs(cleaner.id, state.jobs)
          return (
            <div key={cleaner.id} className={cleaner.sick ? 'agenda-cleaner sick' : 'agenda-cleaner'} data-color={index}>
              <div className="agenda-head">
                <span className="avatar">{initials(cleaner.name)}</span>
                <div className="cleaner-info">
                  <div className="cleaner-name">{cleaner.name}</div>
                  <div className="cleaner-meta">
                    {areaName(cleaner.homeArea)}
                    {cleaner.doesWindows && ' · ikkunat'}
                    {cleaner.petAllergy && <span className="allergy"> · allergia</span>}
                  </div>
                </div>
                {sickButtons(cleaner)}
              </div>

              {jobs.length === 0 && <p className="empty">Ei töitä tänään.</p>}
              <ul className="agenda-jobs">
                {jobs.map((job) => {
                  let className = 'agenda-job ' + job.status
                  if (job.id === selectedJobId) className += ' selected'
                  return (
                    <li key={job.id}>
                      <button className={className} onClick={() => onSelectJob(job.id)}>
                        <span className="job-start">{job.start}–{toTime(jobEnd(job))}</span>
                        <strong>
                          {job.customerName}
                          {job.status === 'started' && ' · aloitettu'}
                          {job.status === 'done' && ' · valmis'}
                        </strong>
                        <span className="job-area">
                          {areaName(job.postalCode)}
                          {specialNeeds(job).length > 0 && ' · ' + specialNeeds(job).join(', ').toLowerCase()}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>

      {sickCandidate && (
        <SickDialog
          cleaner={sickCandidate}
          state={state}
          nowMinutes={nowMinutes}
          onCancel={() => setSickCandidate(null)}
          onConfirm={() => {
            dispatch({ type: 'markSick', cleanerId: sickCandidate.id, nowMinutes })
            setSickCandidate(null)
          }}
        />
      )}
    </section>
  )
}

type SickDialogProps = {
  cleaner: Cleaner
  state: State
  nowMinutes: number
  onConfirm: () => void
  onCancel: () => void
}

// confirm before marking sick
function SickDialog({ cleaner, state, nowMinutes, onConfirm, onCancel }: SickDialogProps) {
  const affected = jobsToMove(cleaner.id, state.jobs, nowMinutes)
  const notDone = cleanerJobs(cleaner.id, state.jobs).filter((j) => j.status !== 'done')
  const started = notDone.filter((j) => !affected.includes(j))

  return (
    <ConfirmDialog
      title={'Onko ' + cleaner.name + ' sairas tänään?'}
      confirmText="Merkitse sairaaksi"
      danger
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {affected.length === 0 ? (
        <p>Hänellä ei ole enää tänään alkamattomia töitä.</p>
      ) : (
        <>
          <p>Nämä työt tarvitsevat uuden siivoojan:</p>
          <ul className="affected-list">
            {affected.map((job) => (
              <li key={job.id}>
                <strong>{job.start}–{toTime(jobEnd(job))}</strong> {job.customerName}, {areaName(job.postalCode)}
              </li>
            ))}
          </ul>
        </>
      )}
      {started.length > 0 && (
        <p className="muted small">Jo alkaneet työt jäävät ennalleen: {started.map((j) => j.customerName).join(', ')}</p>
      )}
    </ConfirmDialog>
  )
}
