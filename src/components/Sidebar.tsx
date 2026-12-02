import { CalendarDays, History, Phone } from 'lucide-react'
import type { State } from '../logic/types'

export type View = 'board' | 'calls' | 'log'

type Props = {
  state: State
  view: View
  onChangeView: (view: View) => void
}

export function Sidebar({ state, view, onChangeView }: Props) {
  const openJobs = state.jobs.filter((j) => j.status === 'unassigned').length
  const calls = state.jobs.filter((j) => j.status === 'call_customer').length

  const items = [
    { id: 'board' as View, label: 'Vuorot', icon: <CalendarDays size={18} />, count: openJobs },
    { id: 'calls' as View, label: 'Soittolista', icon: <Phone size={18} />, count: calls },
    { id: 'log' as View, label: 'Muutokset', icon: <History size={18} />, count: state.log.length },
  ]

  return (
    <nav className="sidebar">
      <div className="logo">
        <span className="logo-mark">S</span>
        <span>Siivousvuorot</span>
      </div>

      <ul className="nav">
        {items.map((item) => (
          <li key={item.id}>
            <button
              className={view === item.id ? 'nav-item active' : 'nav-item'}
              onClick={() => onChangeView(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.count > 0 && <span className="nav-count">{item.count}</span>}
            </button>
          </li>
        ))}
      </ul>

      <p className="sidebar-note">Demo · kaikki tiedot ovat keksittyjä</p>
    </nav>
  )
}
