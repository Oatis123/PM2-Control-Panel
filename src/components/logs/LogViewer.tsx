import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { LogLine, LogStreamType } from '../../../shared/types'
import { Icon, PixelIcon } from '../Icon'

/** Lines kept in memory (search runs over all of them) */
const MAX_LINES = 3000
/** Lines actually rendered — keeps the DOM small while logs stream */
const RENDER_CAP = 1000

const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' })

export type LogPanelTab = 'config' | 'process'

interface LogViewerProps {
  /** Ecosystem file name for labels */
  configName: string | null
  /** Process names from the active config */
  appNames: string[]
  /** Currently selected process (for process tab) */
  selectedApp: string | null
  /** Controlled tab — parent can switch when user picks a process */
  activeTab: LogPanelTab
  onTabChange: (tab: LogPanelTab) => void
  onNotify?: (message: string, tone: 'ok' | 'danger' | 'warn' | 'info') => void
}

function LogViewerImpl({
  configName,
  appNames,
  selectedApp,
  activeTab,
  onTabChange,
  onNotify
}: LogViewerProps) {
  const [lines, setLines] = useState<LogLine[]>([])
  const [filter, setFilter] = useState<LogStreamType>('all')
  const [query, setQuery] = useState('')
  const [autoScroll, setAutoScroll] = useState(true)
  const [streamError, setStreamError] = useState<string | null>(null)
  const [connected, setConnected] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const sourceToggleRef = useRef<HTMLDivElement>(null)
  const streamToggleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (sourceToggleRef.current) window.OatisMotion?.segmented(sourceToggleRef.current)
    if (streamToggleRef.current) window.OatisMotion?.segmented(streamToggleRef.current)
  }, [])

  const hasConfig = Boolean(configName && appNames.length > 0)
  const streamKey =
    activeTab === 'config'
      ? `config:${configName ?? ''}:${appNames.join(',')}`
      : `app:${selectedApp ?? ''}`

  // Live stream subscription
  useEffect(() => {
    let cancelled = false
    setLines([])
    setStreamError(null)
    setConnected(false)

    const canStream = activeTab === 'config' ? hasConfig : Boolean(selectedApp)

    if (!canStream) {
      void window.api.pm2.unsubscribeLogs()
      return
    }

    // Main process sends batches (~60 ms) — one state update per batch
    const unsubLine = window.api.pm2.onLogLines((batch) => {
      if (cancelled || batch.length === 0) return
      setLines((prev) => {
        const next = prev.concat(batch)
        return next.length > MAX_LINES ? next.slice(next.length - MAX_LINES) : next
      })
    })

    void (async () => {
      const result =
        activeTab === 'config'
          ? await window.api.pm2.subscribeLogs({
              mode: 'config',
              appNames,
              type: 'all'
            })
          : await window.api.pm2.subscribeLogs({
              mode: 'app',
              appName: selectedApp!,
              type: 'all'
            })

      if (cancelled) return
      if (!result.ok) {
        setStreamError(result.error ?? 'Failed to subscribe to logs')
        setConnected(false)
        setLines([
          {
            id: `err-${Date.now()}`,
            appName: activeTab === 'config' ? 'config' : selectedApp ?? 'app',
            type: 'system',
            text: result.error ?? 'Failed to subscribe to logs',
            timestamp: Date.now()
          }
        ])
      } else {
        setConnected(true)
      }
    })()

    return () => {
      cancelled = true
      unsubLine()
      void window.api.pm2.unsubscribeLogs()
    }
    // streamKey captures relevant deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamKey])

  const visible = useMemo(() => {
    return lines.filter((line) => {
      if (filter === 'out' && line.type !== 'out' && line.type !== 'system') return false
      if (filter === 'err' && line.type !== 'err' && line.type !== 'system') return false
      if (query) {
        const q = query.toLowerCase()
        const hay = `${line.appName} ${line.text}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [lines, filter, query])

  const rendered = useMemo(
    () => (visible.length > RENDER_CAP ? visible.slice(visible.length - RENDER_CAP) : visible),
    [visible]
  )

  useLayoutEffect(() => {
    if (!autoScroll || !containerRef.current) return
    containerRef.current.scrollTop = containerRef.current.scrollHeight
  }, [rendered, autoScroll])

  const handleScroll = (): void => {
    const el = containerRef.current
    if (!el) return
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40
    setAutoScroll(atBottom)
  }

  const clearView = (): void => setLines([])

  const flush = async (): Promise<void> => {
    if (activeTab === 'process' && selectedApp) {
      const result = await window.api.pm2.flush(selectedApp)
      const msg = result.ok
        ? `Flushed logs for ${selectedApp}`
        : `Flush failed: ${result.error ?? 'unknown error'}`
      setLines((prev) => [
        ...prev,
        {
          id: `flush-${Date.now()}`,
          appName: selectedApp,
          type: 'system',
          text: msg,
          timestamp: Date.now()
        }
      ])
      onNotify?.(msg, result.ok ? 'ok' : 'danger')
      return
    }

    if (appNames.length === 0) return
    let okCount = 0
    for (const name of appNames) {
      const result = await window.api.pm2.flush(name)
      if (result.ok) okCount += 1
    }
    const msg = `Flushed logs for ${okCount}/${appNames.length} processes`
    setLines((prev) => [
      ...prev,
      {
        id: `flush-${Date.now()}`,
        appName: 'config',
        type: 'system',
        text: msg,
        timestamp: Date.now()
      }
    ])
    onNotify?.(msg, okCount === appNames.length ? 'ok' : 'warn')
  }

  const emptyHint = !hasConfig
    ? 'Open a config to stream logs'
    : activeTab === 'process' && !selectedApp
      ? 'Select a process to stream its logs'
      : streamError ?? 'Waiting for log output'

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      {/* Unified hairline log toolbar with real oatis-style .toggle clip-path glide */}
      <div className="pane-toolbar">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div ref={sourceToggleRef} role="group" aria-label="Log source" className="toggle shrink-0">
            <button
              type="button"
              className="gap-1.5"
              aria-pressed={activeTab === 'config'}
              onClick={() => onTabChange('config')}
              title={configName ? `Merged logs for ${configName}` : 'Merged logs for this config'}
            >
              <Icon name="note" size={14} />
              Config
            </button>
            <button
              type="button"
              className="gap-1.5"
              aria-pressed={activeTab === 'process'}
              onClick={() => onTabChange('process')}
              title={selectedApp ? `Logs for ${selectedApp}` : 'Process logs'}
              disabled={!selectedApp && !hasConfig}
            >
              <Icon name="terminal" size={14} />
              <span className="max-w-[140px] truncate">{selectedApp ?? 'Process'}</span>
            </button>
          </div>

          <div ref={streamToggleRef} role="group" aria-label="Log stream" className="toggle shrink-0">
            {(['all', 'out', 'err'] as LogStreamType[]).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={filter === type}
                onClick={() => setFilter(type)}
              >
                {type === 'out' ? 'stdout' : type === 'err' ? 'stderr' : 'All'}
              </button>
            ))}
          </div>

          <div className="toolbar-search">
            <Icon name="search" size={14} className="toolbar-search-icon" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter logs"
              placeholder={activeTab === 'config' ? 'Filter by text or app' : 'Filter logs'}
              className="field"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-2 text-[12px] font-medium ${
              connected ? 'text-text' : streamError ? 'text-danger' : 'text-muted'
            }`}
            title={connected ? 'Stream connected' : streamError ?? 'Idle'}
          >
            <span
              className={`status-dot ${
                connected ? 'dot-ok is-pulse' : streamError ? 'dot-danger' : 'dot-dim'
              }`}
              aria-hidden="true"
            />
            {connected ? 'Live' : streamError ? 'Failed' : 'Idle'}
          </span>

          <label
            className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-muted"
            title={autoScroll ? 'Pause auto-scroll' : 'Resume auto-scroll'}
          >
            <span>Follow</span>
            <button
              type="button"
              role="switch"
              aria-checked={autoScroll}
              aria-label="Follow logs"
              className="switch"
              onClick={() => setAutoScroll((v) => !v)}
            />
          </label>

          <button type="button" className="btn btn-ghost btn-sm" onClick={clearView} title="Clear view">
            Clear
          </button>

          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={activeTab === 'process' ? !selectedApp : appNames.length === 0}
            onClick={() => void flush()}
            title="Flush PM2 log files"
          >
            <Icon name="trash" size={14} />
            Flush
          </button>
        </div>
      </div>

      {/* Recessed OLED terminal display */}
      <div ref={containerRef} onScroll={handleScroll} className="oled-log-viewport">
        {!canShowLines(hasConfig, activeTab, selectedApp) || visible.length === 0 ? (
          <div className="oled-muted flex items-center gap-2.5">
            <PixelIcon name="terminal" size={9} className={streamError ? 'oled-danger' : 'oled-dim'} />
            <span className={streamError ? 'oled-danger' : 'oled-muted'}>{emptyHint}</span>
          </div>
        ) : (
          <>
            {visible.length > rendered.length && (
              <p className="oled-dim mb-1.5">
                ... {visible.length - rendered.length} older lines hidden (showing last {RENDER_CAP})
              </p>
            )}
            {rendered.map((line) => (
              <LogRow
                key={line.id}
                line={line}
                showApp={activeTab === 'config'}
                showOut={filter === 'all' && activeTab === 'process'}
              />
            ))}
          </>
        )}
      </div>
    </div>
  )
}

interface LogRowProps {
  line: LogLine
  showApp: boolean
  showOut: boolean
}

const LogRow = memo(function LogRow({ line, showApp, showOut }: LogRowProps) {
  return (
    <div className={line.type === 'system' ? 'oled-glacier' : 'oled-ink'}>
      <span className="oled-dim mr-2.5 select-none">{timeFormat.format(line.timestamp)}</span>
      {showApp && line.type !== 'system' && (
        <span className="oled-muted mr-2">{line.appName}</span>
      )}
      {line.type === 'err' && <span className="oled-danger mr-2">err</span>}
      {line.type === 'out' && showOut && <span className="oled-ok mr-2">out</span>}
      <span className="break-words">{line.text}</span>
    </div>
  )
})

function canShowLines(
  hasConfig: boolean,
  activeTab: LogPanelTab,
  selectedApp: string | null
): boolean {
  if (!hasConfig) return false
  if (activeTab === 'process' && !selectedApp) return false
  return true
}

export const LogViewer = memo(LogViewerImpl)
