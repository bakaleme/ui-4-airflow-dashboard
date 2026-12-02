/** Apply ordered scenario patches, normalize KPI copies, and check invariants. */

import { defaultScenarioId, scenarios } from "./scenarios.ts"
import type { DataPatch, Kpi, ResolvedData, Runs, SimData } from "./types.ts"

const formatCount = (value: number): string => value.toLocaleString("en-US")

const totalDagCount = (data: SimData): number =>
  data.states.reduce((sum, state) => sum + state.count, 0)

const lastSpark = (kpi: Kpi): number | undefined =>
  kpi.spark[kpi.spark.length - 1]

const withLastSpark = (kpi: Kpi, value: number): Kpi => ({
  ...kpi,
  spark:
    kpi.spark.length === 0
      ? [value]
      : [...kpi.spark.slice(0, -1), value]
})

/**
 * Keep the duplicated KPI copies in sync with the explicit population totals.
 * Only the three duplicated cards are touched; every other KPI passes through.
 */
const normalizeKpis = (data: SimData): SimData => {
  const dagTotal = totalDagCount(data)
  const kpis = data.kpis.map((kpi) => {
    switch (kpi.label) {
      case "Deployments":
        return {
          ...withLastSpark(kpi, data.deploymentsTotal),
          value: formatCount(data.deploymentsTotal),
          note: `${formatCount(data.deploymentsHealthy)} healthy`
        }
      case "Total DAGs":
        return {
          ...withLastSpark(kpi, dagTotal),
          value: formatCount(dagTotal)
        }
      case "Failed runs":
        return {
          ...withLastSpark(kpi, data.failedTotal),
          value: formatCount(data.failedTotal)
        }
      default:
        return kpi
    }
  })
  return { ...data, kpis }
}

const checkRunSeries = (
  errors: string[],
  label: string,
  series: Runs
): void => {
  if (series.hours.length === 0) {
    errors.push(`${label}: hours must not be empty`)
  }
  const columns = [
    ["success", series.success],
    ["failed", series.failed],
    ["running", series.running],
    ["queued", series.queued]
  ] as const
  for (const [column, values] of columns) {
    if (values.length !== series.hours.length) {
      errors.push(
        `${label}: ${column} has ${values.length} points for ${series.hours.length} hours`
      )
    }
  }
  if (series.total < 0) errors.push(`${label}: total must not be negative`)
}

/** Validate the data contract that every scenario must satisfy. */
export const checkData = (data: SimData): readonly string[] => {
  const errors: string[] = []
  const deploymentNames = new Set(data.deployments.map((row) => row.name))
  const dagNameList = data.allDags.map((row) => row.name)
  const dagNames = new Set(dagNameList)

  if (dagNameList.length !== dagNames.size) {
    errors.push("allDags: DAG names must be unique")
  }
  for (const name of dagNames) {
    if (!name.startsWith("dag_")) {
      errors.push(`DAG "${name}" must start with "dag_"`)
    }
  }

  if (data.deploymentsTotal < 0) {
    errors.push("deploymentsTotal must not be negative")
  }
  if (data.deploymentsHealthy < 0) {
    errors.push("deploymentsHealthy must not be negative")
  }
  if (data.failedTotal < 0) {
    errors.push("failedTotal must not be negative")
  }
  if (data.deployments.length > data.deploymentsTotal) {
    errors.push(
      `deployments: ${data.deployments.length} rows exceed ${data.deploymentsTotal} total`
    )
  }
  if (data.deploymentsHealthy > data.deploymentsTotal) {
    errors.push(
      `deploymentsHealthy: ${data.deploymentsHealthy} exceeds ${data.deploymentsTotal} total`
    )
  }
  const healthyRows = data.deployments.filter(
    (row) => row.status === "Healthy"
  ).length
  if (healthyRows > data.deploymentsHealthy) {
    errors.push(
      `deployments: ${healthyRows} healthy rows exceed ${data.deploymentsHealthy} healthy total`
    )
  }
  if (data.failedDags.length > data.failedTotal) {
    errors.push(
      `failedDags: ${data.failedDags.length} rows exceed ${data.failedTotal} total`
    )
  }

  if (!Object.hasOwn(data.runsByRange, "24h")) {
    errors.push('runsByRange must include the "24h" series')
  }
  for (const [range, series] of Object.entries(data.runsByRange)) {
    checkRunSeries(errors, `runsByRange["${range}"]`, series)
  }

  for (const row of data.deployments) {
    if (!Number.isFinite(row.dags) || row.dags < 0) {
      errors.push(`deployment "${row.name}": dags must be a non-negative number`)
    }
  }

  const deploymentRefs = [
    ...data.allDags.map((row) => [row.dep, `DAG "${row.name}" dep`] as const),
    ...data.topDags.map((row) => [row.dep, `top DAG "${row.dag}" dep`] as const),
    ...data.failedDags.map(
      (row) => [row.dep, `failed DAG "${row.dag}" dep`] as const
    ),
    ...data.watchedDags.map(
      (row) => [row.dep, `watched DAG "${row.name}" dep`] as const
    )
  ]
  for (const [dep, source] of deploymentRefs) {
    if (!deploymentNames.has(dep)) {
      errors.push(`${source} references missing deployment "${dep}"`)
    }
  }

  const dagRefs = [
    ...data.topDags.map((row) => [row.dag, "top DAG"] as const),
    ...data.failedDags.map((row) => [row.dag, "failed DAG"] as const),
    ...data.watchedDags.map((row) => [row.name, "watched DAG"] as const),
    ...data.recentRuns.map((row) => [row.dag, "recent run"] as const),
    ...data.slaMisses.map((row) => [row.dag, "SLA miss"] as const),
    ...data.dagOptions.map((name) => [name, "DAG option"] as const)
  ]
  for (const [name, source] of dagRefs) {
    if (!dagNames.has(name)) {
      errors.push(`${source} references missing DAG "${name}"`)
    }
  }

  const dagTotal = totalDagCount(data)
  const kpiFor = (label: string): Kpi | undefined =>
    data.kpis.find((kpi) => kpi.label === label)

  const deploymentsKpi = kpiFor("Deployments")
  if (
    deploymentsKpi !== undefined
    && (
      deploymentsKpi.value !== formatCount(data.deploymentsTotal)
      || lastSpark(deploymentsKpi) !== data.deploymentsTotal
    )
  ) {
    errors.push("Deployments KPI must match deploymentsTotal")
  }

  const dagsKpi = kpiFor("Total DAGs")
  if (
    dagsKpi !== undefined
    && (
      dagsKpi.value !== formatCount(dagTotal)
      || lastSpark(dagsKpi) !== dagTotal
    )
  ) {
    errors.push("Total DAGs KPI must match the state totals")
  }

  const failedKpi = kpiFor("Failed runs")
  if (
    failedKpi !== undefined
    && (
      failedKpi.value !== formatCount(data.failedTotal)
      || lastSpark(failedKpi) !== data.failedTotal
    )
  ) {
    errors.push("Failed runs KPI must match failedTotal")
  }

  return errors
}

const applyPatch = (data: SimData, patch: DataPatch): SimData =>
  typeof patch === "function"
    ? { ...data, ...patch(data) }
    : { ...data, ...patch }

/**
 * Resolve a scenario id against the registry. Default (or an unknown id)
 * returns the base data by identity, without copying or normalizing it.
 */
export const resolveDashboardData = (
  base: SimData,
  scenarioId: string | null | undefined
): ResolvedData => {
  const id =
    typeof scenarioId === "string" && Object.hasOwn(scenarios, scenarioId)
      ? scenarioId
      : defaultScenarioId
  const scenario = scenarios[id]
  if (scenario.patches.length === 0) {
    return { data: base, id, errors: checkData(base) }
  }
  const data = normalizeKpis(scenario.patches.reduce(applyPatch, base))
  return { data, id, errors: checkData(data) }
}
