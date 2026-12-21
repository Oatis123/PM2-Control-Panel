import type { EnvState } from '../../../shared/types'

interface EnvBannerProps {
  env: EnvState
  progress: string | null
  onInstall: () => void
  onRetry?: () => void
}

export function EnvBanner({ env, progress, onInstall, onRetry }: EnvBannerProps) {
  if (env.status === 'ready' || env.status === 'checking') {
    return null
  }

  const installing = env.status === 'installing'
  const isError = env.status === 'error'
  const missingList = env.missing?.length ? env.missing.join(', ') : null

  return (
    <div className="app-strip enter" role="status" aria-live="polite">
      <div className="flex min-w-0 items-center gap-3">
        {installing ? (
          <span className="spinner shrink-0" aria-hidden="true" />
        ) : (
          <span
            className={`status-dot shrink-0 ${isError ? 'dot-danger' : 'dot-ochre'}`}
            aria-hidden="true"
          />
        )}
        <div className="min-w-0">
          <p className={`text-[14px] font-medium leading-snug ${isError ? 'text-danger' : 'text-text'}`}>
            {installing
              ? 'Installing missing components'
              : isError
                ? 'Environment setup failed'
                : 'Node.js, npm or PM2 is not fully available'}
          </p>
          <p className="caption mt-0.5 truncate text-muted">
            {progress ??
              env.message ??
              (missingList ? `Missing: ${missingList}` : 'Some features may be unavailable')}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onRetry && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onRetry}
            disabled={installing}
          >
            Recheck
          </button>
        )}
        {!installing && (env.status === 'missing' || env.status === 'error') && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onInstall}>
            {isError ? 'Retry install' : 'Check and install'}
          </button>
        )}
      </div>
    </div>
  )
}
