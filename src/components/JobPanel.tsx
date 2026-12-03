import { useEffect, useRef, useState } from 'react'
import { areaName } from '../logic/areas'
import { formatDuration, formatKm, jobEnd, rankReplacements, specialNeeds, toTime } from '../logic/schedule'
import type { Action } from '../logic/state'
import type { Job, JobStatus, State } from '../logic/types'

function statusText(status: JobStatus): string {
  if (status === 'unassigned') return 'Ei siivoojaa'
  if (status === 'assigned') return 'Jaettu'
  if (status === 'started') return 'Aloitettu'
  if (status === 'done') return 'Valmis'
  if (status === 'call_customer') return 'Soitettava'
  return 'Siirretty'
}

type Props = {
  job: Job
  state: State
  dispatch: (action: Action) => void
  onClose: () => void
}

export function JobPanel({ job, state, dispatch, onClose }: Props) {
  const cleaner = state.cleaners.find((c) => c.id === job.cleanerId)
  const sickCleaner = state.cleaners.find((c) => c.id === job.sickCleanerId)
  const needsCleaner = job.status === 'unassigned' || job.status === 'call_customer'

  const extraInfo = specialNeeds(job)
  if (job.notes) extraInfo.push(job.notes)

  // on a phone, scroll to the details when a job is opened
  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (window.innerWidth <= 760) panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <section className="panel" ref={panelRef}>
      <button className="link-button back" onClick={onClose}>← Takaisin listaan</button>

      <div className="job-head">
        <h2>{job.customerName}</h2>
        <span className={'status ' + job.status}>{statusText(job.status)}</span>
      </div>

      <dl className="facts">
        <dt>Aika</dt>
        <dd>{job.start}–{toTime(jobEnd(job))} ({formatDuration(job.durationMin)})</dd>
        <dt>Osoite</dt>
        <dd>{job.address}, {job.postalCode} {areaName(job.postalCode)}</dd>
        <dt>Lisätiedot</dt>
        <dd>{extraInfo.length > 0 ? extraInfo.join(' · ') : 'Ei lisätietoja'}</dd>
        {cleaner && (
          <>
            <dt>Siivooja</dt>
            <dd>{cleaner.name}</dd>
          </>
        )}
        {sickCleaner && (
          <>
            <dt>Ennen</dt>
            <dd>{sickCleaner.name} (sairas)</dd>
          </>
        )}
      </dl>

      {job.status === 'assigned' && (
        <div className="actions">
          <button onClick={() => dispatch({ type: 'start', jobId: job.id })}>Aloita siivous</button>
          <button className="secondary" onClick={() => dispatch({ type: 'unassign', jobId: job.id })}>
            Poista siivooja
          </button>
        </div>
      )}
      {job.status === 'started' && (
        <div className="actions">
          <button onClick={() => dispatch({ type: 'done', jobId: job.id })}>Merkitse valmiiksi</button>
        </div>
      )}
      {job.status === 'call_customer' && (
        <p className="notice">Työ on soittolistalla. Voit silti vielä valita siivoojan.</p>
      )}

      {needsCleaner && <Suggestions job={job} state={state} dispatch={dispatch} />}

      {job.status === 'unassigned' && (
        <div className="actions">
          <button className="secondary" onClick={() => dispatch({ type: 'callCustomer', jobId: job.id })}>
            Lisää soittolistalle
          </button>
        </div>
      )}
    </section>
  )
}

type SuggestionsProps = {
  job: Job
  state: State
  dispatch: (action: Action) => void
}

function Suggestions({ job, state, dispatch }: SuggestionsProps) {
  const result = rankReplacements(job, state.cleaners, state.jobs)

  // picked but not confirmed yet
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [messageCleaner, setMessageCleaner] = useState(true)
  const [messageCustomer, setMessageCustomer] = useState(job.sickCleanerId !== undefined)

  function confirmChoice(cleanerId: string) {
    dispatch({
      type: 'assign',
      jobId: job.id,
      cleanerId: cleanerId,
      notifyCleaner: messageCleaner,
      notifyCustomer: messageCustomer,
    })
    setChosenId(null)
  }

  return (
    <div className="suggestions">
      <h3>Vapaat siivoojat</h3>

      {result.suggestions.length === 0 && (
        <p className="notice danger-notice">Kukaan ei ole vapaa tähän aikaan.</p>
      )}

      <ol className="suggestion-list">
        {result.suggestions.map((s, index) => (
          <li key={s.cleaner.id} className={index === 0 && !s.tooLittleTime ? 'suggestion best' : 'suggestion'}>
            <div className="suggestion-row">
              <div>
                <strong>{s.cleaner.name}</strong>
                {(index === 0 && !s.tooLittleTime) || s.knowsCustomer ? (
                  <div className="labels">
                    {index === 0 && !s.tooLittleTime && <span className="best-label">Paras</span>}
                    {s.knowsCustomer && <span className="known-label">Tuntee asiakkaan</span>}
                  </div>
                ) : null}
                <div className="muted small">
                  Vapaa {s.freeFrom}–{s.freeTo} · {formatKm(s.distanceKm)} · töitä {formatDuration(s.bookedMin)}
                </div>
              </div>
              {chosenId !== s.cleaner.id && (
                <button className="secondary" onClick={() => setChosenId(s.cleaner.id)}>Valitse</button>
              )}
            </div>

            {s.warnings.map((warning) => (
              <p key={warning} className="warning">{warning}</p>
            ))}

            {chosenId === s.cleaner.id && (
              <div className="confirm-box">
                <p className="change">Uusi siivooja: <strong>{s.cleaner.name}</strong></p>
                <label>
                  <input type="checkbox" checked={messageCleaner} onChange={(e) => setMessageCleaner(e.target.checked)} />
                  Lähetä viesti siivoojalle
                </label>
                <label>
                  <input type="checkbox" checked={messageCustomer} onChange={(e) => setMessageCustomer(e.target.checked)} />
                  Lähetä viesti asiakkaalle
                </label>
                <p className="muted small">Demossa viestejä ei oikeasti lähetetä.</p>
                <div className="actions">
                  <button onClick={() => confirmChoice(s.cleaner.id)}>Vahvista</button>
                  <button className="secondary" onClick={() => setChosenId(null)}>Peruuta</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>

      {result.rejected.length > 0 && (
        <details className="rejected">
          <summary>Miksi muut eivät sovi ({result.rejected.length})</summary>
          <ul>
            {result.rejected.map((r) => (
              <li key={r.cleaner.id}>
                <strong>{r.cleaner.name}:</strong>
                <span className="muted"> {r.reasons.join(', ')}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="muted small">Ensin ne, jotka ehtivät ajoissa. Sitten ne, jotka tuntevat asiakkaan. Sitten lähin siivooja. Jos matka on sama, ensin se, jolla on vähemmän töitä.</p>
    </div>
  )
}
