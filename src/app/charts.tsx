import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent
} from "react"
import type { Runs } from "./data.ts"
import { states } from "./data.ts"

interface SparklineProps {
  readonly values: readonly number[]
  readonly label: string
}

export function Sparkline({ values, label }: SparklineProps) {
  const width = values.length * 8
  const height = 30
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const first = values[0] ?? 0
  const last = values[values.length - 1] ?? 0
  const summary = `${label}: ${first.toLocaleString("en-US")} to ${
    last.toLocaleString("en-US")
  } over ${values.length} checks`

  return (
    <svg
      className="spark"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={summary}
    >
      <title>{summary}</title>
      {values.map((value, index) => {
        const barHeight = 4 + (value - min) / span * 24
        return (
          <rect
            key={index}
            className={
              index === values.length - 1
                ? "spark__bar spark__bar--active"
                : "spark__bar"
            }
            x={index * 8}
            y={height - barHeight}
            width="5"
            height={barHeight}
            rx="1"
          />
        )
      })}
    </svg>
  )
}

const CHART_WIDTH = 700
const CHART_HEIGHT = 185
const CHART_LEFT = 46
const CHART_BOTTOM = 28
const CHART_TOP = 10
const CHART_X_LABEL_INSET = 7

const formatAxis = (value: number) => {
  if (value === 0) return "0"
  const scaled = Math.abs(value) >= 1_000_000
    ? { value: value / 1_000_000, suffix: "M" }
    : Math.abs(value) >= 1_000
    ? { value: value / 1_000, suffix: "K" }
    : { value, suffix: "" }
  return `${Number(scaled.value.toFixed(2))}${scaled.suffix}`
}

const AXIS_INTERVAL_OPTIONS = [6, 7] as const
const NICE_STEP_FRACTIONS = [1, 2, 2.5, 5] as const

const niceStep = (rawStep: number) => {
  const exponent = Math.floor(Math.log10(rawStep))
  const magnitude = 10 ** exponent
  const fraction = rawStep / magnitude
  const niceFraction = NICE_STEP_FRACTIONS.find(
    (candidate) => fraction <= candidate
  ) ?? 10
  return niceFraction * magnitude
}

interface AxisTicks {
  readonly max: number
  readonly values: readonly number[]
}

const niceAxisTicks = (maxValue: number): AxisTicks => {
  const target = Math.max(maxValue, 1)
  const candidates = AXIS_INTERVAL_OPTIONS.map((intervals) => {
    const step = niceStep(target / intervals)
    const values = Array.from(
      { length: intervals + 1 },
      (_, index) => step * index
    )
    return {
      max: step * intervals,
      values
    }
  })
  const usable = candidates.filter(({ max, values }) =>
    max >= target &&
    new Set(values.map(formatAxis)).size === values.length
  )
  const chosen = usable.reduce(
    (best, candidate) => candidate.max < best.max ? candidate : best,
    usable[0] ?? candidates[0]!
  )
  return chosen
}

const RUN_SERIES = [
  { key: "success", label: "Success", tone: "success" },
  { key: "failed", label: "Failed", tone: "danger" },
  { key: "running", label: "Running", tone: "warning" },
  { key: "queued", label: "Queued", tone: "info" }
] as const

const xTickIndices = (
  bucketCount: number,
  plotWidth: number
): readonly number[] => {
  if (bucketCount <= 0) return []
  const last = bucketCount - 1
  if (last === 0) return [0]
  let step: number
  if (bucketCount <= 8) {
    step = 2
  } else if (bucketCount <= 24) {
    // Five 5-character hour labels need ~290px of plot width; below that,
    // the end-anchored final label crowds 18:00.
    step = plotWidth < 290 ? 8 : 6
  } else {
    step = 7
  }
  const indices: number[] = []
  for (let index = 0; index < last; index += step) {
    // Keep the final label anchored to the plot edge instead of letting a
    // near-edge interval crowd it.
    if (last - index <= step / 2) break
    indices.push(index)
  }
  indices.push(last)
  return indices
}

interface RunsChartProps {
  readonly data: Runs
  readonly rangeLabel: string
  readonly hoveredIndex: number | null
  readonly onHover: (index: number | null) => void
}

export function RunsChart({
  data,
  rangeLabel,
  hoveredIndex,
  onHover
}: RunsChartProps) {
  const summaryId = useId()
  const chartRef = useRef<HTMLDivElement>(null)
  const activePointerId = useRef<number | null>(null)
  const lastScrubIndex = useRef<number | null>(null)
  const startX = useRef(0)
  const startY = useRef(0)
  const horizontalIntent = useRef(false)
  const onHoverRef = useRef(onHover)
  const [pinned, setPinned] = useState(false)
  const [chartSize, setChartSize] = useState({
    width: CHART_WIDTH,
    height: CHART_HEIGHT
  })

  useLayoutEffect(() => {
    const chart = chartRef.current
    if (chart === null) return
    // The shell is sized by its own aspect-ratio, so the 700x185 fallback
    // already matches the first frame. Let the ResizeObserver hand us the
    // measured box instead of forcing a synchronous layout before paint.
    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1]
      if (entry === undefined) return
      const width = Math.max(1, Math.round(entry.contentRect.width))
      const height = Math.max(1, Math.round(entry.contentRect.height))
      setChartSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height }
      )
    })
    observer.observe(chart)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    onHoverRef.current = onHover
  }, [onHover])

  useEffect(() => {
    if (!pinned) return
    const dismissPointerDown = (event: PointerEvent) => {
      const chart = chartRef.current
      if (
        chart !== null &&
        event.target instanceof Node &&
        chart.contains(event.target)
      ) return
      setPinned(false)
      onHoverRef.current(null)
    }
    const dismissEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      setPinned(false)
      onHoverRef.current(null)
    }
    document.addEventListener("pointerdown", dismissPointerDown, true)
    document.addEventListener("keydown", dismissEscape)
    return () => {
      document.removeEventListener("pointerdown", dismissPointerDown, true)
      document.removeEventListener("keydown", dismissEscape)
    }
  }, [pinned])

  const chartWidth = chartSize.width
  const chartHeight = chartSize.height
  const bucketCount = data.hours.length
  const hasBuckets = bucketCount > 0
  const bucketSpan = Math.max(1, bucketCount - 1)
  const maxValue = Math.max(
    ...data.success,
    ...data.failed,
    ...data.running,
    ...data.queued,
    1
  )
  const { max: chartMax, values: yTicks } = niceAxisTicks(maxValue)
  const plotWidth = chartWidth - CHART_LEFT - 8
  const xTicks = xTickIndices(bucketCount, plotWidth)
  const plotHeight = chartHeight - CHART_TOP - CHART_BOTTOM
  const xAt = (index: number) =>
    CHART_LEFT + index * plotWidth / bucketSpan
  const yAt = (value: number) =>
    CHART_TOP + plotHeight * (1 - value / chartMax)
  const linePath = (values: readonly number[]) =>
    values
      .map((value, index) =>
        `${index === 0 ? "M" : "L"}${xAt(index).toFixed(1)} ${
          yAt(value).toFixed(1)
        }`
      )
      .join("")

  const successPath = linePath(data.success)
  const areaPath = hasBuckets
    ? `${successPath}L${
      xAt(bucketCount - 1).toFixed(1)
    } ${yAt(0).toFixed(1)}L${xAt(0).toFixed(1)} ${yAt(0).toFixed(1)}Z`
    : ""
  const hoverIndex =
    hasBuckets &&
      hoveredIndex !== null &&
      hoveredIndex >= 0 &&
      hoveredIndex < bucketCount
      ? hoveredIndex
      : null
  const hover = hoverIndex === null ? null : data.hours[hoverIndex]

  const tooltipWidth = 156
  const tooltipHeight = 96
  const tooltipX = hoverIndex === null
    ? 0
    : Math.min(
      Math.max(xAt(hoverIndex) + 12, 8),
      chartWidth - tooltipWidth - 8
    )
  const tooltipY = 14
  const summary = !hasBuckets
    ? "No time buckets available."
    : hoverIndex === null
    ? "Use the left and right arrow keys to inspect each bucket."
    : `${data.hours[hoverIndex]}: Success ${
      (data.success[hoverIndex] ?? 0).toLocaleString("en-US")
    }, Failed ${(data.failed[hoverIndex] ?? 0).toLocaleString("en-US")}, Running ${
      (data.running[hoverIndex] ?? 0).toLocaleString("en-US")
    }, Queued ${(data.queued[hoverIndex] ?? 0).toLocaleString("en-US")}.`

  const bucketAtClientX = (clientX: number): number => {
    const chart = chartRef.current
    if (chart === null || !hasBuckets) return 0
    const rect = chart.getBoundingClientRect()
    if (rect.width <= 0) return 0
    const step = plotWidth / bucketSpan
    if (step <= 0) return 0
    const x = (clientX - rect.left) * (chartWidth / rect.width)
    return Math.min(
      bucketCount - 1,
      Math.max(0, Math.round((x - CHART_LEFT) / step))
    )
  }

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!hasBuckets || event.pointerType === "mouse") return
    activePointerId.current = event.pointerId
    startX.current = event.clientX
    startY.current = event.clientY
    horizontalIntent.current = false
    lastScrubIndex.current = null
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (activePointerId.current !== event.pointerId) return
    const dx = event.clientX - startX.current
    const dy = event.clientY - startY.current
    if (!horizontalIntent.current) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
        activePointerId.current = null
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
        setPinned(false)
        onHover(null)
        return
      }
      if (Math.abs(dx) < 8) return
      horizontalIntent.current = true
      setPinned(true)
    }
    const index = bucketAtClientX(event.clientX)
    if (lastScrubIndex.current === index) return
    lastScrubIndex.current = index
    onHover(index)
  }

  const endPointerGesture = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (activePointerId.current !== event.pointerId) return
    if (event.type === "pointerup" && !horizontalIntent.current) {
      const index = bucketAtClientX(event.clientX)
      setPinned(true)
      onHover(index)
    } else if (event.type === "pointercancel") {
      setPinned(false)
      onHover(null)
    }
    activePointerId.current = null
    lastScrubIndex.current = null
    horizontalIntent.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleLostPointerCapture = (
    event: ReactPointerEvent<SVGSVGElement>
  ) => {
    if (activePointerId.current !== event.pointerId) return
    activePointerId.current = null
    lastScrubIndex.current = null
  }

  const handlePointerEnter = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && pinned) setPinned(false)
  }

  const handlePointerLeave = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse") {
      setPinned(false)
      onHover(null)
      return
    }
    if (!pinned) onHover(null)
  }

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!hasBuckets) return
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) return
    event.preventDefault()
    const last = bucketCount - 1
    const current = hoverIndex ?? 0
    const next = event.key === "Home"
      ? 0
      : event.key === "End"
      ? last
      : event.key === "ArrowLeft"
      ? Math.max(0, current - 1)
      : Math.min(last, current + 1)
    onHover(next)
  }

  return (
    <>
      <div className="chart-shell" ref={chartRef}>
        <svg
          className="chart"
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          role="img"
          tabIndex={hasBuckets ? 0 : -1}
          aria-label={hasBuckets
            ? `DAG runs over time, ${rangeLabel}. Hover or use arrow keys to inspect each time bucket and its values.`
            : `DAG runs over time, ${rangeLabel}. No time buckets available.`}
          aria-describedby={summaryId}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointerGesture}
          onPointerCancel={endPointerGesture}
          onLostPointerCapture={handleLostPointerCapture}
          onKeyDown={onKeyDown}
        >
          {yTicks.map((value) => (
            <g key={`tick-${value}`}>
              <line
                className="chart__grid"
                x1={CHART_LEFT}
                x2={chartWidth - 8}
                y1={yAt(value)}
                y2={yAt(value)}
              />
              <text
                className="chart__label chart__label--y"
                x={CHART_LEFT - 6}
                y={yAt(value) + 4}
                textAnchor="end"
              >
                {formatAxis(value)}
              </text>
            </g>
          ))}
          {xTicks.map((index) => (
            <text
              key={`x-tick-${index}`}
              className="chart__label chart__label--x"
              x={xAt(index)}
              y={chartHeight - CHART_X_LABEL_INSET}
              textAnchor={index === 0
                ? "start"
                : index === bucketCount - 1
                ? "end"
                : "middle"}
            >
              {data.hours[index]}
            </text>
          ))}
          {hasBuckets ? (
            <>
              <path className="chart__area" d={areaPath} />
              <path className="chart__line chart__line--success" d={successPath} />
              <path className="chart__line chart__line--danger" d={linePath(data.failed)} />
              <path className="chart__line chart__line--warning" d={linePath(data.running)} />
              <path className="chart__line chart__line--info" d={linePath(data.queued)} />
            </>
          ) : null}
          {hoverIndex === null ? null : (
            <>
              <line
                className="chart__hover-line"
                x1={xAt(hoverIndex)}
                x2={xAt(hoverIndex)}
                y1={CHART_TOP}
                y2={chartHeight - CHART_BOTTOM}
              />
              {RUN_SERIES.map(({ key, tone }) => (
                <circle
                  key={`dot-${key}`}
                  className="chart__hover-dot"
                  data-tone={tone}
                  cx={xAt(hoverIndex)}
                  cy={yAt(data[key][hoverIndex] ?? 0)}
                  r="4.5"
                />
              ))}
              <g
                className="chart__tooltip"
                transform={`translate(${tooltipX} ${tooltipY})`}
              >
                <rect
                  className="chart__tooltip-box"
                  width={tooltipWidth}
                  height={tooltipHeight}
                  rx="8"
                />
                <text className="chart__tooltip-title" x="12" y="20">
                  {hover ?? ""}
                </text>
                {RUN_SERIES.map(({ key, label, tone }, index) => {
                  const rowY = 38 + index * 15
                  return (
                    <g key={`tip-row-${key}`}>
                      <circle
                        className="chart__tooltip-dot"
                        data-tone={tone}
                        cx={17}
                        cy={rowY - 3}
                        r={3.5}
                        aria-hidden="true"
                      />
                      <text
                        className="chart__tooltip-label"
                        x={26}
                        y={rowY}
                      >
                        {label}
                      </text>
                      <text
                        className="chart__tooltip-value"
                        x={tooltipWidth - 12}
                        y={rowY}
                        textAnchor="end"
                      >
                        {(data[key][hoverIndex] ?? 0).toLocaleString("en-US")}
                      </text>
                    </g>
                  )
                })}
              </g>
            </>
          )}
          {hasBuckets ? data.hours.map((_, index) => (
            <rect
              key={`hit-${index}`}
              className="chart__hit"
              x={CHART_LEFT + index * plotWidth / bucketCount}
              y={CHART_TOP}
              width={plotWidth / bucketCount}
              height={plotHeight}
              onPointerEnter={() => onHover(index)}
            />
          )) : null}
        </svg>
      </div>
      <p id={summaryId} className="sr-only" aria-live="polite">{summary}</p>
    </>
  )
}

export interface StateDonutProps {
  readonly onSelectState?: (label: string) => void
}

export function StateDonut({ onSelectState }: StateDonutProps = {}) {
  const total = states.reduce((sum, slice) => sum + slice.count, 0)
  const hasValues = total > 0
  const shareOf = (count: number): number => total === 0 ? 0 : count / total
  const radius = 70
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="donut">
      <svg
        className="donut__chart"
        width="180"
        height="180"
        viewBox="0 0 180 180"
        role="img"
        aria-label={`DAGs by state: ${total.toLocaleString("en-US")} total`}
      >
        {hasValues
          ? states.map((slice) => {
            const length = shareOf(slice.count) * circumference
            const dash = `${length} ${circumference - length}`
            const arc = (
              <circle
                key={slice.label}
                className="donut__arc"
                data-tone={slice.tone}
                r={radius}
                cx="90"
                cy="90"
                fill="none"
                strokeWidth="22"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                transform="rotate(-90 90 90)"
              />
            )
            offset += length
            return arc
          })
          : null}
        <text
          className="donut__total"
          x="90"
          y="92"
          textAnchor="middle"
        >
          {total.toLocaleString("en-US")}
        </text>
        <text
          className="donut__caption"
          x="90"
          y="110"
          textAnchor="middle"
        >
          DAGs
        </text>
      </svg>
      <ul className="donut__legend">
        {states.map((slice) => (
          <li key={slice.label} className="donut__item">
            {onSelectState ? (
              <button
                type="button"
                className="donut__action"
                onClick={() => onSelectState(slice.label)}
              >
                <span
                  className="donut__dot"
                  data-tone={slice.tone}
                  aria-hidden="true"
                />
                <span className="sr-only">Filter DAGs by </span>
                <span className="donut__name">{slice.label}</span>
                <span className="donut__count">
                  {slice.count.toLocaleString("en-US")}
                </span>
                <em className="donut__share">
                  {(shareOf(slice.count) * 100).toFixed(1)}%
                </em>
              </button>
            ) : (
              <>
                <span className="donut__dot" data-tone={slice.tone} />
                <span className="donut__name">{slice.label}</span>
                <span className="donut__count">
                  {slice.count.toLocaleString("en-US")}
                </span>
                <em className="donut__share">
                  {(shareOf(slice.count) * 100).toFixed(1)}%
                </em>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
