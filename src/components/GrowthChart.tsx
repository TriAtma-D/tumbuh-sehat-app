import { useId, useRef, useState } from 'react'
import { KMS_Z_SCORES, kmsWeightForAge } from '@/data/kmsWeightForAge'
import { whoLengthForAge } from '@/data/whoLengthForAge'
import { whoHeightForAge } from '@/data/whoHeightForAge'
import { localeFor, type Lang } from '@/i18n'
import { useChartZoom, ZoomText } from '@/components/useChartZoom'
import type { BabyProfile, Measurement, Metric } from '@/types/growth'

interface GrowthChartProps {
  measurements: Measurement[]
  metric: Metric
  compact?: boolean
  profile?: BabyProfile
  lang?: Lang
}

const MONTH_MS = 30.4375 * 24 * 60 * 60 * 1000
const KMS_MAX_AGE = 24
const TODDLER_MAX_AGE = 60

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

const formatDate = (date: string, lang: Lang) =>
  new Intl.DateTimeFormat(localeFor(lang), { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`))

export default function GrowthChart({ measurements, metric, compact = false, profile, lang = 'en' }: GrowthChartProps) {
  const gradientId = useId().replace(/:/g, '')
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const width = 340
  const height = compact ? 142 : 224
  const padding = compact
    ? { top: 16, right: 14, bottom: 25, left: 14 }
    : { top: 20, right: 20, bottom: 34, left: 42 }

  // WHO reference tables are sex- and metric-specific. Under 2 years the book uses the
  // 0-24 month cards (length lying down); from 2 years the 2-5 year cards (height standing).
  // The window follows the child's CURRENT age, like swapping to the next KMS card.
  const todayStr = new Date().toISOString().slice(0, 10)
  const childAge = profile ? ageInMonths(profile.birthDate, todayStr) : 0
  const toddler = Boolean(profile && childAge > KMS_MAX_AGE)
  const windowMin = toddler ? KMS_MAX_AGE : 0
  const windowMax = toddler ? TODDLER_MAX_AGE : KMS_MAX_AGE
  const sex = profile?.sex === 'Male' ? 'male' : 'female'
  const ages = profile ? measurements.map((item) => ageInMonths(profile.birthDate, item.date)) : []
  const whoTable = !profile ? undefined
    : toddler
      ? (metric === 'weight' ? kmsWeightForAge[sex].slice(KMS_MAX_AGE) : whoHeightForAge[sex])
      : Math.max(...ages, 0) <= KMS_MAX_AGE
        ? (metric === 'weight' ? kmsWeightForAge[sex] : whoLengthForAge[sex]).slice(0, KMS_MAX_AGE + 1)
        : undefined

  const values = measurements.map((item) => item[metric])
  const kmsValues = whoTable ? whoTable.flat() : []
  const rawMin = Math.min(...values, ...kmsValues)
  const rawMax = Math.max(...values, ...kmsValues)
  const margin = Math.max((rawMax - rawMin) * 0.2, metric === 'weight' ? 0.4 : 1.5)
  // Fixed windows covering the full WHO range (kg / cm) to avoid a crowded axis
  const min = whoTable
    ? toddler
      ? Math.floor(Math.min(...whoTable.map((row) => row[0]))) - (metric === 'weight' ? 1 : 2)
      : metric === 'weight' ? 0 : 40
    : rawMin - margin
  const max = whoTable
    ? toddler
      ? Math.ceil(Math.max(...whoTable.map((row) => row[6]))) + (metric === 'weight' ? 1 : 2)
      : metric === 'weight' ? 18 : 100
    : rawMax + margin
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const yFor = (value: number) => padding.top + ((max - value) / (max - min)) * chartHeight
  // In reference mode, only plot points inside the active age window (book cards don't overlap)
  const displayItems = whoTable ? measurements.filter((_, i) => ages[i] >= windowMin && ages[i] <= windowMax) : measurements
  const points = displayItems.map((item, index) => ({
    x: whoTable
      ? padding.left + ((ageInMonths(profile!.birthDate, item.date) - windowMin) / (windowMax - windowMin)) * chartWidth
      : padding.left + (displayItems.length === 1 ? chartWidth / 2 : (index / (displayItems.length - 1)) * chartWidth),
    y: yFor(item[metric]),
    item,
  }))

  const linePath = points.length ? points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const middleX = (previous.x + point.x) / 2
    return `${path} C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`
  }, '') : ''
  const areaPath = points.length ? `${linePath} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z` : ''
  const gridValues = Array.from({ length: compact ? 3 : 4 }, (_, index) => max - (index / (compact ? 2 : 3)) * (max - min))

  // KMS reference lines, sampled monthly over the active age window.
  // Band index: 0 = -3 SD, 1 = -2 SD, 2 = -1 SD, 3 = Median, 4 = +1 SD, 5 = +2 SD, 6 = +3 SD.
  const kmsPoints = whoTable?.map((band, i) => ({
    month: windowMin + i,
    x: padding.left + (i / (windowMax - windowMin)) * chartWidth,
    ys: band.map((value) => yFor(value)),
  }))
  const kmsLinePoints = (bandIndex: number) => kmsPoints?.map((point) => `${point.x},${point.ys[bandIndex]}`).join(' ')
  const kmsBandPath = kmsPoints
    ? `M ${kmsPoints[0].x} ${kmsPoints[0].ys[1]} ${kmsPoints.map((point) => `L ${point.x} ${point.ys[1]}`).join(' ')} ` +
      [...kmsPoints].reverse().map((point) => `L ${point.x} ${point.ys[4]}`).join(' ') + ' Z'
    : undefined

  // Tap/drag tracking: map the pointer to data coords (zoom-aware), snap to the nearest point by x-distance.
  const { svgRef, zoom, pinching, toDataX, handlers: zoomHandlers } = useChartZoom({
    width, plotLeft: padding.left, plotRight: width - padding.right, resetKey: `${metric}-${profile?.name ?? ''}-${toddler}`,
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
  const tipWidth = 88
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
      aria-label={`${metric} measurement trend`}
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

      {!compact && (
        <g>
          {gridValues.map((value, index) => (
            <text key={value} x={padding.left - 9} y={padding.top + (index / (gridValues.length - 1)) * chartHeight + 3} textAnchor="end" fontSize="8.5" fill="#97a29d">{value.toFixed(1)}</text>
          ))}
        </g>
      )}
      {/* clip on an untransformed wrapper: clip coords stay in viewBox space while content zooms */}
      <g clipPath={`url(#${gradientId}-clip)`}>
      <g transform={`translate(${zoom.tx} 0) scale(${zoom.k} 1)`}>
      {gridValues.map((value, index) => {
        const y = padding.top + (index / (gridValues.length - 1)) * chartHeight
        return (
          <line key={value} x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="#e4ecea" strokeDasharray={index === gridValues.length - 1 ? '0' : '3 5'} vectorEffect="non-scaling-stroke" />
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
          <ZoomText x={kmsPoints[kmsPoints.length - 1].x} y={kmsPoints[kmsPoints.length - 1].ys[1] - 4} k={zoom.k} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_LOW_COLOR}>-2 SD</ZoomText>
          <ZoomText x={kmsPoints[kmsPoints.length - 1].x} y={kmsPoints[kmsPoints.length - 1].ys[4] - 4} k={zoom.k} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_HIGH_COLOR}>+1 SD</ZoomText>
          <ZoomText x={kmsPoints[kmsPoints.length - 1].x} y={kmsPoints[kmsPoints.length - 1].ys[3] - 4} k={zoom.k} textAnchor="end" fontSize="8" fontWeight="700" fill={KMS_MEDIAN_COLOR}>Median</ZoomText>
          <ZoomText x={kmsPoints[0].x} y={kmsPoints[0].ys[1] + 11} k={zoom.k} textAnchor="start" fontSize="8" fontWeight="700" fill={KMS_LOW_COLOR}>-2 SD</ZoomText>
          <ZoomText x={kmsPoints[0].x} y={kmsPoints[0].ys[4] - 4} k={zoom.k} textAnchor="start" fontSize="8" fontWeight="700" fill={KMS_HIGH_COLOR}>+1 SD</ZoomText>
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
            vectorEffect="non-scaling-stroke"
            style={{ transform: `translateX(${active.x}px)`, transition: 'transform 150ms ease-out' }}
          />
          <ellipse
            cx={0}
            cy={0}
            rx={6 / zoom.k}
            ry={6}
            fill="#0f766e"
            opacity="0.18"
            style={{ transform: `translate(${active.x}px, ${active.y}px)`, transition: 'transform 150ms ease-out' }}
          />
          <g style={{ transform: `translate(${active.x}px, ${tipY}px)`, transition: 'transform 150ms ease-out' }}>
            <g transform={`translate(${tipX - active.x} 0) scale(${1 / zoom.k} 1)`}>
              <rect width={tipWidth} height={tipHeight} rx="7" fill="#115e59" />
              <text x={tipWidth / 2} y="13" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff">{formatDate(active.item.date, lang)}</text>
              <text x={tipWidth / 2} y="25" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#99f6e4">{active.item[metric].toFixed(1)} {metric === 'weight' ? 'kg' : 'cm'}</text>
            </g>
          </g>
        </g>
      )}

      {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
      {linePath && <path d={linePath} fill="none" stroke="#0f766e" strokeWidth={compact ? 2.5 : 3} strokeLinecap="round" vectorEffect="non-scaling-stroke" />}

      {points.map((point, index) => (
        <g key={point.item.id}>
          {index === points.length - 1 && <ellipse cx={point.x} cy={point.y} rx={7 / zoom.k} ry={7} fill="#0f766e" opacity="0.14" />}
          <ellipse cx={point.x} cy={point.y} rx={(index === points.length - 1 ? 4 : 3) / zoom.k} ry={index === points.length - 1 ? 4 : 3} fill={index === points.length - 1 ? '#115e59' : '#fff'} stroke="#0f766e" strokeWidth="2" vectorEffect="non-scaling-stroke">
            <title>{`${formatDate(point.item.date, lang)}: ${point.item[metric]} ${metric === 'weight' ? 'kg' : 'cm'}`}</title>
          </ellipse>
          {!whoTable && (compact ? index === 0 || index === points.length - 1 : index % 2 === 0 || index === points.length - 1) && (
            <ZoomText x={point.x} y={height - 8} k={zoom.k} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} fontSize="9" fill="#97a29d">
              {new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(`${point.item.date}T12:00:00`))}
            </ZoomText>
          )}
        </g>
      ))}

      {whoTable && (toddler ? [24, 30, 36, 42, 48, 54, 60] : [0, 6, 12, 18, 24]).map((month) => (
        <ZoomText key={month} x={padding.left + ((month - windowMin) / (windowMax - windowMin)) * chartWidth} y={height - 8} k={zoom.k} textAnchor="middle" fontSize="9" fill="#97a29d">{month}</ZoomText>
      ))}
      </g>
      </g>
      {whoTable && !compact && <text x={width - padding.right + 2} y={height - 19} textAnchor="end" fontSize="8" fill="#b0b8b3">age in months</text>}
    </svg>
  )
}
