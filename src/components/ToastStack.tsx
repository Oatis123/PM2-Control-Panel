import { memo } from 'react'
import { Icon } from './Icon'

export interface ToastItem {
  id: string
  message: string
  tone: 'ok' | 'danger' | 'warn' | 'info'
}

interface ToastStackProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

/** Transient floating .toast.glass notifications using oatis-base.css built-in dot & spring animation. */
export const ToastStack = memo(function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => {
        const toneClass = t.tone === 'info' ? '' : t.tone
        return (
          <div
            key={t.id}
            role="status"
            className={`toast glass ${toneClass}`}
          >
            <span className="min-w-0 flex-1 truncate">{t.message}</span>
            <button
              type="button"
              className="icon-btn shrink-0"
              style={{ minInlineSize: 26, minBlockSize: 26 }}
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
})
