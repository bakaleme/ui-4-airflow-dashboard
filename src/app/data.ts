/** Dashboard data resolved once at boot for the active scenario. */

import { baseData } from "./sim/base.ts"
import { resolveDashboardData } from "./sim/resolve.ts"
import { selectScenarioId } from "./sim/select.ts"
import type { Kpi } from "./sim/types.ts"

export type {
  ChangeEntry,
  CurrentUser,
  DagRow,
  DataPatch,
  Deployment,
  FailedDag,
  HealthCheck,
  Incident,
  Integration,
  Kpi,
  KpiOverrides,
  RangeOption,
  ResolvedData,
  RunRow,
  Runs,
  Scenario,
  SimData,
  SlaMiss,
  StateSlice,
  TopDag,
  UserRow,
  WatchedDag
} from "./sim/types.ts"

export const activeScenarioId = selectScenarioId()
const resolved = resolveDashboardData(baseData, activeScenarioId)

if (resolved.errors.length > 0) {
  for (const error of resolved.errors) {
    console.error(`[scenario:${resolved.id}] ${error}`)
  }
}

const data = resolved.data

export const kpis = data.kpis
export const deployments = data.deployments
export const deploymentsTotal = data.deploymentsTotal
export const deploymentsHealthy = data.deploymentsHealthy
export const runs = data.runsByRange["24h"]
export const runsByRange = data.runsByRange
export const states = data.states
export const topDags = data.topDags
export const failedDags = data.failedDags
export const failedTotal = data.failedTotal
export const dagOptions = data.dagOptions
export const envOptions = data.envOptions
export const rangeOptions = data.rangeOptions
export const allDags = data.allDags
export const recentRuns = data.recentRuns
export const slaMisses = data.slaMisses
export const incidents = data.incidents
export const changes = data.changes
export const healthChecks = data.healthChecks
export const watchedDags = data.watchedDags
export const integrations = data.integrations
export const users = data.users
export const currentUser = data.currentUser

export const kpisForRange = (range: string): readonly Kpi[] => {
  const overrides = data.kpiOverrides[range]
  return overrides === undefined
    ? data.kpis
    : data.kpis.map((kpi) => ({ ...kpi, ...overrides[kpi.label] }))
}
