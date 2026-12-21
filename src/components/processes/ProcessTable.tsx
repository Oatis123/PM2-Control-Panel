import { memo, useEffect, useMemo, useState } from 'react'
import type { EcosystemApp, ProcessMetrics, ProcessStatus } from '../../../shared/types'
import { formatCpu, formatMemory, formatUptime } from '../../lib/format'
import { ConfirmDialog } from '../ConfirmDialog'
import { Icon } from '../Icon'
import { StatusDot } from '../StatusDot'
import { Vivi } from '../Vivi'

interface ProcessTableProps {
  apps: EcosystemApp[]
  processes: ProcessMetrics[]
  filePath: string | null
  busy: boolean
  selectedApp: string | null
  onSelectApp: (name: string) => void
  onStartAll: () => void
  onStopAll: () => void
  onRestartAll: () => void
  onStart: (name: string) => void
  onStop: (name: string) => void
  onRestart: (name: string) => void
  onDelete: (name: string) => void
  onOpenConfig: () => void
  onReloadConfig?: () => void
  reloading?: boolean
  emptyHint?: string
  /** Demote the coral CTA when EnvBanner owns the single primary CTA on screen */
  quietOpen?: boolean
  error?: string | null
}

interface Row {
  name: string
  script?: string
  status: ProcessStatus
  cpu: number
  memoryMb: number
  uptimeMs: number | null
  restarts: number
}

function mergeRows(apps: EcosystemApp[], processes: ProcessMetrics[]): Row[] {
  const byName = new Map(processes.map((p) => [p.name, p]))

  return apps.map((app) => {
    const runtime = byName.get(app.name)
    return {
      name: app.name,
      script: typeof app.script === 'string' ? app.script : undefined,
      status: runtime?.status ?? 'stopped',
      cpu: runtime?.cpu ?? 0,
      memoryMb: runtime?.memoryMb ?? 0,
      uptimeMs: runtime?.uptimeMs ?? null,
      restarts: runtime?.restarts ?? 0
    }
  })
}

function summarize(rows: Row[]): { text: string; tone: 'ok' | 'danger' | 'ochre' | 'dim' } {
  if (rows.length === 0) return { text: 'No apps defined in this config', tone: 'dim' }

  const online = rows.filter((r) => r.status === 'online').length
  const errored = rows.filter((r) => r.status === 'errored')
  const total = rows.length
  const memory = rows.reduce((sum, r) => sum + (r.status === 'online' ? r.memoryMb : 0), 0)

  if (errored.length > 0) {
    const who = errored.length === 1 ? errored[0].name : `${errored.length} processes`
    const verb = errored.length === 1 ? 'has' : 'have'
    return {
      text: `${who} ${verb} errored, ${online} of ${total} running${online > 0 ? `, ${formatMemory(memory)} in use` : ''}`,
      tone: 'danger'
    }
  }
  if (online === total) {
    return {
      text: `${total === 1 ? '1 process online' : `All ${total} processes online`}, ${formatMemory(memory)} in use`,
      tone: 'ok'
    }
  }
  if (online === 0) {
    return { text: `${total} ${total === 1 ? 'process' : 'processes'} stopped`, tone: 'dim' }
  }
  return {
    text: `${online} of ${total} processes online, ${formatMemory(memory)} in use`,
    tone: 'ochre'
  }
}

interface MenuState {
  name: string
  x: number
  y: number
}

interface ProcessRowProps {
  row: Row
  selected: boolean
  busy: boolean
  menuOpen: boolean
  onSelectApp: (name: string) => void
  onStart: (name: string) => void
  onStop: (name: string) => void
  onRestart: (name: string) => void
  onOpenMenu: (name: string, anchor: DOMRect) => void
}

function rowPropsEqual(prev: ProcessRowProps, next: ProcessRowProps): boolean {
  const a = prev.row
  const b = next.row
  return (
    prev.selected === next.selected &&
    prev.busy === next.busy &&
    prev.menuOpen === next.menuOpen &&
    prev.onSelectApp === next.onSelectApp &&
    prev.onStart === next.onStart &&
    prev.onStop === next.onStop &&
    prev.onRestart === next.onRestart &&
    prev.onOpenMenu === next.onOpenMenu &&
    a.name === b.name &&
    a.script === b.script &&
    a.status === b.status &&
    a.cpu === b.cpu &&
    a.memoryMb === b.memoryMb &&
    a.uptimeMs === b.uptimeMs &&
    a.restarts === b.restarts
  )
}

const ProcessRow = memo(function ProcessRow({
  row,
  selected,
  busy,
  menuOpen,
  onSelectApp,
  onStart,
  onStop,
  onRestart,
  onOpenMenu
}: ProcessRowProps) {
  const idle = row.status === 'stopped' || row.status === 'unknown'
  const statusTextClass =
    row.status === 'errored'
      ? 'text-danger'
      : row.status === 'online'
        ? 'text-text'
        : 'text-muted'

  return (
    <tr
      className={selected ? 'is-selected cursor-pointer' : 'cursor-pointer'}
      onClick={() => onSelectApp(row.name)}
    >
      <td>
        <div className="flex items-center gap-2.5">
          <StatusDot status={row.status} />
          <span className={`text-[13px] ${statusTextClass}`}>{row.status}</span>
        </div>
      </td>
      <td>
        <button
          type="button"
          className={`proc-name-btn ${idle ? 'is-idle' : ''}`}
          onClick={(event) => {
            event.stopPropagation()
            onSelectApp(row.name)
          }}
          aria-label={`View logs for ${row.name}`}
        >
          {row.name}
        </button>
      </td>
      <td
        className="mono max-w-[160px] truncate text-[12px] text-muted lg:max-w-[260px]"
        title={row.script}
      >
        {row.script ?? '—'}
      </td>
      <td className="r text-[13px] text-text">{formatCpu(row.cpu)}</td>
      <td className="r text-[13px] text-text">{formatMemory(row.memoryMb)}</td>
      <td className="r text-[13px] text-muted">{formatUptime(row.uptimeMs)}</td>
      <td className={`r text-[13px] ${row.restarts > 0 ? 'text-ochre' : 'text-dim'}`}>
        {row.restarts}
      </td>
      <td>
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy || row.status === 'online'}
            onClick={() => onStart(row.name)}
          >
            Start
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy || row.status === 'stopped'}
            onClick={() => onStop(row.name)}
          >
            Stop
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={() => onRestart(row.name)}
          >
            Restart
          </button>
          <button
            type="button"
            className={`icon-btn ${menuOpen ? 'text-glacier' : ''}`}
            style={{ minInlineSize: 30, minBlockSize: 30 }}
            disabled={busy}
            aria-label={`More actions for ${row.name}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              onOpenMenu(row.name, rect)
            }}
          >
            <Icon name="more" size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}, rowPropsEqual)

export function ProcessTable({
  apps,
  processes,
  filePath,
  busy,
  selectedApp,
  onSelectApp,
  onStartAll,
  onStopAll,
  onRestartAll,
  onStart,
  onStop,
  onRestart,
  onDelete,
  onOpenConfig,
  onReloadConfig,
  reloading = false,
  emptyHint,
  quietOpen = false,
  error
}: ProcessTableProps) {
  const rows = useMemo(() => mergeRows(apps, processes), [apps, processes])
  const summary = useMemo(() => summarize(rows), [rows])
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  // Close overflow row menu on outside click, resize, or Escape
  useEffect(() => {
    if (!menu) return
    const close = (): void => setMenu(null)
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setMenu(null)
    }
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', close)
    }
  }, [menu])

  const handleOpenMenu = (name: string, rect: DOMRect): void => {
    setMenu((prev) => {
      if (prev?.name === name) return null
      const menuW = 176
      const x = Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.right - menuW))
      const y = Math.min(window.innerHeight - 110, rect.bottom + 6)
      return { name, x, y }
    })
  }

  if (!filePath) {
    return (
      <div
        className="pm2-empty enter"
        onDragOver={(e) => {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'copy'
        }}
      >
        <Vivi state="idle" size={92} transparent />
        <h1 className="mt-3 text-[24px] font-semibold tracking-tight text-text">
          Open a PM2 ecosystem config
        </h1>
        <p className="mt-2 max-w-md text-[14px] leading-relaxed text-muted">
          {emptyHint ?? 'Choose an ecosystem.config.js file or drag it into the window'}
        </p>
        <button
          type="button"
          className={`btn mt-5 ${quietOpen ? 'btn-outline' : 'btn-primary'}`}
          onClick={onOpenConfig}
        >
          <Icon name="folder" size={16} />
          Open config
        </button>
      </div>
    )
  }

  const names = apps.map((a) => a.name)
  const dotClass = error
    ? 'dot-danger'
    : summary.tone === 'ok'
      ? 'dot-ok is-pulse'
      : summary.tone === 'danger'
        ? 'dot-danger'
        : summary.tone === 'ochre'
          ? 'dot-ochre is-pulse'
          : 'dot-dim'

  return (
    <div key={filePath} className="enter flex h-full min-h-0 flex-col bg-bg">
      <div className="pane-header">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-text">
            Processes
          </h1>
          <p
            className={`tnum mt-1 flex items-center gap-2 truncate text-[13px] ${
              error ? 'text-danger' : 'text-muted'
            }`}
            title={error ?? summary.text}
          >
            <span className={`status-dot shrink-0 ${dotClass}`} aria-hidden="true" />
            <span className="truncate">{error ?? summary.text}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={busy || reloading || !filePath || !onReloadConfig}
            onClick={onReloadConfig}
            title="Reload config from disk"
          >
            {reloading ? <span className="spinner" /> : <Icon name="refresh" size={14} />}
            Reload
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={busy || names.length === 0}
            onClick={onRestartAll}
          >
            Restart all
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={busy || names.length === 0}
            onClick={onStopAll}
          >
            Stop all
          </button>
          <button
            type="button"
            className={`btn btn-sm ${quietOpen ? 'btn-outline' : 'btn-primary'}`}
            disabled={busy || !filePath}
            onClick={onStartAll}
          >
            <Icon name="play" size={14} />
            Start all
          </button>
        </div>
      </div>

      <div className="pm2-table-wrap">
        <table className="pm2-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Name</th>
              <th>Script</th>
              <th className="r">CPU</th>
              <th className="r">RAM</th>
              <th className="r">Uptime</th>
              <th className="r">Restarts</th>
              <th className="r">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Vivi state="sleep" size={64} transparent />
                    <p className="text-[14px] text-muted">No apps defined in this config</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <ProcessRow
                  key={row.name}
                  row={row}
                  selected={selectedApp === row.name}
                  busy={busy}
                  menuOpen={menu?.name === row.name}
                  onSelectApp={onSelectApp}
                  onStart={onStart}
                  onStop={onStop}
                  onRestart={onRestart}
                  onOpenMenu={handleOpenMenu}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Floating row overflow menu using oatis-base.css .pop & .item animations */}
      {menu && (
        <div
          role="menu"
          className="pop glass row-menu-pop"
          style={{ left: menu.x, top: menu.y }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            role="menuitem"
            className="item"
            onClick={() => {
              onSelectApp(menu.name)
              setMenu(null)
            }}
          >
            <Icon name="terminal" size={14} />
            View logs
          </button>
          <button
            type="button"
            role="menuitem"
            className="item is-danger"
            disabled={busy}
            onClick={() => {
              const target = menu.name
              setMenu(null)
              setConfirmDelete(target)
            }}
          >
            <Icon name="trash" size={14} />
            Delete process
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={confirmDelete ? `Delete "${confirmDelete}"?` : 'Delete process?'}
        description="This removes the process from PM2 permanently. You can start it again from the ecosystem config."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) onDelete(confirmDelete)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}
