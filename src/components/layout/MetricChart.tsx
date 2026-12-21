import { memo } from 'react'

interface MetricChartProps {
  values: number[]
  /** Total samples in the window, so a short history hugs the right edge */
  capacity: number
  width?: number
  height?: number
  hot?: boolean
}

/** Recessed OLED scope chart — always renders high-contrast dark-well ink on both Carbon and Field. */
function MetricChartImpl({ values, capacity, width = 232, height = 56, hot = false }: MetricChartProps) {
  const pad = 4
  const end = width - pad
  const baseline = height - pad
  const range = baseline - pad
  const step = (end - pad) / Math.max(1, capacity - 1)
  const points = values.map((value, index) => {
    const x = end - step * (values.length - 1 - index)
    const y = baseline - (Math.min(100, Math.max(0, value)) / 100) * range
    return { x, y }
  })
  const coordinates = points.map(({ x, y }) => `${x},${y}`).join(' ')
  const first = points[0]
  const last = points.at(-1)
  const peak = points.reduce<(typeof points)[number] | undefined>(
    (highest, point) => (!highest || point.y < highest.y ? point : highest),
    undefined
  )

  const strokeColor = hot ? '#F67078' : '#86B3E6'

  return (
    <div className="oled-scope overflow-hidden px-1 py-1">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block w-full"
        aria-hidden="true"
      >
        {/* Subtle 25 / 50 / 75% OLED hairline reference grid */}
        <line x1={pad} y1={pad + range * 0.25} x2={end} y2={pad + range * 0.25} stroke="#1D1D21" strokeWidth="1" />
        <line x1={pad} y1={pad + range * 0.5} x2={end} y2={pad + range * 0.5} stroke="#26262C" strokeWidth="1" />
        <line x1={pad} y1={pad + range * 0.75} x2={end} y2={pad + range * 0.75} stroke="#1D1D21" strokeWidth="1" />
        <line x1={pad} y1={baseline} x2={end} y2={baseline} stroke="#44444E" strokeWidth="1" />

        {first && last && (
          <>
            <polygon
              points={`${first.x},${baseline} ${coordinates} ${end},${baseline}`}
              fill={hot ? 'rgb(246 112 120 / 0.14)' : 'rgb(134 179 230 / 0.12)'}
            />
            <polyline
              points={coordinates}
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="miter"
              strokeLinecap="square"
            />
            {peak && peak !== last && peak.y < baseline && (
              <rect x={peak.x - 2} y={peak.y - 2} width="4" height="4" fill="#E8AC4F" />
            )}
            <rect x={last.x - 2.5} y={last.y - 2.5} width="5" height="5" fill={strokeColor} />
          </>
        )}
      </svg>
    </div>
  )
}

export const MetricChart = memo(MetricChartImpl)
