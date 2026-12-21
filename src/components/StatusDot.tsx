import type { ProcessStatus } from '../../shared/types'

interface StatusDotProps {
  status: ProcessStatus
  className?: string
}

/** Semantic 7px indicator dot per oatis-style v4.0 (zero static vertical stripes). */
export function StatusDot({ status, className = '' }: StatusDotProps) {
  let colorClass = 'dot-dim'
  if (status === 'online') colorClass = 'dot-ok is-pulse'
  else if (status === 'errored') colorClass = 'dot-danger'
  else if (status === 'launching' || status === 'stopping') colorClass = 'dot-ochre is-pulse'

  return (
    <span
      className={`status-dot ${colorClass} ${className}`}
      title={status}
      aria-hidden="true"
    />
  )
}
