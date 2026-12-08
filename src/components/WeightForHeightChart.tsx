import { useId, useRef, useState } from 'react'
import { KMS_Z_SCORES } from '@/data/kmsWeightForAge'
import { whoWeightForHeight, WFH_MIN_CM, WFH_STEP_CM } from '@/data/whoWeightForHeight'
import { localeFor, type Lang } from '@/i18n'
import { useChartZoom, ZoomText } from '@/components/useChartZoom'
import type { BabyProfile, Measurement } from '@/types/growth'

interface WeightForHeightChartProps {
  measurements: Measurement[]
  profile: BabyProfile
  lang?: Lang
}

const MAX_CM = 120

// Same line styling as the KMS charts: -2 SD red and +1 SD amber boundaries, green median.
const KMS_LOW_COLOR = '#dc2626'
const KMS_HIGH_COLOR = '#f59e0b'
const KMS_MEDIAN_COLOR = '#16a34a'
const KMS_NEUTRAL_COLOR = '#8fa39d'
const zLineStyle = (z: number): { color: string; width: number } =>
  z === -2 ? { color: KMS_LOW_COLOR, width: 1 }
    : z === 1 ? { color: KMS_HIGH_COLOR, width: 1 }
    : z === 0 ? { color: KMS_MEDIAN_COLOR, width: 2 }
    : { color: KMS_NEUTRAL_COLOR, width: 1 }

const formatDate = (date: string, lang: Lang) =>
  new Intl.DateTimeFormat(localeFor(lang), { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`))

// Weight-for-height (BB/TB) chart, 2-5 years: x = standing height (cm), y = weight (kg).
export default function WeightForHeightChart({ measurements, profile, lang = 'en' }: WeightForHeightChartProps) {
  const gradientId = useId().replace(/:/g, '')
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const width = 340
  const height = 224
  const padding = { top: 20, right: 20, bottom: 34, left: 42 }

  const rows = whoWeightForHeight[profile.sex === 'Male' ? 'male' : 'female']
  const min = Math.floor(Math.min(...rows.map((row) => row[0]))) - 1
  const max = Math.ceil(Math.max(...rows.map((row) => row[6]))) + 1
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const yFor = (value: number) => padding.top + ((max - value) / (max - min)) * chartHeight
  const xFor = (cm: number) => padding.left + ((cm - WFH_MIN_CM) / (MAX_CM - WFH_MIN_CM)) * chartWidth

  const points = measurements
    .filter((item) => item.length >= WFH_MIN_CM && item.length <= MAX_CM)
    .map((item) => ({ x: xFor(item.length), y: yFor(item.weight), item }))

  const linePath = points.length ? points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const middleX = (previous.x + point.x) / 2
    return `${path} C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`
  }, '') : ''

  const kmsPoints = rows.map((band, i) => ({
    cm: WFH_MIN_CM + i * WFH_STEP_CM,
    x: xFor(WFH_MIN_CM + i * WFH_STEP_CM),
    ys: band.map((value) => yFor(value)),
  }))
  const kmsLinePoints = (bandIndex: number) => kmsPoints.map((point) => `${point.x},${point.ys[bandIndex]}`).join(' ')
  const kmsBandPath =
    `M ${kmsPoints[0].x} ${kmsPoints[0].ys[1]} ${kmsPoints.map((point) => `L ${point.x} ${point.ys[1]}`).join(' ')} ` +
    [...kmsPoints].reverse().map((point) => `L ${point.x} ${point.ys[4]}`).join(' ') + ' Z'

  const gridValues = Array.from({ length: 4 }, (_, index) => max - (index / 3) * (max - min))

  const { svgRef, zoom, pinching, toDataX, handlers: zoomHandlers } = useChartZoom({
    width, plotLeft: padding.left, plotRight: width - padding.right, resetKey: profile.name,
  })
  const scrubbed = useRef(false) // a real drag-scrub hides the tooltip on release; a plain tap keeps it
  const pickPoint = (event: React.PointerEvent<SVGSVGElement>) => {
    if (points.length === 0) return
    const x = toDataX(event.clientX)
    let best = 0
    points.forEach((point, index) => {
      if (Math.abs(point.x - x) < Math.abs(points[best].x - x)) best = index
    })
    setActiveIndex(best)
  }
  const active = activeIndex !== null ? points[activeIndex] : undefined
  const tipWidth = 104
  const tipHeight = 32
  // Clamp in SCREEN space (the tooltip is counter-scaled to constant size), then convert
  // back to data space — clamping in data space shifts the tip (k-1)·tipWidth/2 left when zoomed.
  const tipScreenX = active ? Math.min(Math.max(zoom.tx + zoom.k * active.x - tipWidth / 2, padding.left), width - padding.right - tipWidth) : 0
  const tipX = active ? (tipScreenX - zoom.tx) / zoom.k : 0
  const tipY = active ? Math.min(Math.max(active.y - tipHeight - 20, 2), height - padding.bottom - tipHeight) : 0

  return (
    <svg
      ref={svgRef}
      className="growth-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="weight-for-height trend"
      onPointerDown={(event) => { zoomHandlers.onPointerDown(event); pickPoint(event) }}
      onPointerMove={(event) => { zoomHandlers.onPointerMove(event); if (event.buttons > 0 && zoom.k === 1 && !pinching) { scrubbed.current = true; pickPoint(event) } }}
      onPointerUp={zoomHandlers.onPointerUp}
      onPointerCancel={zoomHandlers.onPointerCancel}
      onDoubleClick={zoomHandlers.onDoubleClick}
      onPointerLeave={() => { if (scrubbed.current) { scrubbed.current = false; setActiveIndex(null) } }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.01" />
        </linearGradient>
        {/* zoomed/panned content must not spill over the axis labels or outside the card */}
        <clipPath id={`${gradientId}-clip`}><rect x={padding.left} y={0} width={chartWidth} height={height} /></clipPath>
      </defs>

      <g>
        {gridValues.map((value, index) => (
          <text key={value} x={padding.left - 9} y={padding.top + (index / (gridValues.length - 1)) * chartHeight + 3} textAnchor="end" fontSize="8.5" fill="#97a29d">{value.toFixed(0)}</text>
        ))}
      </g>
      {/* clip on an untransformed wrapper: clip coords stay in viewBox space while content zooms */}
      <g clipPath={`url(#${gradientId}-clip)`}>
      <g transform={`translate(${zoom.tx} 0) scale(${zoom.k} 1)`}>
      {gridValues.map((value, index) => {
        const y = padding.top + (index / (gridValues.length - 1)) * chartHeight
        return (
          <line key={value} x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="#e4ecea" strokeDasharray={index === gridValues.length - 1 ? '0' : '3 5'} vectorEffect="non-scaling-stroke" />
        )
      })}

      <path className="kms-band" d={kmsBandPath} fill="#0f766e" opacity="0.1" />
      <g className="kms-lines">
        {KMS_Z_SCORES.map((z, bandIndex) => (
          <polyline
            key={z}
            className={`kms-line kms-z${z}`}
            points={kmsLinePoints(bandIndex)}
            fill="none"
            stroke={zLineStyle(z).color}
            strokeWidth={zLineStyle(z).width}
            strokeDasharray={z === -2 || z === 1 ? '6 4' : z === 0 ? '0' : '2 4'}
            strokeLinecap="round"
          />
        ))}
        <ZoomText x={kmsPoints[kmsPoints.length - 1].x} y={kmsPoints[kmsPoints.length - 1].ys[1] - 4} k={zoom.k} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_LOW_COLOR}>-2 SD</ZoomText>
        <ZoomText x={kmsPoints[kmsPoints.length - 1].x} y={kmsPoints[kmsPoints.length - 1].ys[4] - 4} k={zoom.k} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_HIGH_COLOR}>+1 SD</ZoomText>
        <ZoomText x={kmsPoints[kmsPoints.length - 1].x} y={kmsPoints[kmsPoints.length - 1].ys[3] - 4} k={zoom.k} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_MEDIAN_COLOR}>Median</ZoomText>
      </g>

      {active && (
        <g className="chart-crosshair">
          <line
            x1={0} x2={0} y1={padding.top} y2={height - padding.bottom}
            stroke="#0f766e" strokeDasharray="3 4" strokeWidth="1" opacity="0.35" vectorEffect="non-scaling-stroke"
            style={{ transform: `translateX(${active.x}px)`, transition: 'transform 150ms ease-out' }}
          />
          <ellipse
            cx={0} cy={0} rx={6 / zoom.k} ry={6} fill="#0f766e" opacity="0.18"
            style={{ transform: `translate(${active.x}px, ${active.y}px)`, transition: 'transform 150ms ease-out' }}
          />
          <g style={{ transform: `translate(${active.x}px, ${tipY}px)`, transition: 'transform 150ms ease-out' }}>
            <g transform={`translate(${tipX - active.x} 0) scale(${1 / zoom.k} 1)`}>
              <rect width={tipWidth} height={tipHeight} rx="7" fill="#115e59" />
              <text x={tipWidth / 2} y="13" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff">{formatDate(active.item.date, lang)}</text>
              <text x={tipWidth / 2} y="25" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#99f6e4">{active.item.weight.toFixed(1)} kg · {active.item.length.toFixed(1)} cm</text>
            </g>
          </g>
        </g>
      )}

      {linePath && <path d={linePath} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}

      {points.map((point, index) => (
        <g key={point.item.id}>
          {index === points.length - 1 && <ellipse cx={point.x} cy={point.y} rx={7 / zoom.k} ry={7} fill="#0f766e" opacity="0.14" />}
          <ellipse cx={point.x} cy={point.y} rx={(index === points.length - 1 ? 4 : 3) / zoom.k} ry={index === points.length - 1 ? 4 : 3} fill={index === points.length - 1 ? '#115e59' : '#fff'} stroke="#0f766e" strokeWidth="2" vectorEffect="non-scaling-stroke">
            <title>{`${formatDate(point.item.date, lang)}: ${point.item.weight} kg at ${point.item.length} cm`}</title>
          </ellipse>
        </g>
      ))}

      {[70, 80, 90, 100, 110, 120].map((cm) => (
        <ZoomText key={cm} x={xFor(cm)} y={height - 8} k={zoom.k} textAnchor="middle" fontSize="9" fill="#97a29d">{cm}</ZoomText>
      ))}
      </g>
      </g>
      <text x={width - padding.right + 2} y={height - 19} textAnchor="end" fontSize="8" fill="#b0b8b3">height in cm</text>
    </svg>
  )
}
