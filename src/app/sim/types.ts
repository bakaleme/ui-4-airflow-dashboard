/** Domain types for the dashboard reference data and scenario layer. */

export interface Kpi {
  readonly label: string
  readonly value: string
  readonly note: string
  readonly tone: "up" | "dn"
  readonly spark: readonly number[]
}

export interface Deployment {
  readonly name: string
  readonly env: string
  readonly status: "Healthy" | "Degraded"
  readonly dags: number
  readonly lastCheck: string
  readonly spark: readonly number[]
}

export interface StateSlice {
  readonly label: string
  readonly count: number
  readonly tone: "info" | "success" | "danger" | "purple" | "muted"
}

export interface TopDag {
  readonly dag: string
  readonly dep: string
  readonly runs: number
}

export interface FailedDag {
  readonly dag: string
  readonly dep: string
  readonly at: string
  readonly message: string
}

export interface Runs {
  readonly total: number
  readonly delta: string
  readonly hours: readonly string[]
  readonly success: readonly number[]
  readonly failed: readonly number[]
  readonly running: readonly number[]
  readonly queued: readonly number[]
}

export interface DagRow {
  readonly name: string
  readonly dep: string
  readonly schedule: string
  readonly owner: string
  readonly state: "Running" | "Paused" | "Failed" | "Success"
  readonly lastRun: string
}

export interface RunRow {
  readonly id: string
  readonly dag: string
  readonly state: "Success" | "Failed" | "Running" | "Queued"
  readonly started: string
  readonly duration: string
}

export interface SlaMiss {
  readonly id: string
  readonly dag: string
  readonly due: string
  readonly severity: "High" | "Medium" | "Low"
  readonly owner: string
  readonly detail: string
}

export interface Incident {
  readonly id: string
  readonly title: string
  readonly severity: "SEV-1" | "SEV-2" | "SEV-3"
  readonly status: "Open" | "Investigating"
  readonly opened: string
  readonly owner: string
  readonly detail: string
}

export interface ChangeEntry {
  readonly id: string
  readonly at: string
  readonly author: string
  readonly kind: "Deploy" | "Config" | "Access"
  readonly summary: string
}

export interface HealthCheck {
  readonly name: string
  readonly status: "Healthy" | "Degraded" | "Down"
  readonly detail: string
  readonly latency: string
  readonly availableWorkers?: number
  readonly totalWorkers?: number
}

export interface WatchedDag {
  readonly name: string
  readonly dep: string
  readonly schedule: string
  readonly enabled: boolean
}

export interface Integration {
  readonly name: string
  readonly category: string
  readonly description: string
  readonly enabled: boolean
}

export interface UserRow {
  readonly name: string
  readonly email: string
  readonly role: "Admin" | "Operator" | "Viewer"
  readonly lastActive: string
}

export interface RangeOption {
  readonly value: string
  readonly label: string
}

export interface CurrentUser {
  readonly name: string
  readonly role: string
}

export type KpiOverrides = Readonly<
  Record<string, Partial<Record<string, Partial<Kpi>>>>
>

/** The complete boot-time data surface read by pages, charts, and state. */
export interface SimData {
  readonly kpis: readonly Kpi[]
  readonly kpiOverrides: KpiOverrides
  readonly deployments: readonly Deployment[]
  readonly deploymentsTotal: number
  readonly deploymentsHealthy: number
  readonly runsByRange: Readonly<Record<string, Runs>>
  readonly states: readonly StateSlice[]
  readonly topDags: readonly TopDag[]
  readonly failedDags: readonly FailedDag[]
  readonly failedTotal: number
  readonly dagOptions: readonly string[]
  readonly envOptions: readonly string[]
  readonly rangeOptions: readonly RangeOption[]
  readonly allDags: readonly DagRow[]
  readonly recentRuns: readonly RunRow[]
  readonly slaMisses: readonly SlaMiss[]
  readonly incidents: readonly Incident[]
  readonly changes: readonly ChangeEntry[]
  readonly healthChecks: readonly HealthCheck[]
  readonly watchedDags: readonly WatchedDag[]
  readonly integrations: readonly Integration[]
  readonly users: readonly UserRow[]
  readonly currentUser: CurrentUser
}

/**
 * One ordered scenario patch. A plain object replaces top-level fields; a
 * function receives the current data and returns the fields to replace.
 */
export type DataPatch =
  | Partial<SimData>
  | ((data: SimData) => Partial<SimData>)

export interface Scenario {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly patches: readonly DataPatch[]
}

export interface ResolvedData {
  readonly data: SimData
  readonly id: string
  readonly errors: readonly string[]
}
