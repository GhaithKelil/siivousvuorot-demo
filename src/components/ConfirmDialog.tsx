import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  title: string
  confirmText: string
  danger?: boolean
  children: ReactNode
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ title, confirmText, danger, children, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog ref={ref} className="dialog" onCancel={onCancel}>
      <h2>{title}</h2>
      {children}
      <div className="dialog-buttons">
        <button className="secondary" onClick={onCancel}>Peruuta</button>
        <button className={danger ? 'danger' : ''} onClick={onConfirm}>{confirmText}</button>
      </div>
    </dialog>
  )
}
