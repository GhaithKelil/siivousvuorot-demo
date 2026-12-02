import { useEffect, useReducer, useState } from 'react'
import { Board } from './components/Board'
import { CallList } from './components/CallList'
import { ConfirmDialog } from './components/ConfirmDialog'
import { EventLog } from './components/EventLog'
import { JobPanel } from './components/JobPanel'
import { Queue } from './components/Queue'
import { Sidebar, type View } from './components/Sidebar'
import { reducer } from './logic/state'
import { loadState, saveState } from './storage'

const today = new Date().toLocaleDateString('fi-FI', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' })

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [view, setView] = useState<View>('board')
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [askReset, setAskReset] = useState(false)

  // save to localStorage
  useEffect(() => {
    saveState(state)
  }, [state])

  const selectedJob = state.jobs.find((j) => j.id === selectedJobId)

  return (
    <div className="shell">
      <Sidebar state={state} view={view} onChangeView={setView} />

      <div className="app">
        <header className="topbar">
          <div className="today">
            Tänään <span>{today}</span>
          </div>
          <button className="secondary" onClick={() => setAskReset(true)}>Aloita alusta</button>
        </header>

        {view === 'board' && (
          <>
            <details className="help" open>
              <summary>Näin kokeilet demoa</summary>
              <ol>
                <li>Valitse listasta "Työt ilman siivoojaa" työ Asiakas Aalto. Valitse siivooja ja paina Vahvista.</li>
                <li>Paina työtä. Merkitse se aloitetuksi ja sitten valmiiksi.</li>
                <li>Paina Työntekijä 1:n kohdalla Merkitse sairaaksi. Hänen työnsä tulevat listaan "Työt ilman siivoojaa".</li>
                <li>Anna työt muille siivoojille. Jos kukaan ei sovi, lisää työ soittolistalle. Soittolista ja muutokset löytyvät valikosta.</li>
              </ol>
              <p>Kaikki tiedot ovat keksittyjä. Muutokset tallentuvat vain tähän selaimeen.</p>
            </details>

            <main className="layout">
              <Board state={state} selectedJobId={selectedJobId} onSelectJob={setSelectedJobId} dispatch={dispatch} />
              <aside className="side">
                {selectedJob ? (
                  <JobPanel key={selectedJob.id} job={selectedJob} state={state} dispatch={dispatch} onClose={() => setSelectedJobId(null)} />
                ) : (
                  <Queue state={state} onSelectJob={setSelectedJobId} />
                )}
              </aside>
            </main>
          </>
        )}

        {view === 'calls' && <CallList jobs={state.jobs} dispatch={dispatch} />}
        {view === 'log' && <EventLog log={state.log} />}
      </div>

      {askReset && (
        <ConfirmDialog
          title="Aloitetaanko alusta?"
          confirmText="Aloita alusta"
          onCancel={() => setAskReset(false)}
          onConfirm={() => {
            dispatch({ type: 'reset' })
            setSelectedJobId(null)
            setAskReset(false)
          }}
        >
          <p>Kaikki muutokset poistuvat.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
