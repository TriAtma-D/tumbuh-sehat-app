// Horizontal pinch-zoom + drag-pan for the chart SVGs, shared by GrowthChart and
// WeightForHeightChart. Zoom state is { k: x-scale, tx: x-translate } in viewBox units,
// applied as `translate(tx 0) scale(k 1)` on a <g> around the plotted content. Y is untouched.
// Gestures: two-finger pinch zooms around the pinch midpoint; one-finger drag pans when
// zoomed (tooltip scrub stays the behavior at k=1); double-tap/double-click resets.
import { useCallback, useEffect, useRef, useState, type ReactNode, type SVGProps } from 'react'

const MAX_K = 8 // 36-month window / 8 ≈ 4.5 months visible at deepest zoom

interface ZoomState { k: number; tx: number }

export function useChartZoom(opts: { width: number; plotLeft: number; plotRight: number; resetKey?: unknown }) {
  const { width, plotLeft, plotRight, resetKey } = opts
  const svgRef = useRef<SVGSVGElement>(null)
  const [zoom, setZoom] = useState<ZoomState>({ k: 1, tx: 0 })
  const [pinching, setPinching] = useState(false)
  const pointers = useRef(new Map<number, number>()) // pointerId -> x in viewBox units
  const pinch0 = useRef<{ k: number; tx: number; mid: number; dist: number } | null>(null)
  const pan0 = useRef<{ x: number; tx: number } | null>(null)

  const clamp = useCallback((k: number, tx: number): ZoomState => {
    if (k <= 1) return { k: 1, tx: 0 }
    // keep the plot edges from dragging past their resting positions
    const txMin = (1 - k) * plotRight
    const txMax = (1 - k) * plotLeft
    return { k, tx: Math.min(txMax, Math.max(txMin, tx)) }
  }, [plotLeft, plotRight])

  useEffect(() => { setZoom({ k: 1, tx: 0 }) }, [resetKey]) // new metric/baby: start unzoomed

  const toSvgX = (clientX: number) => {
    const rect = svgRef.current!.getBoundingClientRect()
    return ((clientX - rect.left) / rect.width) * width
  }

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, toSvgX(event.clientX))
    const points = [...pointers.current.values()]
    if (points.length >= 2) {
      pinch0.current = { k: zoom.k, tx: zoom.tx, mid: (points[0] + points[1]) / 2, dist: Math.abs(points[0] - points[1]) }
      pan0.current = null
      setPinching(true)
    } else {
      pan0.current = { x: points[0], tx: zoom.tx }
    }
  }

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(event.pointerId)) return
    const x = toSvgX(event.clientX)
    pointers.current.set(event.pointerId, x)
    if (pinch0.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()]
      const mid = (a + b) / 2
      const dist = Math.abs(a - b)
      const start = pinch0.current
      if (dist > 0 && start.dist > 0) {
        const k = Math.min(MAX_K, Math.max(1, start.k * (dist / start.dist)))
        // keep the data under the pinch midpoint stationary: tx = mid - (mid0 - tx0) * (k / k0)
        setZoom(clamp(k, mid - (start.mid - start.tx) * (k / start.k)))
      }
    } else if (pan0.current && event.buttons > 0 && zoom.k > 1) {
      setZoom(clamp(zoom.k, pan0.current.tx + (x - pan0.current.x)))
    }
  }

  const onPointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) {
      pinch0.current = null
      setPinching(false)
    }
    const remaining = [...pointers.current.values()]
    pan0.current = remaining.length === 1 ? { x: remaining[0], tx: zoom.tx } : null
  }

  const onDoubleClick = () => setZoom({ k: 1, tx: 0 })

  return {
    svgRef,
    zoom,
    pinching,
    /** map a client x to data-space x (undo the zoom transform) — for tooltip picking */
    toDataX: (clientX: number) => (toSvgX(clientX) - zoom.tx) / zoom.k,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onDoubleClick },
  }
}

// Text inside the zoomed <g> would stretch with scale(k 1); counter-scale it in place.
export function ZoomText({ x, y, k, children, ...textProps }: { x: number; y: number; k: number; children: ReactNode } & SVGProps<SVGTextElement>) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <text transform={`scale(${1 / k} 1)`} {...textProps}>{children}</text>
    </g>
  )
}
