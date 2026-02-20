import { HistoricalEvent } from '../utils/historicalEvents'

interface ViewBox {
  x?: number
  y?: number
  height?: number
}

interface Props {
  viewBox?: ViewBox
  event: HistoricalEvent
}

/**
 * Custom SVG label rendered at the top of a Recharts ReferenceLine.
 * Uses a native SVG <title> for hover tooltip (event name + date + description).
 */
export function EventMarkerLabel({ viewBox, event }: Props) {
  const x = viewBox?.x ?? 0
  const y = viewBox?.y ?? 0

  return (
    <g style={{ cursor: 'help' }} pointerEvents="bounding-box">
      <title>{`${event.label}  ·  ${event.dateLabel}\n${event.description}`}</title>
      {/* Small triangle flag at top of line */}
      <polygon
        points={`${x - 4},${y + 1} ${x + 4},${y + 1} ${x},${y + 8}`}
        fill="#f59e0b"
        opacity={0.85}
      />
      {/* Short label text rotated to avoid overlap */}
      <text
        x={x + 5}
        y={y + 12}
        fill="#f59e0b"
        fontSize={9}
        fontWeight="600"
        style={{ userSelect: 'none' }}
        opacity={0.9}
      >
        {event.shortLabel}
      </text>
    </g>
  )
}
