import { useEffect, useRef, useState } from 'react'
import { useSystemMetrics, type MetricSeries } from '../../hooks/useSystemMetrics'
import { Icon } from '../Icon'
import { MetricChart } from './MetricChart'
import { MiniSparkline } from './MiniSparkline'

const CHART_CAPACITY = 60
/** Load at or above this shifts the readout to danger ink */
const HOT = 90

function formatPct(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${Math.round(value)}%`
}

function MetricChip({ name, series }: { name: string; series: MetricSeries }) {
  const unavailable = series.current == null
  const hot = series.current != null && series.current >= HOT
  return (
    <span className={`inline-flex items-center gap-2 ${unavailable ? 'text-dim' : ''}`}>
      <span className="text-[11px] font-semibold tracking-wide text-muted">{name}</span>
      <MiniSparkline values={series.history} hot={hot} />
      <span className={`tnum w-[3.6ch] text-right text-[12px] font-medium ${hot ? 'text-danger' : ''}`}>
        {formatPct(series.current)}
      </span>
    </span>
  )
}

function stats(values: number[]): { avg: number; max: number } | null {
  if (values.length === 0) return null
  let sum = 0
  let max = 0
  for (const v of values) {
    sum += v
    if (v > max) max = v
  }
  return { avg: sum / values.length, max }
}

function DetailCell({
  title,
  subtitle,
  series,
  unavailableHint
}: {
  title: string
  subtitle?: string | null
  series: MetricSeries
  unavailableHint?: string
}) {
  const s = stats(series.history)
  const hot = series.current != null && series.current >= HOT
  return (
    <div className="min-w-0 bg-surface p-4">
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-semibold text-text">{title}</span>
        <span className="truncate text-[11px] text-muted" title={subtitle ?? undefined}>
          {subtitle ?? ''}
        </span>
      </div>
      {series.current == null ? (
        <div className="oled-scope flex h-[66px] items-center justify-center px-3 text-center">
          <p className="oled-muted text-[12px] leading-snug">
            {unavailableHint ?? 'Sensor unavailable'}
          </p>
        </div>
      ) : (
        <>
          <MetricChart values={series.history} capacity={CHART_CAPACITY} hot={hot} />
          <div className="tnum mt-2 flex justify-between text-[12px] text-muted">
            <span>
              Now{' '}
              <span className={`font-semibold ${hot ? 'text-danger' : 'text-glacier'}`}>
                {series.current.toFixed(0)}%
              </span>
            </span>
            <span>
              Avg <span className="font-medium text-text">{s ? `${s.avg.toFixed(0)}%` : '—'}</span>
            </span>
            <span>
              Peak <span className="font-medium text-ochre">{s ? `${s.max.toFixed(0)}%` : '—'}</span>
            </span>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Header load monitors (CPU / RAM / GPU / VRAM). Owns polling so per-second
 * updates only re-render this subtree. Opens a hairline 2x2 OLED scope popover.
 */
export function SystemMonitors() {
  const { cpu, ram, gpu, vram } = useSystemMetrics()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent): void => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const gpuName = gpu.label && gpu.label !== 'GPU' ? gpu.label : null
  const tip = [
    `CPU ${formatPct(cpu.current)}`,
    `RAM ${formatPct(ram.current)}${ram.detail ? ` (${ram.detail})` : ''}`,
    `GPU ${formatPct(gpu.current)}${gpuName ? ` (${gpuName})` : ''}`,
    `VRAM ${formatPct(vram.current)}${vram.detail ? ` (${vram.detail})` : ''}`
  ].join('\n')

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        className="sys-readout-btn"
        aria-label="System monitors"
        onClick={() => setOpen((v) => !v)}
        title={`${tip}\n\nClick for detailed scopes`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <MetricChip name="CPU" series={cpu} />
        <MetricChip name="RAM" series={ram} />
        <MetricChip name="GPU" series={gpu} />
        <MetricChip name="VRAM" series={vram} />
        <Icon
          name="chevron-down"
          size={14}
          className={`chev-rot ${open ? 'is-open text-glacier' : 'text-muted'}`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="System monitors"
          className="monitors-pop glass"
        >
          <div className="grid grid-cols-2 gap-px bg-line">
            <DetailCell title="CPU" series={cpu} />
            <DetailCell title="RAM" subtitle={ram.detail} series={ram} />
            <DetailCell
              title="GPU"
              subtitle={gpuName}
              series={gpu}
              unavailableHint="Install NVIDIA drivers (nvidia-smi) to monitor GPU"
            />
            <DetailCell
              title="VRAM"
              subtitle={vram.detail}
              series={vram}
              unavailableHint="Video memory telemetry unavailable"
            />
          </div>
          <div className="flex items-center justify-between border-t border-line bg-surface px-4 py-2 text-[11px] text-muted">
            <span className="tnum">Window: {CHART_CAPACITY}s</span>
            <span>Updates every second</span>
          </div>
        </div>
      )}
    </div>
  )
}
