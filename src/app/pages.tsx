import { useEffect, useRef, useState, type Dispatch, type ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from "@ui-sdk/react/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel
} from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue
} from "@ui-sdk/react/meter"
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement
} from "@ui-sdk/react/number-input"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@ui-sdk/react/tooltip"
import { Glyph, SelectControl, ToggleButton } from "./ui.tsx"
import { RunsChart, Sparkline, StateDonut } from "./charts.tsx"
import {
  allDags,
  changes,
  dagOptions,
  deployments,
  deploymentsHealthy,
  deploymentsTotal,
  envOptions,
  failedDags,
  failedTotal,
  healthChecks,
  incidents,
  integrations,
  kpisForRange,
  rangeOptions,
  recentRuns,
  runsByRange,
  slaMisses,
  states,
  topDags,
  users,
  watchedDags
} from "./data.ts"
import type { Deployment } from "./data.ts"
import type {
  DashboardAction,
  DashboardState
} from "./state.ts"

interface PageProps {
  readonly state: DashboardState
  readonly dispatch: Dispatch<DashboardAction>
}

const refreshGlyph = "M21 12a9 9 0 11-2.64-6.36M21 3v6h-6"
const arrowGlyph = "M7 17L17 7M9 7h8v8"

const cardIcons: Record<string, string> = {
  "Deployments health": "M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4",
  "DAG runs over time": "M4 19V5M4 19h16M7 15l3-3 3 2 4-6",
  "DAGs by state": "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
  "Top active DAGs": "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  "Recent failed DAGs": "M12 3L2 20h20zM12 10v4M12 17v1",
  "Deployment status": "M4 5h16v14H4zM4 10h16M9 10v9",
  "Deployment inventory": "M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4",
  "DAG inventory": "M6 4a2 2 0 100 4 2 2 0 000-4zM18 16a2 2 0 100 4 2 2 0 000-4zM6 8v5a3 3 0 003 3h7",
  "Recent runs": "M12 3a9 9 0 100 18 9 9 0 000-18zM10 8l6 4-6 4z",
  "SLA misses": "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
  "Incident queue": "M12 3L2 20h20zM12 10v4M12 17v1",
  "Recent changes": "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
  "Component health": "M3 12h4l3-7 4 14 3-7h4",
  "Watched DAGs": "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z",
  "Current defaults": "M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3",
  "Connected tools": "M10 13a5 5 0 007 0l2-2a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-2 2a5 5 0 007 7l1-1",
  "Access list": "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0"
}


const metricIcons: Record<string, string> = {
  Deployments: "M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4",
  "Visible now": "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z",
  DAGs: "M6 4a2 2 0 100 4 2 2 0 000-4zM18 16a2 2 0 100 4 2 2 0 000-4zM6 8v5a3 3 0 003 3h7",
  Degraded: "M12 3L2 20h20zM12 10v4M12 17v1",
  "Total DAGs": "M6 4a2 2 0 100 4 2 2 0 000-4zM18 16a2 2 0 100 4 2 2 0 000-4zM6 8v5a3 3 0 003 3h7",
  Failed: "M12 3L2 20h20zM12 10v4M12 17v1",
  Paused: "M9 5v14M15 5v14",
  "Runs (24h)": "M12 3a9 9 0 100 18 9 9 0 000-18zM10 8l6 4-6 4z",
  Retried: "M21 12a9 9 0 11-2.64-6.36M21 3v6h-6",
  "Open alerts": "M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4",
  "High severity": "M12 3L2 20h20zM12 10v4M12 17v1",
  Acknowledged: "M20 6L9 17l-5-5",
  "Open incidents": "M12 3L2 20h20zM12 10v4M12 17v1",
  Resolved: "M20 6L9 17l-5-5",
  "SEV-1": "M12 3L2 20h20zM12 10v4M12 17v1",
  Changes: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
  Deploys: "M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4",
  Config: "M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3",
  Access: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0",
  Healthy: "M20 6L9 17l-5-5",
  "Checks run": "M3 12h4l3-7 4 14 3-7h4",
  Users: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0",
  Admins: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0",
  Operators: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
  Viewers: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z"
}

function CardTitle({ title }: { readonly title: string }) {
  return (
    <h2 className="card__title">
      <svg className="card__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d={cardIcons[title] ?? "M12 3v18M3 12h18"} />
      </svg>
      {title}
    </h2>
  )
}

function Metric({
  label,
  value,
  note,
  tone,
  spark,
  onClick,
  actionLabel
}: {
  readonly label: string
  readonly value: string
  readonly note: string
  readonly tone?: "up" | "dn" | undefined
  readonly spark?: readonly number[]
  readonly onClick?: () => void
  readonly actionLabel?: string
}) {
  const iconPath = metricIcons[label]
  const content = (
    <>
      <span className="kpi__label">
        {iconPath === undefined ? null : (
          <svg className="kpi__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d={iconPath} />
          </svg>
        )}
        {label}
      </span>
      <span className="kpi__row">
        <span className="kpi__numbers">
          <span className="kpi__value">{value}</span>
          <span className="kpi__delta" data-tone={tone}>{note}</span>
        </span>
        {spark === undefined
          ? <span className="spark-empty" />
          : <Sparkline values={spark} label={`${label} trend`} />}
      </span>
      {actionLabel === undefined ? null : (
        <span className="sr-only">{actionLabel}</span>
      )}
    </>
  )

  return onClick === undefined ? (
    <article className="card kpi">
      {content}
    </article>
  ) : (
    <button type="button" className="card kpi kpi--action" onClick={onClick}>
      {content}
    </button>
  )
}

function StateLabel({ state }: { readonly state: string }) {
  return <span className="state" data-state={state.toLowerCase()}>{state}</span>
}

function Severity({ severity }: { readonly severity: string }) {
  return (
    <span className="severity" data-severity={severity.toLowerCase()}>
      {severity}
    </span>
  )
}

function Empty({ text }: { readonly text: string }) {
  return <p className="empty">{text}</p>
}

function MiniLogo({ name }: { readonly name: string }) {
  const suffix = name.split("-").at(-1) ?? name
  return (
    <span className="deployment__logo" aria-hidden="true">
      {suffix.slice(0, 2).toUpperCase()}
    </span>
  )
}

function Intro({
  title,
  body,
  actions
}: {
  readonly title: string
  readonly body: string
  readonly actions?: ReactNode
}) {
  return (
    <div className="page-intro">
      <div className="page-intro__copy">
        <h2 className="page-intro__title" id="page-title" tabIndex={-1}>
          {title}
        </h2>
        <p className="page-intro__body">{body}</p>
      </div>
      {actions === undefined ? null : (
        <div className="page-intro__actions">{actions}</div>
      )}
    </div>
  )
}

function SelectFilter({
  label,
  value,
  allLabel,
  options,
  onChange
}: {
  readonly label: string
  readonly value: string
  readonly allLabel: string
  readonly options: readonly string[]
  readonly onChange: (value: string) => void
}) {
  return (
    <SelectControl
      label={label}
      value={value}
      items={[
        { value: "", label: allLabel },
        ...options.map((option) => ({ value: option, label: option }))
      ]}
      onChange={onChange}
    />
  )
}

const statusOf = (dag: (typeof allDags)[number], state: DashboardState) =>
  state.pausedDags.includes(dag.name) ? "Paused" : dag.state

const runStateOf = (
  run: (typeof recentRuns)[number],
  state: DashboardState
) => state.retriedRuns.includes(run.id) ? "Queued" : run.state

function OverviewPage({ state, dispatch }: PageProps) {
  const selectedRuns = runsByRange[state.range] ?? runsByRange["24h"]!
  const rangeLabel = rangeOptions.find((option) =>
    option.value === state.range
  )?.label ?? "Last 24 hours"
  const fleet = [...state.addedDeployments, ...deployments]
  const fleetTotal = deploymentsTotal + state.addedDeployments.length
  const fleetHealthy = deploymentsHealthy + state.addedDeployments
    .filter((deployment) => deployment.status === "Healthy").length
  const visibleDeployments = fleet.filter((deployment) =>
    (state.env === "" || deployment.env === state.env) &&
    (state.deployment === "" || deployment.name === state.deployment)
  )
  const visibleTopDags = topDags.filter((entry) =>
    (state.deployment === "" || entry.dep === state.deployment) &&
    (state.dag === "" || entry.dag === state.dag)
  )
  const visibleFailed = failedDags.filter((entry) =>
    (state.deployment === "" || entry.dep === state.deployment) &&
    (state.dag === "" || entry.dag === state.dag)
  )
  const deploymentFiltered = state.env !== "" || state.deployment !== ""
  const dagFiltered = state.deployment !== "" || state.dag !== ""
  const overviewKpiActions: Record<string, { readonly onClick: () => void; readonly actionLabel: string }> = {
    Deployments: {
      onClick: () => {
        dispatch({ type: "changedEnv", env: "" })
        dispatch({ type: "changedPage", page: "deployments" })
      },
      actionLabel: "Open Deployments"
    },
    "Total DAGs": {
      onClick: () => {
        dispatch({ type: "changedDagStatus", status: "" })
        dispatch({ type: "changedPage", page: "dags" })
      },
      actionLabel: "Open DAGs"
    },
    "DAG run success rate": {
      onClick: () => {
        dispatch({ type: "changedPage", page: "runs" })
        dispatch({ type: "changedRunState", state: "Success" })
      },
      actionLabel: "Open Runs filtered to successful runs"
    },
    "Failed runs": {
      onClick: () => {
        dispatch({ type: "changedPage", page: "runs" })
        dispatch({ type: "changedRunState", state: "Failed" })
      },
      actionLabel: "Open Runs filtered to failed runs"
    },
    "SLA misses": {
      onClick: () => dispatch({ type: "changedPage", page: "sla" }),
      actionLabel: "Open SLA alerts"
    }
  }

  return (
    <div className="page">
      <section className="filterbar" aria-label="Overview filters">
        <SelectControl
          label="Time range"
          value={state.range}
          items={rangeOptions}
          onChange={(range) => dispatch({ type: "changedRange", range })}
          icon="M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v14H4V6a1 1 0 011-1z"
        />
        <SelectControl
          label="Deployment"
          value={state.deployment}
          items={[
            { value: "", label: `All deployments (${fleetTotal})` },
            ...fleet.map((deployment) => ({
              value: deployment.name,
              label: deployment.name
            }))
          ]}
          onChange={(deployment) =>
            dispatch({ type: "changedDeployment", deployment })}
          icon="M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4"
        />
        <SelectControl
          label="DAGs"
          value={state.dag}
          items={[
            { value: "", label: "All DAGs" },
            ...dagOptions.map((dag) => ({ value: dag, label: dag }))
          ]}
          onChange={(dag) => dispatch({ type: "changedDag", dag })}
          icon="M6 4a2 2 0 100 4 2 2 0 000-4zM18 16a2 2 0 100 4 2 2 0 000-4zM6 8v5a3 3 0 003 3h7"
        />
        <SelectControl
          label="Environment"
          value={state.env}
          items={[
            { value: "", label: "All environments" },
            ...envOptions.map((env) => ({ value: env, label: env }))
          ]}
          onChange={(env) => dispatch({ type: "changedEnv", env })}
          icon="M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18"
        />
        <div className="live">
          <span className="live__dot" aria-hidden="true" />
          <span className="live__updated">
            Updated {state.lastUpdated}
          </span>
          <ToggleButton
            pressed={state.autoRefresh}
            onPressedChange={(autoRefresh) =>
              dispatch({ type: "toggledAutoRefresh", autoRefresh })}
            className="button button--toggle button--compact"
          >
            <span className="toggle__dot" aria-hidden="true" />
            Auto refresh
          </ToggleButton>
          <span className="live__refresh">
            <Tooltip delay={200}>
              <TooltipTrigger
                className="button button--ghost button--icon"
                aria-label="Refresh now"
                aria-busy={state.refreshing}
                onClick={() => dispatch({ type: "pressedRefresh" })}
              >
                <span
                  className={
                    state.refreshing
                      ? "refresh-icon is-spinning"
                      : "refresh-icon"
                  }
                >
                  <Glyph path={refreshGlyph} />
                </span>
              </TooltipTrigger>
              <TooltipContent className="tip" side="bottom" align="end" sideOffset={6}>
                Refresh data
              </TooltipContent>
            </Tooltip>
            {state.refreshing ? (
              <span className="sr-only" role="status">Refreshing data</span>
            ) : null}
            <Button
              className="button button--ghost button--icon"
              aria-label={state.theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"}
              onClick={() => dispatch({ type: "toggledTheme" })}
            >
              <Glyph
                path={state.theme === "dark"
                  ? "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4M12 8a4 4 0 100 8 4 4 0 000-8z"
                  : "M21 12.8A8.5 8.5 0 1111.2 3a6.6 6.6 0 009.8 9.8z"}
              />
            </Button>
          </span>
        </div>
      </section>

      <section className="kpis" aria-label="Key performance indicators">
        {kpisForRange(state.range).map((kpi) => {
          const action = overviewKpiActions[kpi.label]
          return (
            <Metric
              key={kpi.label}
              label={kpi.label}
              value={kpi.label === "Deployments" ? String(fleetTotal) : kpi.value}
              note={kpi.label === "Deployments" ? `${fleetHealthy} healthy` : kpi.note}
              tone={kpi.tone}
              spark={kpi.label === "Deployments"
                ? [...kpi.spark.slice(0, -1), fleetTotal]
                : kpi.spark}
              onClick={action?.onClick}
              actionLabel={action?.actionLabel}
            />
          )
        })}
      </section>

      <section className="deployment-section">
        <header className="card__header deployment-section__header">
          <CardTitle title="Deployments health" />
          <span className="tag">
            {visibleDeployments.length} of {fleetTotal}
          </span>
          <Button
            className="card__link"
            onClick={() => dispatch({ type: "changedPage", page: "deployments" })}
          >
            View all deployments →
          </Button>
        </header>
        {visibleDeployments.length === 0
          ? (
            <div className="deployment-section__empty">
              <Empty text={deploymentFiltered
                ? "No deployments match these filters"
                : "No deployments yet"} />
            </div>
          )
          : (
            <div className="deployments">
              {visibleDeployments.map((deployment) => (
                <button
                  key={deployment.name}
                  type="button"
                  className="kpi kpi--action deployment"
                  onClick={() =>
                    dispatch({
                      type: "openedDeployment",
                      deployment: deployment.name
                    })}
                >
                  <span className="kpi__label deployment__label">
                    <span className="deployment__name" title={deployment.name}>
                      {deployment.name}
                    </span>
                    <span
                      className="status deployment__status"
                      data-status={deployment.status.toLowerCase()}
                    >
                      {deployment.status}
                    </span>
                  </span>
                  <span className="kpi__row">
                    <span className="kpi__numbers">
                      <span className="kpi__value">
                        {deployment.dags.toLocaleString("en-US")}
                      </span>
                      <span className="kpi__delta">DAGs</span>
                    </span>
                    <span aria-hidden="true">
                      <Sparkline
                        values={deployment.spark}
                        label={`${deployment.name} DAG trend`}
                      />
                    </span>
                  </span>
                  <span className="sr-only">Open DAGs</span>
                </button>
              ))}
            </div>
          )}
      </section>

      <section className="charts">
        <article className="card chart-card">
          <header className="chart-card__header">
            <p className="chart__numbers">
              <span className="chart__total">
                {selectedRuns.total.toLocaleString("en-US")}
              </span>
              <span className="chart__unit">runs</span>
              <span className="kpi__delta" data-tone="up">
                {selectedRuns.delta}
              </span>
            </p>
            <div className="chart-card__meta">
              <CardTitle title="DAG runs over time" />
              <div className="legend">
                <span className="legend__item">
                  <span className="legend__swatch" data-tone="success" />
                  Success
                </span>
                <span className="legend__item">
                  <span className="legend__swatch" data-tone="danger" />
                  Failed
                </span>
                <span className="legend__item">
                  <span className="legend__swatch" data-tone="warning" />
                  Running
                </span>
                <span className="legend__item">
                  <span className="legend__swatch" data-tone="info" />
                  Queued
                </span>
              </div>
            </div>
          </header>
          <RunsChart
            data={selectedRuns}
            rangeLabel={rangeLabel}
            hoveredIndex={state.hoveredPoint}
            onHover={(index) => dispatch({ type: "hoveredPoint", index })}
          />
        </article>
        <article className="card chart-card">
          <header className="card__header">
            <CardTitle title="DAGs by state" />
            <span className="tag">
              {states.reduce((sum, slice) => sum + slice.count, 0).toLocaleString("en-US")} DAGs
            </span>
          </header>
          <StateDonut
            onSelectState={(status) => {
              dispatch({ type: "changedPage", page: "dags" })
              dispatch({ type: "changedDagStatus", status })
            }}
          />
        </article>
      </section>

      <section className="bottom">
        <article className="card">
          <header className="card__header">
            <CardTitle title="Top active DAGs" />
            <span className="tag">by run count (24h)</span>
          </header>
          {visibleTopDags.length === 0
            ? <Empty text={dagFiltered
              ? "No DAGs match these filters"
              : "No DAGs yet"} />
            : (
              <div
                  className="table-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label="Top active DAGs"
                >
                <table className="table">
                  <caption className="sr-only">Top active DAGs by run count</caption>
                  <thead>
                    <tr>
                      <th scope="col">DAG (Deployment)</th>
                      <th scope="col" className="r">Runs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTopDags.map((entry) => (
                      <tr key={`${entry.dag}-${entry.dep}`}>
                        <th scope="row">
                          <span className="table__dag">
                            <MiniLogo name={entry.dep} />
                            <span>
                              <button
                                type="button"
                                className="table-link"
                                aria-label={`View runs for ${entry.dag}`}
                                onClick={() =>
                                  dispatch({ type: "openedDag", dag: entry.dag })}
                              >
                                {entry.dag}
                              </button>
                              <span className="muted"> ({entry.dep})</span>
                            </span>
                          </span>
                        </th>
                        <td className="r">
                          {entry.runs.toLocaleString("en-US")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          <div className="card__footer">
            <Button
              className="card__link"
              onClick={() => dispatch({ type: "changedPage", page: "dags" })}
            >
              View all DAGs →
            </Button>
          </div>
        </article>

        <article className="card">
          <header className="card__header">
            <CardTitle title="Recent failed DAGs" />
            <span className="tag">
              {visibleFailed.length} of {failedTotal} runs
            </span>
          </header>
          {visibleFailed.length === 0
            ? <Empty text={dagFiltered
              ? "No failures match these filters"
              : "No failures yet"} />
            : (
              <div className="failures">
                {visibleFailed.map((entry) => (
                  <div key={`${entry.dag}-${entry.at}`} className="failure">
                    <span className="failure__mark" aria-hidden="true">!</span>
                    <div className="failure__copy">
                      <p className="failure__name">
                        <span className="table__dag">
                          <MiniLogo name={entry.dep} />
                          <span>
                            <button
                              type="button"
                              className="table-link"
                              aria-label={`Open ${entry.dag}`}
                              onClick={() =>
                                dispatch({ type: "openedDag", dag: entry.dag })}
                            >
                              {entry.dag}
                            </button>
                            <span className="muted"> ({entry.dep})</span>
                          </span>
                        </span>
                      </p>
                      <p className="failure__meta">
                        {entry.at} · {entry.message}
                      </p>
                    </div>
                    <Button
                      className="failure__link"
                      aria-label={`Open ${entry.dag}`}
                      onClick={() =>
                        dispatch({ type: "openedDag", dag: entry.dag })}
                    >
                      <Glyph path={arrowGlyph} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          <div className="card__footer">
            <Button
              className="card__link"
              onClick={() => dispatch({ type: "changedPage", page: "runs" })}
            >
              View all runs →
            </Button>
          </div>
        </article>

        <article className="card">
          <header className="card__header">
            <CardTitle title="Deployment status" />
            <span className="tag">
              {visibleDeployments.length} of {fleetTotal}
            </span>
          </header>
          {visibleDeployments.length === 0
            ? <Empty text={deploymentFiltered
              ? "No deployments match these filters"
              : "No deployments yet"} />
            : (
              <div
                  className="table-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label="Deployment status"
                >
                <table className="table">
                  <caption className="sr-only">Deployment status across all deployments</caption>
                  <thead>
                    <tr>
                      <th scope="col">Deployment</th>
                      <th scope="col">Env</th>
                      <th scope="col" className="r">DAGs</th>
                      <th scope="col">Health</th>
                      <th scope="col" className="r">Last check</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleDeployments.map((deployment) => (
                      <tr key={deployment.name}>
                        <th scope="row">
                          <button
                            type="button"
                            className="table-link"
                            aria-label={`Open DAGs for ${deployment.name}`}
                            onClick={() =>
                              dispatch({
                                type: "openedDeployment",
                                deployment: deployment.name
                              })}
                          >
                            {deployment.name}
                          </button>
                        </th>
                        <td><span className="env">{deployment.env}</span></td>
                        <td className="r">
                          {deployment.dags.toLocaleString("en-US")}
                        </td>
                        <td>
                          <span
                            className="status"
                            data-status={deployment.status.toLowerCase()}
                          >
                            {deployment.status}
                          </span>
                        </td>
                        <td className="r">{deployment.lastCheck}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          <div className="card__footer">
            <Button
              className="card__link"
              onClick={() =>
                dispatch({ type: "changedPage", page: "deployments" })}
            >
              View all deployments →
            </Button>
          </div>
        </article>
      </section>
    </div>
  )
}

function AddDeploymentDialog({ state, dispatch }: PageProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [env, setEnv] = useState("Prod")
  const [dags, setDags] = useState<number | null>(0)
  const [error, setError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const fleet = [...state.addedDeployments, ...deployments]

  useEffect(() => {
    if (error !== null) nameRef.current?.focus()
  }, [error])

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setName("")
      setEnv("Prod")
      setDags(0)
      setError(null)
    }
    setOpen(next)
  }

  const submit = () => {
    const value = name.trim()
    if (value === "") {
      setError("Enter a deployment name")
      return
    }
    if (value.length < 3 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
      setError("Use lowercase letters, numbers, and hyphens")
      return
    }
    if (fleet.some((deployment) => deployment.name === value)) {
      setError("That deployment already exists")
      return
    }
    const count = Math.max(0, Math.trunc(dags ?? 0))
    const deployment: Deployment = {
      name: value,
      env,
      status: "Healthy",
      dags: count,
      lastCheck: "now",
      spark: Array.from({ length: 6 }, (_, index) =>
        Math.round(count * (0.72 + index * 0.056))
      )
    }
    dispatch({ type: "addedDeployment", deployment })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="button button--primary">
        <Glyph path="M12 5v14M5 12h14" />
        Add deployment
      </DialogTrigger>
      <DialogBackdrop className="dialog-backdrop" />
      <DialogContent className="dialog" initialFocus=".dialog input">
        <header className="dialog__header">
          <div>
            <DialogTitle className="dialog__title">
              Add deployment
            </DialogTitle>
            <DialogDescription className="dialog__copy">
              Register a connected Airflow instance. It becomes available now.
            </DialogDescription>
          </div>
          <DialogClose className="dialog__close" aria-label="Close dialog">
            ×
          </DialogClose>
        </header>
        <form
          className="dialog__form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <Field name="deployment-name" invalid={error !== null}>
            <FieldLabel className="field__label">Deployment name</FieldLabel>
            <Input
              ref={nameRef}
              className="input"
              value={name}
              placeholder="airflow-analytics"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              required
              aria-invalid={error !== null}
              onValueChange={(value) => {
                setName(value)
                setError(null)
              }}
            />
            {error === null ? (
              <FieldDescription className="field__hint">
                Matches the identifier, e.g. airflow-analytics.
              </FieldDescription>
            ) : (
              <FieldError className="field__error" role="alert">
                {error}
              </FieldError>
            )}
          </Field>
          <Field name="deployment-env">
            <FieldLabel className="field__label">Environment</FieldLabel>
            <SelectControl
              label="Environment"
              value={env}
              items={envOptions.map((option) => ({
                value: option,
                label: option
              }))}
              onChange={setEnv}
              block
            />
          </Field>
          <Field name="deployment-dags">
            <FieldLabel className="field__label">Initial DAGs</FieldLabel>
            <NumberInput
              value={dags}
              min={0}
              max={100000}
              onValueChange={setDags}
            >
              <NumberInputGroup className="number-field">
                <NumberInputDecrement
                  className="number-field__button"
                  aria-label="Decrease initial DAGs"
                >
                  −
                </NumberInputDecrement>
                <NumberInputControl className="input" enterKeyHint="done" />
                <NumberInputIncrement
                  className="number-field__button"
                  aria-label="Increase initial DAGs"
                >
                  +
                </NumberInputIncrement>
              </NumberInputGroup>
            </NumberInput>
          </Field>
          <div className="dialog__actions">
            <DialogClose className="button button--ghost">Cancel</DialogClose>
            <Button type="submit" className="button button--primary">
              Add deployment
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeploymentsPage({ state, dispatch }: PageProps) {
  const fleet = [...state.addedDeployments, ...deployments]
  const fleetTotal = deploymentsTotal + state.addedDeployments.length
  const fleetHealthy = deploymentsHealthy + state.addedDeployments
    .filter((deployment) => deployment.status === "Healthy").length
  const visible = fleet.filter((deployment) =>
    state.env === "" || deployment.env === state.env
  )
  const healthy = visible.filter((deployment) =>
    deployment.status === "Healthy"
  ).length
  const degraded = visible.length - healthy
  const dags = visible.reduce((sum, deployment) => sum + deployment.dags, 0)

  return (
    <div className="page">
      <Intro
        title="Deployments"
        body="Health and load across every connected Airflow deployment."
        actions={
          <>
            <SelectFilter
              label="Environment"
              value={state.env}
              allLabel="All environments"
              options={envOptions}
              onChange={(env) => dispatch({ type: "changedEnv", env })}
            />
            <AddDeploymentDialog state={state} dispatch={dispatch} />
          </>
        }
      />
      <div className="metric-row">
        <Metric
          label="Deployments"
          value={String(fleetTotal)}
          note={`${fleetHealthy} healthy`}
          tone="up"
        />
        <Metric label="Visible now" value={String(visible.length)} note="after filters" />
        <Metric label="DAGs" value={dags.toLocaleString("en-US")} note="in visible deployments" />
        <Metric
          label="Degraded"
          value={String(degraded)}
          note={fleetTotal === 0
            ? "no deployments"
            : visible.length === 0
            ? "none visible"
            : degraded === 0
            ? "all clear"
            : "needs attention"}
          tone={degraded === 0 ? "up" : "dn"}
        />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="Deployment inventory" />
          <span className="tag">{visible.length} shown</span>
        </header>
        {visible.length === 0
          ? <Empty text={state.env === ""
            ? "No deployments yet"
            : "No deployments match these filters"} />
          : (
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="Deployment inventory"
            >
              <table className="table">
                <caption className="sr-only">Deployment inventory</caption>
                <thead>
                  <tr>
                    <th scope="col">Deployment</th>
                    <th scope="col">Env</th>
                    <th scope="col" className="r">DAGs</th>
                    <th scope="col">Health</th>
                    <th scope="col" className="r">Last check</th>
                    <th scope="col" className="r">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((deployment) => (
                    <tr key={deployment.name}>
                      <th scope="row">{deployment.name}</th>
                      <td><span className="env">{deployment.env}</span></td>
                      <td className="r">
                        {deployment.dags.toLocaleString("en-US")}
                      </td>
                      <td>
                        <span
                          className="status"
                          data-status={deployment.status.toLowerCase()}
                        >
                          {deployment.status}
                        </span>
                      </td>
                      <td className="r">{deployment.lastCheck}</td>
                      <td className="r">
                        <Button
                          className="button button--ghost button--compact"
                          aria-label={`View DAGs for ${deployment.name}`}
                          onClick={() =>
                            dispatch({
                              type: "openedDeployment",
                              deployment: deployment.name
                            })}
                        >
                          View DAGs
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  )
}

function DagsPage({ state, dispatch }: PageProps) {
  const visible = allDags.filter((dag) =>
    (state.dagStatusFilter === "" ||
      statusOf(dag, state) === state.dagStatusFilter) &&
    (state.dagsDeploymentFilter === "" ||
      dag.dep === state.dagsDeploymentFilter)
  )
  const failed = visible.filter((dag) => statusOf(dag, state) === "Failed")
    .length
  const paused = visible.filter((dag) => statusOf(dag, state) === "Paused")
    .length
  const totalDags = states.reduce((sum, slice) => sum + slice.count, 0)

  return (
    <div className="page">
      <Intro
        title="DAGs"
        body="Browse DAG ownership, schedules, and pause state across deployments."
        actions={
          <SelectFilter
            label="DAG status"
            value={state.dagStatusFilter}
            allLabel="All statuses"
            options={["Running", "Success", "Failed", "Paused"]}
            onChange={(status) =>
              dispatch({ type: "changedDagStatus", status })}
          />
        }
      />
      <div className="metric-row">
        <Metric
          label="Total DAGs"
          value={totalDags.toLocaleString("en-US")}
          note={totalDags === 0 ? "no DAGs" : "+5.2%"}
          tone={totalDags === 0 ? undefined : "up"}
        />
        <Metric label="Visible now" value={String(visible.length)} note="after filters" />
        <Metric
          label="Failed"
          value={String(failed)}
          note={failed === 0 ? "none visible" : "needs attention"}
          tone={failed === 0 ? "up" : "dn"}
        />
        <Metric label="Paused" value={String(paused)} note="visible DAGs" />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="DAG inventory" />
          <span className="tag">{visible.length} shown</span>
          <span className="tag">
            {state.dagsDeploymentFilter === ""
              ? "All deployments"
              : state.dagsDeploymentFilter}
          </span>
        </header>
        {visible.length === 0
          ? <Empty text={state.dagStatusFilter === "" &&
              state.dagsDeploymentFilter === ""
            ? "No DAGs yet"
            : "No DAGs match these filters"} />
          : (
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="DAG inventory"
            >
              <table className="table">
                <caption className="sr-only">DAG inventory</caption>
                <thead>
                  <tr>
                    <th scope="col">DAG</th>
                    <th scope="col">Deployment</th>
                    <th scope="col">Schedule</th>
                    <th scope="col">Owner</th>
                    <th scope="col">State</th>
                    <th scope="col" className="r">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((dag) => {
                    const dagState = statusOf(dag, state)
                    return (
                      <tr key={dag.name}>
                        <th scope="row">{dag.name}</th>
                        <td><span className="muted">{dag.dep}</span></td>
                        <td><code className="code">{dag.schedule}</code></td>
                        <td>{dag.owner}</td>
                        <td><StateLabel state={dagState} /></td>
                        <td className="r">
                          <Button
                            className="button button--ghost button--compact"
                            aria-label={`${dagState === "Paused" ? "Resume" : "Pause"} ${dag.name}`}
                            onClick={() =>
                              dispatch({
                                type: "toggledDagPaused",
                                dag: dag.name
                              })}
                          >
                            {dagState === "Paused" ? "Resume" : "Pause"}
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  )
}

function RunsPage({ state, dispatch }: PageProps) {
  const visible = recentRuns.filter((run) =>
    (state.runDagFilter === "" || run.dag === state.runDagFilter) &&
    (state.runStateFilter === "" ||
      runStateOf(run, state) === state.runStateFilter)
  )
  const failed = visible.filter((run) => runStateOf(run, state) === "Failed")
    .length
  const retried = visible.filter((run) => state.retriedRuns.includes(run.id))
    .length
  const runs24h = runsByRange["24h"]!
  const runsDeltaTone = runs24h.delta.trim().startsWith("-") ? "dn" : "up"

  return (
    <div className="page">
      <Intro
        title="Runs"
        body="Recent DAG runs, durations, and retry controls."
        actions={
          <>
            {state.runDagFilter === "" ? null : (
              <Button
                className="button button--ghost"
                aria-label={`Clear DAG filter ${state.runDagFilter}`}
                onClick={() => dispatch({ type: "clearedRunDagFilter" })}
              >
                DAG: {state.runDagFilter} ×
              </Button>
            )}
            <SelectFilter
              label="Run state"
              value={state.runStateFilter}
              allLabel="All states"
              options={["Success", "Failed", "Running", "Queued"]}
              onChange={(runState) =>
                dispatch({ type: "changedRunState", state: runState })}
            />
          </>
        }
      />
      <div className="metric-row">
        <Metric
          label="Runs (24h)"
          value={runs24h.total.toLocaleString("en-US")}
          note={runs24h.delta}
          tone={runsDeltaTone}
        />
        <Metric label="Visible now" value={String(visible.length)} note="after filters" />
        <Metric
          label="Failed"
          value={String(failed)}
          note={failed === 0 ? "none visible" : "retry available"}
          tone={failed === 0 ? "up" : "dn"}
        />
        <Metric label="Retried" value={String(retried)} note="queued again" />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="Recent runs" />
          <span className="tag">{visible.length} shown</span>
        </header>
        {visible.length === 0
          ? <Empty text={state.runDagFilter === "" &&
              state.runStateFilter === ""
            ? "No runs yet"
            : "No runs match these filters"} />
          : (
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="Recent DAG runs"
            >
              <table className="table">
                <caption className="sr-only">Recent DAG runs</caption>
                <thead>
                  <tr>
                    <th scope="col">Run</th>
                    <th scope="col">DAG</th>
                    <th scope="col">State</th>
                    <th scope="col">Started</th>
                    <th scope="col">Duration</th>
                    <th scope="col" className="r">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((run) => {
                    const runState = runStateOf(run, state)
                    return (
                      <tr key={run.id}>
                        <th scope="row"><code className="code">{run.id}</code></th>
                        <td>{run.dag}</td>
                        <td><StateLabel state={runState} /></td>
                        <td>{run.started}</td>
                        <td>{run.duration}</td>
                        <td className="r">
                          {runState === "Failed" || runState === "Queued" ? (
                            <Button
                              className="button button--ghost button--compact"
                              disabled={runState === "Queued"}
                              focusableWhenDisabled
                              aria-label={runState === "Queued"
                                ? `Retry queued for ${run.id}`
                                : `Retry ${run.id}`}
                              {...(runState === "Failed"
                                ? {
                                  onClick: () =>
                                    dispatch({ type: "retriedRun", id: run.id })
                                }
                                : {})}
                            >
                              {runState === "Failed" ? "Retry" : "Queued"}
                            </Button>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  )
}

function SlaPage({ state, dispatch }: PageProps) {
  const acknowledged = slaMisses.filter((miss) =>
    state.acknowledgedSlas.includes(miss.id)
  ).length
  const openAlerts = slaMisses.length - acknowledged
  const highSeverity = slaMisses.filter((miss) => miss.severity === "High")
    .length

  return (
    <div className="page">
      <Intro
        title="SLA & Alerts"
        body="Missed deadlines and service-level alerts, with owner acknowledgement."
      />
      <div className="metric-row">
        <Metric
          label="Open alerts"
          value={String(openAlerts)}
          note={openAlerts === 0 ? "none open" : "needs review"}
        />
        <Metric
          label="High severity"
          value={String(highSeverity)}
          note={highSeverity === 0 ? "none open" : "SEV-1 equivalent"}
          tone={highSeverity === 0 ? undefined : "dn"}
        />
        <Metric label="Acknowledged" value={String(acknowledged)} note={`of ${slaMisses.length}`} />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="SLA misses" />
          <span className="tag">{slaMisses.length} total</span>
        </header>
        {slaMisses.length === 0
          ? <Empty text="No SLA alerts yet" />
          : (
            <div className="alert-list">
              {slaMisses.map((miss) => {
                const isAcknowledged = state.acknowledgedSlas.includes(miss.id)
                return (
                  <article key={miss.id} className="alert">
                    <div className="alert__main">
                      <div className="alert__title-row">
                        <h3 className="alert__title">{miss.dag}</h3>
                        <Severity severity={miss.severity} />
                        <StateLabel state={isAcknowledged ? "Acknowledged" : "Open"} />
                      </div>
                      <p className="alert__detail">{miss.detail}</p>
                      <p className="alert__meta">
                        Due {miss.due} · Owner {miss.owner}
                      </p>
                    </div>
                    <Button
                      className="button button--ghost button--compact"
                      disabled={isAcknowledged}
                      focusableWhenDisabled
                      aria-label={`${isAcknowledged ? "Acknowledged" : "Acknowledge"} ${miss.dag}`}
                      onClick={() =>
                        dispatch({ type: "acknowledgedSla", id: miss.id })}
                    >
                      {isAcknowledged ? "Acknowledged" : "Acknowledge"}
                    </Button>
                  </article>
                )
              })}
            </div>
          )}
      </section>
    </div>
  )
}

function IncidentsPage({ state, dispatch }: PageProps) {
  const resolved = incidents.filter((incident) =>
    state.resolvedIncidents.includes(incident.id)
  ).length
  const hasIncidents = incidents.length > 0
  const allAcknowledged = hasIncidents && incidents.every((incident) =>
    state.acknowledgedIncidents.includes(incident.id)
  )
  const openIncidents = incidents.length - resolved
  const sev1 = incidents.filter((incident) =>
    incident.severity === "SEV-1"
  ).length

  return (
    <div className="page">
      <Intro
        title="Incidents"
        body="Active incidents, severity, and resolution state."
        actions={
          <Button
            className="button button--ghost"
            disabled={!hasIncidents || allAcknowledged}
            focusableWhenDisabled
            onClick={() => dispatch({ type: "pressedAcknowledge" })}
          >
            {allAcknowledged ? "Acknowledged" : "Acknowledge all"}
          </Button>
        }
      />
      <div className="metric-row">
        <Metric
          label="Open incidents"
          value={String(openIncidents)}
          note={openIncidents === 0 ? "none open" : "needs review"}
        />
        <Metric
          label="Resolved"
          value={String(resolved)}
          note={incidents.length === 0
            ? "none resolved"
            : `of ${incidents.length}`}
        />
        <Metric
          label="SEV-1"
          value={String(sev1)}
          note={sev1 === 0 ? "none active" : "active"}
          tone={sev1 === 0 ? undefined : "dn"}
        />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="Incident queue" />
          <span className="tag">
            {!hasIncidents
              ? "No incidents"
              : allAcknowledged
              ? "All incidents acknowledged"
              : "Awaiting acknowledgement"}
          </span>
        </header>
        {!hasIncidents
          ? <Empty text="No incidents yet" />
          : (
            <div className="incident-list">
              {incidents.map((incident) => {
                const isResolved = state.resolvedIncidents.includes(
                  incident.id
                )
                const isAcknowledged = state.acknowledgedIncidents.includes(
                  incident.id
                )
                return (
                  <article key={incident.id} className="incident">
                    <div className="incident__main">
                      <div className="incident__title-row">
                        <h3 className="incident__title">{incident.title}</h3>
                        <Severity severity={incident.severity} />
                        <StateLabel
                          state={isResolved
                            ? "Resolved"
                            : isAcknowledged
                            ? "Acknowledged"
                            : incident.status}
                        />
                      </div>
                      <p className="incident__detail">{incident.detail}</p>
                      <p className="incident__meta">
                        Opened {incident.opened} · Owner {incident.owner}
                      </p>
                    </div>
                    <Button
                      className="button button--ghost button--compact"
                      disabled={isResolved}
                      focusableWhenDisabled
                      aria-label={`${isResolved ? "Resolved" : "Resolve"} ${incident.title}`}
                      onClick={() =>
                        dispatch({ type: "resolvedIncident", id: incident.id })}
                    >
                      {isResolved ? "Resolved" : "Resolve"}
                    </Button>
                  </article>
                )
              })}
            </div>
          )}
      </section>
    </div>
  )
}

function ChangesPage({ state, dispatch }: PageProps) {
  const visible = changes.filter((change) =>
    state.changeTypeFilter === "" || change.kind === state.changeTypeFilter
  )

  return (
    <div className="page">
      <Intro
        title="Change Log"
        body="Deployments, configuration changes, and access updates."
        actions={
          <SelectFilter
            label="Change type"
            value={state.changeTypeFilter}
            allLabel="All changes"
            options={["Deploy", "Config", "Access"]}
            onChange={(changeType) =>
              dispatch({ type: "changedChangeType", changeType })}
          />
        }
      />
      <div className="metric-row">
        <Metric label="Changes" value={String(changes.length)} note="last 24 hours" />
        <Metric label="Deploys" value={String(changes.filter((change) => change.kind === "Deploy").length)} note="promotions" />
        <Metric label="Config" value={String(changes.filter((change) => change.kind === "Config").length)} note="tuning changes" />
        <Metric label="Access" value={String(changes.filter((change) => change.kind === "Access").length)} note="permission updates" />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="Recent changes" />
          <span className="tag">{visible.length} shown</span>
        </header>
        {visible.length === 0
          ? <Empty text={state.changeTypeFilter === ""
            ? "No changes yet"
            : "No changes match these filters"} />
          : (
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="Recent changes"
            >
              <table className="table">
                <caption className="sr-only">Recent changes</caption>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Author</th>
                    <th scope="col">Type</th>
                    <th scope="col">Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((change) => (
                    <tr key={change.id}>
                      <th scope="row">{change.at}</th>
                      <td>{change.author}</td>
                      <td><span className="tag">{change.kind}</span></td>
                      <td>{change.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  )
}

function HealthPage({ state, dispatch }: PageProps) {
  const healthy = healthChecks.filter((check) => check.status === "Healthy")
    .length
  const degraded = healthChecks.length - healthy
  const hasChecks = healthChecks.length > 0

  return (
    <div className="page">
      <Intro
        title="Health"
        body="Scheduler, metadata, workers, triggerer, and API health."
        actions={
          <Button
            className="button button--ghost"
            disabled={!hasChecks}
            focusableWhenDisabled
            onClick={() => dispatch({ type: "ranHealthChecks" })}
          >
            Run checks
          </Button>
        }
      />
      <div className="metric-row">
        <Metric
          label="Healthy"
          value={String(healthy)}
          note={hasChecks ? `of ${healthChecks.length}` : "no checks"}
        />
        <Metric
          label="Degraded"
          value={String(degraded)}
          note={!hasChecks
            ? "no checks"
            : degraded === 0
            ? "all clear"
            : "needs attention"}
          tone={degraded === 0 ? "up" : "dn"}
        />
        <Metric
          label="Checks run"
          value={!hasChecks ? "—" : state.healthChecked ? "1" : "0"}
          note={!hasChecks
            ? "no checks"
            : state.healthChecked
            ? "just now"
            : "not run yet"}
        />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="Component health" />
          <span className="tag">
            {!hasChecks
              ? "No checks available"
              : state.healthChecked
              ? "Last check: just now"
              : "Not checked in this session"}
          </span>
        </header>
        {!hasChecks
          ? <Empty text="No health checks available" />
          : (
            <div className="health-grid">
              {healthChecks.map((check) => (
                <article key={check.name} className="health-card">
                  <div className="health-card__header">
                    <h3 className="health-card__title">{check.name}</h3>
                    <StateLabel state={check.status} />
                  </div>
                  <p className="health-card__detail">{check.detail}</p>
                  <p className="health-card__latency">
                    <span className="muted">Latency </span>
                    {check.latency}
                  </p>
                  {check.name === "Celery workers" &&
                  check.availableWorkers !== undefined &&
                  check.totalWorkers !== undefined ? (
                    <Meter
                      value={check.availableWorkers}
                      max={check.totalWorkers}
                      getValueLabel={(value) =>
                        `${value} of ${check.totalWorkers}`}
                      className="health-meter"
                    >
                      <MeterLabel className="health-meter__label">
                        Workers available
                      </MeterLabel>
                      <MeterValue className="health-meter__value">
                        {check.availableWorkers} of {check.totalWorkers}
                      </MeterValue>
                      <MeterTrack className="health-meter__track">
                        <MeterIndicator className="health-meter__indicator" />
                      </MeterTrack>
                    </Meter>
                  ) : null}
                </article>
              ))}
            </div>
          )}
      </section>
    </div>
  )
}

function WatcherPage({ state, dispatch }: PageProps) {
  const watching = watchedDags.filter((dag) =>
    state.watched.includes(dag.name)
  ).length

  return (
    <div className="page">
      <Intro
        title="DAG Watcher"
        body="Turn DAG failure alerts on or off for each pipeline."
        actions={
          <span className="tag tag--accent">
            {watchedDags.length === 0
              ? "No watched DAGs"
              : `${watching} of ${watchedDags.length} watching`}
          </span>
        }
      />
      <section className="card">
        <header className="card__header">
          <CardTitle title="Watched DAGs" />
          <span className="tag">Alert routing</span>
        </header>
        {watchedDags.length === 0
          ? <Empty text="No watched DAGs yet" />
          : (
            <div className="watcher-grid">
              {watchedDags.map((dag) => {
                const enabled = state.watched.includes(dag.name)
                return (
                  <article key={dag.name} className="watcher">
                    <div className="watcher__main">
                      <h3 className="watcher__title">{dag.name}</h3>
                      <p className="watcher__meta">{dag.dep} · {dag.schedule}</p>
                      <p className="watcher__state">
                        {enabled ? "Watching for failures" : "Notifications paused"}
                      </p>
                    </div>
                    <ToggleButton
                      pressed={enabled}
                      onPressedChange={(watching) =>
                        dispatch({
                          type: "toggledWatcher",
                          dag: dag.name,
                          watching
                        })}
                      className="button button--toggle button--compact"
                    >
                      <span className="toggle__dot" aria-hidden="true" />
                      {enabled ? "Watching" : "Paused"}
                      <span className="sr-only"> alerts for {dag.name}</span>
                    </ToggleButton>
                  </article>
                )
              })}
            </div>
          )}
      </section>
    </div>
  )
}

function ConfigPage({ state, dispatch }: PageProps) {
  return (
    <div className="page">
      <Intro
        title="Config"
        body="Runtime defaults for retries, alerts, and deployment region."
        actions={
          <Button
            className="button button--ghost"
            onClick={() => dispatch({ type: "pressedReset" })}
          >
            Reset demo
          </Button>
        }
      />
      <div className="config-grid">
        <form
          className="card config-form"
          aria-label="Configuration"
          onSubmit={(event) => {
            event.preventDefault()
            dispatch({ type: "pressedSaveConfig" })
          }}
        >
          <header className="card__header">
            <CardTitle title="Runtime parameters" />
          </header>
          <Field name="config-retries">
            <FieldLabel className="field__label">Max retries</FieldLabel>
            <NumberInput
              value={state.configRetries}
              min={0}
              max={10}
              onValueChange={(value) =>
                dispatch({ type: "changedConfigRetries", retries: value })}
            >
              <NumberInputGroup className="number-field">
                <NumberInputDecrement
                className="number-field__button"
                aria-label="Decrease max retries"
              >
                  −
              </NumberInputDecrement>
              <NumberInputControl className="input" />
              <NumberInputIncrement
                className="number-field__button"
                aria-label="Increase max retries"
              >
                  +
              </NumberInputIncrement>
              </NumberInputGroup>
            </NumberInput>
          </Field>
          <Field name="config-email">
            <FieldLabel className="field__label">Alert email</FieldLabel>
            <Input
              className="input"
              type="email"
              autoComplete="email"
              inputMode="email"
              enterKeyHint="done"
              spellCheck={false}
              value={state.configEmail}
              onValueChange={(value) =>
                dispatch({ type: "changedConfigEmail", email: value })}
            />
          </Field>
          <Field name="config-region">
            <FieldLabel className="field__label">Region</FieldLabel>
            <SelectControl
              label="Region"
              value={state.configRegion}
              items={[
                { value: "us-east-1", label: "us-east-1" },
                { value: "eu-west-1", label: "eu-west-1" },
                { value: "ap-south-1", label: "ap-south-1" }
              ]}
              onChange={(region) =>
                dispatch({ type: "changedConfigRegion", region })}
              block
            />
          </Field>
          <Button type="submit" className="button button--primary">
            Save configuration
          </Button>
        </form>
        <aside className="card config-summary">
          <header className="card__header">
            <CardTitle title="Current defaults" />
          </header>
          <dl className="config-summary__list">
            <div className="config-summary__row">
              <dt>Retries</dt>
              <dd data-config="retries">
                {state.configRetries === null ? "—" : String(state.configRetries)}
              </dd>
            </div>
            <div className="config-summary__row">
              <dt>Alert email</dt>
              <dd data-config="email">{state.configEmail}</dd>
            </div>
            <div className="config-summary__row">
              <dt>Region</dt>
              <dd data-config="region">{state.configRegion}</dd>
            </div>
          </dl>
          <p className="hint">Changes apply after saving.</p>
        </aside>
      </div>
    </div>
  )
}

function IntegrationsPage({ state, dispatch }: PageProps) {
  const enabled = integrations.filter((integration) =>
    state.enabledIntegrations.includes(integration.name)
  ).length

  return (
    <div className="page">
      <Intro
        title="Integrations"
        body="Connected tools for notifications, incidents, observability, and change tracking."
      />
      <section className="card">
        <header className="card__header">
          <CardTitle title="Connected tools" />
          <span className="tag">
            {integrations.length === 0
              ? "No integrations"
              : `${enabled} of ${integrations.length} enabled`}
          </span>
        </header>
        {integrations.length === 0
          ? <Empty text="No integrations connected yet" />
          : (
            <div className="integration-grid">
              {integrations.map((integration) => {
                const isEnabled = state.enabledIntegrations.includes(
                  integration.name
                )
                return (
                  <article key={integration.name} className="integration">
                    <div className="integration__main">
                      <div className="integration__title-row">
                        <h3 className="integration__title">{integration.name}</h3>
                        <span className="tag">{integration.category}</span>
                      </div>
                      <p className="integration__detail">
                        {integration.description}
                      </p>
                    </div>
                    <div className="integration__footer">
                      <StateLabel state={isEnabled ? "Connected" : "Disabled"} />
                      <Switch
                        checked={isEnabled}
                        onCheckedChange={(checked) =>
                          dispatch({
                            type: "toggledIntegration",
                            name: integration.name,
                            enabled: checked
                          })}
                        className="switch"
                        aria-label={`${integration.name} integration`}
                      >
                        <SwitchThumb className="switch__thumb" />
                      </Switch>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
      </section>
    </div>
  )
}

function UsersPage({ state, dispatch }: PageProps) {
  const invited = state.invitedUsers.map((email) => ({
    name: email.split("@")[0] ?? email,
    email,
    role: "Viewer" as const,
    lastActive: "Invited"
  }))
  const all = [...users, ...invited]
  const visible = all.filter((user) =>
    state.roleFilter === "" || user.role === state.roleFilter
  )

  return (
    <div className="page">
      <Intro
        title="Users & Access"
        body="Role-filtered access list and an invite flow for new teammates."
        actions={
          <SelectFilter
            label="Role"
            value={state.roleFilter}
            allLabel="All roles"
            options={["Admin", "Operator", "Viewer"]}
            onChange={(role) => dispatch({ type: "changedRoleFilter", role })}
          />
        }
      />
      <div className="metric-row">
        <Metric label="Users" value={String(all.length)} note="with access" />
        <Metric label="Admins" value={String(all.filter((user) => user.role === "Admin").length)} note="full control" />
        <Metric label="Operators" value={String(all.filter((user) => user.role === "Operator").length)} note="can change DAGs" />
        <Metric label="Viewers" value={String(all.filter((user) => user.role === "Viewer").length)} note="read only" />
      </div>
      <section className="card">
        <header className="card__header">
          <CardTitle title="Access list" />
          <span className="tag">{visible.length} shown</span>
        </header>
        <form
          className="invite-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            dispatch({ type: "pressedInvite" })
          }}
        >
          <label className="sr-only" htmlFor="invite-email">
            Invite email
          </label>
          <Input
            id="invite-email"
            name="invite-email"
            className="input invite-form__input"
            type="email"
            autoComplete="email"
            inputMode="email"
            enterKeyHint="send"
            spellCheck={false}
            required
            aria-describedby={state.inviteError === null
              ? undefined
              : "invite-email-error"}
            aria-invalid={state.inviteError !== null}
            placeholder="teammate@example.com"
            value={state.inviteEmail}
            onValueChange={(email) =>
              dispatch({ type: "updatedInviteEmail", email })}
          />
          <Button type="submit" className="button button--primary">
            Invite viewer
          </Button>
        </form>
        {state.inviteError === null ? null : (
          <p id="invite-email-error" className="hint hint--error" role="alert">
            {state.inviteError}
          </p>
        )}
        {visible.length === 0
          ? <Empty text={state.roleFilter === ""
            ? "No users yet"
            : "No users match this role"} />
          : (
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="Users with access"
            >
              <table className="table">
                <caption className="sr-only">Users with access</caption>
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Last active</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((user) => (
                    <tr key={user.email}>
                      <th scope="row">{user.name}</th>
                      <td>{user.email}</td>
                      <td><span className="tag">{user.role}</span></td>
                      <td>{user.lastActive}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  )
}

export function pageView(props: PageProps) {
  switch (props.state.page) {
    case "overview":
      return <OverviewPage {...props} />
    case "deployments":
      return <DeploymentsPage {...props} />
    case "dags":
      return <DagsPage {...props} />
    case "runs":
      return <RunsPage {...props} />
    case "sla":
      return <SlaPage {...props} />
    case "incidents":
      return <IncidentsPage {...props} />
    case "changes":
      return <ChangesPage {...props} />
    case "health":
      return <HealthPage {...props} />
    case "watcher":
      return <WatcherPage {...props} />
    case "config":
      return <ConfigPage {...props} />
    case "integrations":
      return <IntegrationsPage {...props} />
    case "users":
      return <UsersPage {...props} />
  }
}
