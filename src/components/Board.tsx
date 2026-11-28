import { useState } from 'react'
import { areaName } from '../logic/areas'
import { cleanerJobs, formatDuration, jobEnd, specialNeeds, toMinutes, toTime } from '../logic/schedule'
import type { Action } from '../logic/state'
import type { Cleaner, State } from '../logic/types'
import { ConfirmDialog } from './ConfirmDialog'

// timeline 8-16
const DAY_START = 8 * 60
const DAY_END = 16 * 60
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16]

function percent(minutes: number): number {
  return ((minutes - DAY_START) / (DAY_END - DAY_START)) * 100
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
}

type Props = {
  state: State
  selectedJobId: string | null
  onSelectJob: (id: string) => void
  dispatch: (action: Action) => void
}

export function Board({ state, selectedJobId, onSelectJob, dispatch }: Props) {
  const [sickCandidate, setSickCandidate] = useState<Cleaner | null>(null)

  return (
    <section className="panel board-panel">
      <div className="panel-title">
        <h1>Päivän vuorot</h1>
        <div className="legend">
          <span className="legend-item assigned">Jaettu</span>
          <span className="legend-item started">Aloitettu</span>
          <span className="legend-item done">Valmis</span>
        </div>
      </div>

      <div className="board-scroll">
        <div className="board">
          <div className="board-row board-head">
            <div className="cleaner-cell">Siivooja</div>
            <div className="track">
              {HOURS.map((h) => (
                <span key={h} className="hour-label" style={{ left: percent(h * 60) + '%' }}>
                  {h}:00
                </span>
              ))}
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
                  {cleaner.sick ? (
                    <div>
                      <span className="sick-chip">Sairas tänään</span>
                      <div>
                        <button
                          className="link-button"
                          onClick={() => dispatch({ type: 'undoSick', cleanerId: cleaner.id })}
                        >
                          Peru sairaus
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button className="link-button" onClick={() => setSickCandidate(cleaner)}>
                      Merkitse sairaaksi
                    </button>
                  )}
                </div>
              </div>

              <div className="track">
                {HOURS.map((h) => (
                  <span key={h} className="hour-line" style={{ left: percent(h * 60) + '%' }} />
                ))}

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
                        {job.status === 'started' && <span className="job-state">käynnissä</span>}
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

      {sickCandidate && (
        <SickDialog
          cleaner={sickCandidate}
          state={state}
          onCancel={() => setSickCandidate(null)}
          onConfirm={() => {
            dispatch({ type: 'markSick', cleanerId: sickCandidate.id })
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
  onConfirm: () => void
  onCancel: () => void
}

// confirm before marking sick
function SickDialog({ cleaner, state, onConfirm, onCancel }: SickDialogProps) {
  const affected = cleanerJobs(cleaner.id, state.jobs).filter((j) => j.status !== 'done')

  return (
    <ConfirmDialog
      title={'Onko ' + cleaner.name + ' sairas tänään?'}
      confirmText="Merkitse sairaaksi"
      danger
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {affected.length === 0 ? (
        <p>Hänellä ei ole tänään avoimia töitä.</p>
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
    </ConfirmDialog>
  )
}
