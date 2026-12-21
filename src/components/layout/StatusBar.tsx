import { memo, useEffect, useRef } from 'react'
import type { EnvState } from '../../../shared/types'
import { SystemMonitors } from './SystemMonitors'

const THEMES = ['auto', 'carbon', 'field'] as const
export type Theme = (typeof THEMES)[number]

interface StatusBarProps {
  env: EnvState
  progress: string | null
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

function versionLabel(value: string | null, prefix: string): string {
  return `${prefix} ${value ?? '—'}`
}

function EnvStatus({ status }: { status: EnvState['status'] }) {
  switch (status) {
    case 'ready':
      return (
        <span className="inline-flex items-center gap-2 text-text">
          <span className="status-dot dot-ok is-pulse" aria-hidden="true" />
          PM2 active
        </span>
      )
    case 'installing':
      return (
        <span className="inline-flex items-center gap-2 text-muted">
          <span className="spinner" aria-hidden="true" />
          Installing
        </span>
      )
    case 'checking':
      return (
        <span className="inline-flex items-center gap-2 text-muted">
          <span className="spinner" aria-hidden="true" />
          Checking
        </span>
      )
    case 'missing':
      return (
        <span className="inline-flex items-center gap-2 text-ochre">
          <span className="status-dot dot-ochre" aria-hidden="true" />
          Missing dependencies
        </span>
      )
    default:
      return (
        <span className="inline-flex items-center gap-2 text-danger">
          <span className="status-dot dot-danger" aria-hidden="true" />
          Setup error
        </span>
      )
  }
}

function StatusBarImpl({ env, progress, theme, onThemeChange }: StatusBarProps) {
  const toggleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (toggleRef.current) {
      window.OatisMotion?.segmented(toggleRef.current)
    }
  }, [])

  return (
    <header className="app-topbar">
      <div className="flex min-w-0 items-center gap-4 lg:gap-5">
        <span className="flex shrink-0 items-baseline gap-2">
          <span className="px text-[18px] tracking-tight text-text">pm2</span>
          <span className="hidden text-[12px] font-medium text-muted xl:inline">Control Panel</span>
        </span>
        <SystemMonitors />
        {progress && (
          <span className="hidden truncate text-[12px] text-muted 2xl:inline">{progress}</span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span className="tnum hidden text-[12px] text-muted 2xl:inline">
          {versionLabel(env.versions.pm2, 'pm2')}
        </span>
        <span className="tnum hidden text-[12px] text-muted 2xl:inline">
          {versionLabel(env.versions.node, 'node')}
        </span>
        <span className="whitespace-nowrap text-[13px] font-medium">
          <EnvStatus status={env.status} />
        </span>
        <div ref={toggleRef} role="group" aria-label="Color theme" className="toggle">
          {THEMES.map((option) => (
            <button
              key={option}
              type="button"
              className="capitalize"
              aria-pressed={theme === option}
              onClick={() => onThemeChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

export const StatusBar = memo(StatusBarImpl)
