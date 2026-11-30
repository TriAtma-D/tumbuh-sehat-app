import { useId, useRef, useState } from 'react'
import { KMS_Z_SCORES, kmsWeightForAge } from '@/data/kmsWeightForAge'
import { whoLengthForAge } from '@/data/whoLengthForAge'
import type { BabyProfile, Measurement, Metric } from '@/types/growth'

interface GrowthChartProps {
  measurements: Measurement[]
  metric: Metric
  compact?: boolean
  profile?: BabyProfile
}

const MONTH_MS = 30.4375 * 24 * 60 * 60 * 1000
const KMS_MAX_AGE = 24

// KMS line styling, per kms-weight-for-age-hints.json (Buku KIA 2024):
// -2 SD red and +1 SD amber are the referral boundaries; median green; the rest are plain dark reference curves.
const KMS_LOW_COLOR = '#dc2626' // -2 SD: below = low weight-for-age, consult Posyandu/Puskesmas
const KMS_HIGH_COLOR = '#f59e0b' // +1 SD: above = risk of excess weight-for-age (amber, reads clearly on small screens)
const KMS_MEDIAN_COLOR = '#16a34a'
const KMS_NEUTRAL_COLOR = '#8fa39d' // -3, -1, +2, +3 SD
const zLineStyle = (z: number): { color: string; width: number } =>
  z === -2 ? { color: KMS_LOW_COLOR, width: 1 }
    : z === 1 ? { color: KMS_HIGH_COLOR, width: 1 }
    : z === 0 ? { color: KMS_MEDIAN_COLOR, width: 2 }
    : { color: KMS_NEUTRAL_COLOR, width: 1 }

const ageInMonths = (birthDate: string, date: string) =>
  (new Date(`${date}T12:00:00`).getTime() - new Date(`${birthDate}T12:00:00`).getTime()) / MONTH_MS

const formatDate = (date: string) =>
  new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`))

export default function GrowthChart({ measurements, metric, compact = false, profile }: GrowthChartProps) {
  const gradientId = useId().replace(/:/g, '')
  const svgRef = useRef<SVGSVGElement>(null)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const width = 340
  const height = compact ? 142 : 224
  const padding = compact
    ? { top: 16, right: 14, bottom: 25, left: 14 }
    : { top: 20, right: 20, bottom: 34, left: 42 }

  // WHO reference tables are sex- and metric-specific; applied for babies aged 0-24 months
  const ages = profile ? measurements.map((item) => ageInMonths(profile.birthDate, item.date)) : []
  const whoTable = profile && ages.length > 0 && Math.max(...ages) <= KMS_MAX_AGE
    ? (metric === 'weight' ? kmsWeightForAge : whoLengthForAge)[profile.sex === 'Male' ? 'male' : 'female']
    : undefined

  const values = measurements.map((item) => item[metric])
  const kmsValues = whoTable ? whoTable.flat() : []
  const rawMin = Math.min(...values, ...kmsValues)
  const rawMax = Math.max(...values, ...kmsValues)
  const margin = Math.max((rawMax - rawMin) * 0.2, metric === 'weight' ? 0.4 : 1.5)
  // Fixed windows covering the full WHO 0-24 month range (kg / cm) to avoid a crowded axis
  const min = whoTable ? (metric === 'weight' ? 0 : 40) : rawMin - margin
  const max = whoTable ? (metric === 'weight' ? 18 : 100) : rawMax + margin
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const yFor = (value: number) => padding.top + ((max - value) / (max - min)) * chartHeight
  const points = measurements.map((item, index) => ({
    x: whoTable
      ? padding.left + (ages[index] / KMS_MAX_AGE) * chartWidth
      : padding.left + (measurements.length === 1 ? chartWidth / 2 : (index / (measurements.length - 1)) * chartWidth),
    y: yFor(item[metric]),
    item,
  }))

  const linePath = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const middleX = (previous.x + point.x) / 2
    return `${path} C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`
  }, '')
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`
  const gridValues = Array.from({ length: compact ? 3 : 4 }, (_, index) => max - (index / (compact ? 2 : 3)) * (max - min))

  // KMS reference lines, sampled monthly over the full 0-24 month axis.
  // Band index: 0 = -3 SD, 1 = -2 SD, 2 = -1 SD, 3 = Median, 4 = +1 SD, 5 = +2 SD, 6 = +3 SD.
  const kmsPoints = whoTable?.map((band, month) => ({
    month,
    x: padding.left + (month / KMS_MAX_AGE) * chartWidth,
    ys: band.map((value) => yFor(value)),
  }))
  const kmsLinePoints = (bandIndex: number) => kmsPoints?.map((point) => `${point.x},${point.ys[bandIndex]}`).join(' ')
  const kmsBandPath = kmsPoints
    ? `M ${kmsPoints[0].x} ${kmsPoints[0].ys[1]} ${kmsPoints.map((point) => `L ${point.x} ${point.ys[1]}`).join(' ')} ` +
      [...kmsPoints].reverse().map((point) => `L ${point.x} ${point.ys[4]}`).join(' ') + ' Z'
    : undefined

  // Tap/drag tracking: map the pointer to viewBox coords, snap to the nearest point by x-distance.
  const pickPoint = (event: React.PointerEvent<SVGSVGElement>) => {
    if (points.length === 0) return
    const rect = svgRef.current!.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * width
    let best = 0
    points.forEach((point, index) => {
      if (Math.abs(point.x - x) < Math.abs(points[best].x - x)) best = index
    })
    setActiveIndex(best)
  }

  const active = activeIndex !== null ? points[activeIndex] : undefined
  const tipWidth = 88
  const tipHeight = 32
  const tipX = active ? Math.min(Math.max(active.x - tipWidth / 2, padding.left), width - padding.right - tipWidth) : 0
  const tipY = active ? Math.min(Math.max(active.y - tipHeight - 20, 2), height - padding.bottom - tipHeight) : 0

  return (
    <svg
      ref={svgRef}
      className="growth-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${metric} measurement trend`}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); pickPoint(event) }}
      onPointerMove={(event) => { if (event.buttons > 0) pickPoint(event) }}
      onPointerLeave={() => setActiveIndex(null)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {gridValues.map((value, index) => {
        const y = padding.top + (index / (gridValues.length - 1)) * chartHeight
        return (
          <g key={value}>
            <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="#e4ecea" strokeDasharray={index === gridValues.length - 1 ? '0' : '3 5'} />
            {!compact && <text x={padding.left - 9} y={y + 3} textAnchor="end" fontSize="8.5" fill="#97a29d">{value.toFixed(1)}</text>}
          </g>
        )
      })}

      {kmsBandPath && <path className="kms-band" d={kmsBandPath} fill="#0f766e" opacity="0.1" />}
      {kmsPoints && (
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
          <text x={kmsPoints[KMS_MAX_AGE].x} y={kmsPoints[KMS_MAX_AGE].ys[1] - 4} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_LOW_COLOR}>-2 SD</text>
          <text x={kmsPoints[KMS_MAX_AGE].x} y={kmsPoints[KMS_MAX_AGE].ys[4] - 4} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_HIGH_COLOR}>+1 SD</text>
          <text x={kmsPoints[KMS_MAX_AGE].x} y={kmsPoints[KMS_MAX_AGE].ys[3] - 4} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_MEDIAN_COLOR}>Median</text>
          <text x={kmsPoints[0].x} y={kmsPoints[0].ys[1] + 11} textAnchor="start" fontSize="8" fontWeight="700" fill={KMS_LOW_COLOR}>-2 SD</text>
          <text x={kmsPoints[0].x} y={kmsPoints[0].ys[4] - 4} textAnchor="start" fontSize="8" fontWeight="700" fill={KMS_HIGH_COLOR}>+1 SD</text>
        </g>
      )}

      {active && (
        <g className="chart-crosshair">
          <line
            x1={0}
            x2={0}
            y1={padding.top}
            y2={height - padding.bottom}
            stroke="#0f766e"
            strokeDasharray="3 4"
            strokeWidth="1"
            opacity="0.35"
            style={{ transform: `translateX(${active.x}px)`, transition: 'transform 150ms ease-out' }}
          />
          <circle
            cx={0}
            cy={0}
            r="6"
            fill="#0f766e"
            opacity="0.18"
            style={{ transform: `translate(${active.x}px, ${active.y}px)`, transition: 'transform 150ms ease-out' }}
          />
          <g style={{ transform: `translate(${tipX}px, ${tipY}px)`, transition: 'transform 150ms ease-out' }}>
            <rect width={tipWidth} height={tipHeight} rx="7" fill="#115e59" />
            <text x={tipWidth / 2} y="13" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff">{formatDate(active.item.date)}</text>
            <text x={tipWidth / 2} y="25" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#99f6e4">{active.item[metric].toFixed(1)} {metric === 'weight' ? 'kg' : 'cm'}</text>
          </g>
        </g>
      )}

      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path d={linePath} fill="none" stroke="#0f766e" strokeWidth={compact ? 2.5 : 3} strokeLinecap="round" />

      {points.map((point, index) => (
        <g key={point.item.id}>
          {index === points.length - 1 && <circle cx={point.x} cy={point.y} r="7" fill="#0f766e" opacity="0.14" />}
          <circle cx={point.x} cy={point.y} r={index === points.length - 1 ? 4 : 3} fill={index === points.length - 1 ? '#115e59' : '#fff'} stroke="#0f766e" strokeWidth="2">
            <title>{`${formatDate(point.item.date)}: ${point.item[metric]} ${metric === 'weight' ? 'kg' : 'cm'}`}</title>
          </circle>
          {!whoTable && (compact ? index === 0 || index === points.length - 1 : index % 2 === 0 || index === points.length - 1) && (
            <text x={point.x} y={height - 8} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} fontSize="9" fill="#97a29d">
              {new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(`${point.item.date}T12:00:00`))}
            </text>
          )}
        </g>
      ))}

      {whoTable && [0, 6, 12, 18, 24].map((month) => (
        <text key={month} x={padding.left + (month / KMS_MAX_AGE) * chartWidth} y={height - 8} textAnchor="middle" fontSize="9" fill="#97a29d">{month}</text>
      ))}
      {whoTable && !compact && <text x={width - padding.right + 2} y={height - 19} textAnchor="end" fontSize="8" fill="#b0b8b3">age in months</text>}
    </svg>
  )
}
