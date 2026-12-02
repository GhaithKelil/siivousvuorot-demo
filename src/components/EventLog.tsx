import type { LogEntry } from '../logic/types'

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function EventLog({ log }: { log: LogEntry[] }) {
  // newest first
  const entries = [...log].reverse()

  return (
    <section className="panel page-panel">
      <h2>Muutokset</h2>
      {entries.length === 0 && <p className="empty">Muutokset näkyvät tässä.</p>}
      <ul className="log">
        {entries.map((entry, index) => (
          <li key={log.length - index}>
            <span className="log-time">{formatTime(entry.at)}</span>
            <div>
              <div>{entry.text}</div>
              <div className="muted small">{entry.actor}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
