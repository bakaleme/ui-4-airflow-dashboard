/** Canonical reference data mirrored from the static design. No network calls. */

import type {
  ChangeEntry,
  DagRow,
  Deployment,
  FailedDag,
  HealthCheck,
  Incident,
  Integration,
  Kpi,
  KpiOverrides,
  RangeOption,
  RunRow,
  Runs,
  SimData,
  SlaMiss,
  StateSlice,
  TopDag,
  UserRow,
  WatchedDag
} from "./types.ts"

const hours = Array.from(
  { length: 24 },
  (_, index) => `${String(index).padStart(2, "0")}:00`
)

const cumulative = hours.map((_, index) =>
  Math.round(52418 * Math.pow((index + 1) / 24, 0.72))
)

export const kpis: readonly Kpi[] = [
  {
    label: "Deployments",
    value: "24",
    note: "22 healthy",
    tone: "up",
    spark: [16, 18, 20, 21, 22, 24]
  },
  {
    label: "Total DAGs",
    value: "3,842",
    note: "+5.2%",
    tone: "up",
    spark: [3120, 3280, 3440, 3600, 3740, 3842]
  },
  {
    label: "DAG run success rate",
    value: "98.1%",
    note: "+0.4 pp",
    tone: "up",
    spark: [96.2, 96.9, 97.4, 97.8, 98.0, 98.1]
  },
  {
    label: "Failed runs",
    value: "73",
    note: "-41%",
    tone: "up",
    spark: [124, 112, 101, 94, 85, 73]
  },
  {
    label: "SLA misses",
    value: "12",
    note: "+3",
    tone: "dn",
    spark: [6, 7, 8, 9, 10, 12]
  }
]

export const deployments: readonly Deployment[] = [
  {
    name: "airflow-prod-us",
    env: "Prod",
    status: "Healthy",
    dags: 1248,
    lastCheck: "22:10",
    spark: [1100, 1120, 1150, 1180, 1210, 1248]
  },
  {
    name: "airflow-prod-eu",
    env: "Prod",
    status: "Healthy",
    dags: 826,
    lastCheck: "22:10",
    spark: [700, 720, 750, 780, 800, 826]
  },
  {
    name: "airflow-stage",
    env: "Stage",
    status: "Healthy",
    dags: 412,
    lastCheck: "22:09",
    spark: [350, 360, 370, 380, 395, 412]
  },
  {
    name: "airflow-dev",
    env: "Dev",
    status: "Degraded",
    dags: 128,
    lastCheck: "22:09",
    spark: [160, 155, 150, 145, 135, 128]
  },
  {
    name: "airflow-ops",
    env: "Ops",
    status: "Healthy",
    dags: 312,
    lastCheck: "22:10",
    spark: [270, 280, 290, 300, 305, 312]
  }
]

export const deploymentsTotal = 24
export const deploymentsHealthy = 22

export const runs: Runs = {
  total: 52418,
  delta: "+12.8%",
  hours,
  success: cumulative,
  failed: hours.map((_, index) => Math.round(73 * (index + 1) / 24)),
  running: hours.map((_, index) => 160 + ((index * 37) % 50)),
  queued: hours.map((_, index) => 60 + ((index * 53) % 40))
}

const days7 = ["Nov 25", "Nov 26", "Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1"]
const dayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric"
})
const days30 = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(2026, 10, 2 + index)
  return dayFormatter.format(date)
})

const runs7: Runs = {
  total: 345600,
  delta: "+8.4%",
  hours: days7,
  success: days7.map((_, index) =>
    Math.round(345600 * Math.pow((index + 1) / 7, 0.92))
  ),
  failed: days7.map((_, index) =>
    Math.round(512 * Math.pow((index + 1) / 7, 0.95))
  ),
  running: days7.map((_, index) => 165 + ((index * 11) % 17)),
  queued: days7.map((_, index) => 64 + ((index * 9) % 12))
}

const runs30: Runs = {
  total: 1512000,
  delta: "+5.1%",
  hours: days30,
  success: days30.map((_, index) =>
    Math.round(1512000 * Math.pow((index + 1) / 30, 0.9))
  ),
  failed: days30.map((_, index) =>
    Math.round(2140 * Math.pow((index + 1) / 30, 0.96))
  ),
  running: days30.map((_, index) => 158 + ((index * 7) % 23)),
  queued: days30.map((_, index) => 60 + ((index * 5) % 16))
}

export const runsByRange: Record<string, Runs> = {
  "24h": runs,
  "7d": runs7,
  "30d": runs30
}

const kpiOverrides: KpiOverrides = {
  "7d": {
    "DAG run success rate": { value: "97.8%", note: "+0.2 pp" },
    "Failed runs": { value: "512", note: "-18%" },
    "SLA misses": { value: "41", note: "+14" }
  },
  "30d": {
    "DAG run success rate": { value: "97.9%", note: "+0.3 pp" },
    "Failed runs": { value: "2,140", note: "-9%" },
    "SLA misses": { value: "128", note: "+38" }
  }
}

export const kpisForRange = (range: string): readonly Kpi[] => {
  const overrides = kpiOverrides[range]
  return overrides === undefined
    ? kpis
    : kpis.map((kpi) => ({ ...kpi, ...overrides[kpi.label] }))
}

export const states: readonly StateSlice[] = [
  { label: "Running", count: 186, tone: "info" },
  { label: "Success", count: 3541, tone: "success" },
  { label: "Failed", count: 47, tone: "danger" },
  { label: "Paused", count: 68, tone: "muted" }
]

export const topDags: readonly TopDag[] = [
  { dag: "dag_sales_daily", dep: "airflow-prod-us", runs: 2418 },
  { dag: "dag_customer_profile", dep: "airflow-prod-eu", runs: 1984 },
  { dag: "dag_billing_monthly", dep: "airflow-prod-eu", runs: 1227 },
  { dag: "dag_warehouse_dim", dep: "airflow-prod-eu", runs: 1109 },
  { dag: "dag_orders_incremental", dep: "airflow-prod-eu", runs: 968 }
]

export const failedDags: readonly FailedDag[] = [
  {
    dag: "dag_sales_transform",
    dep: "airflow-prod-us",
    at: "22:22",
    message: "Task failed"
  },
  {
    dag: "dag_customer_profile",
    dep: "airflow-prod-eu",
    at: "22:13",
    message: "Task failed"
  },
  {
    dag: "dag_finance_backfill",
    dep: "airflow-prod-eu",
    at: "22:04",
    message: "Task failed"
  },
  {
    dag: "dag_marketing_attribution",
    dep: "airflow-stage",
    at: "21:58",
    message: "Task failed"
  },
  {
    dag: "dag_billing_monthly",
    dep: "airflow-prod-eu",
    at: "21:48",
    message: "Task failed"
  }
]

export const failedTotal = 73

export const dagOptions: readonly string[] = [
  "dag_sales_daily",
  "dag_customer_profile",
  "dag_billing_monthly"
]

export const envOptions: readonly string[] = ["Prod", "Stage", "Dev", "Ops"]

export const rangeOptions: readonly RangeOption[] = [
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" }
]

export const allDags: readonly DagRow[] = [
  { name: "dag_sales_daily", dep: "airflow-prod-us", schedule: "0 2 * * *", owner: "data-platform", state: "Running", lastRun: "22:10" },
  { name: "dag_customer_profile", dep: "airflow-prod-eu", schedule: "0 */4 * * *", owner: "analytics", state: "Success", lastRun: "22:00" },
  { name: "dag_billing_monthly", dep: "airflow-prod-eu", schedule: "0 3 1 * *", owner: "finance", state: "Paused", lastRun: "21:48" },
  { name: "dag_warehouse_dim", dep: "airflow-prod-eu", schedule: "30 1 * * *", owner: "data-platform", state: "Success", lastRun: "22:05" },
  { name: "dag_orders_incremental", dep: "airflow-prod-eu", schedule: "*/15 * * * *", owner: "data-engineering", state: "Failed", lastRun: "22:22" },
  { name: "dag_finance_backfill", dep: "airflow-prod-eu", schedule: "0 5 * * *", owner: "finance", state: "Failed", lastRun: "22:04" },
  { name: "dag_marketing_attribution", dep: "airflow-stage", schedule: "0 6 * * *", owner: "data-engineering", state: "Failed", lastRun: "21:58" },
  { name: "dag_sales_transform", dep: "airflow-prod-us", schedule: "*/30 * * * *", owner: "data-platform", state: "Failed", lastRun: "22:22" }
]

export const recentRuns: readonly RunRow[] = [
  { id: "run-88412", dag: "dag_sales_daily", state: "Running", started: "22:10", duration: "12m" },
  { id: "run-88411", dag: "dag_orders_incremental", state: "Failed", started: "22:08", duration: "3m 14s" },
  { id: "run-88410", dag: "dag_customer_profile", state: "Success", started: "22:00", duration: "8m 42s" },
  { id: "run-88409", dag: "dag_warehouse_dim", state: "Success", started: "21:55", duration: "6m 03s" },
  { id: "run-88408", dag: "dag_finance_backfill", state: "Failed", started: "21:52", duration: "1m 28s" },
  { id: "run-88407", dag: "dag_marketing_attribution", state: "Failed", started: "21:48", duration: "2m 51s" },
  { id: "run-88406", dag: "dag_billing_monthly", state: "Queued", started: "21:44", duration: "—" },
  { id: "run-88405", dag: "dag_sales_transform", state: "Failed", started: "21:40", duration: "4m 12s" },
  { id: "run-88404", dag: "dag_customer_profile", state: "Success", started: "21:20", duration: "7m 55s" },
  { id: "run-88403", dag: "dag_warehouse_dim", state: "Success", started: "21:05", duration: "5m 37s" }
]

export const slaMisses: readonly SlaMiss[] = [
  { id: "sla-1", dag: "dag_orders_incremental", due: "22:00", severity: "High", owner: "data-engineering", detail: "Daily load missed its 22:00 deadline by 22 minutes." },
  { id: "sla-2", dag: "dag_sales_transform", due: "21:45", severity: "High", owner: "data-platform", detail: "Task-level SLA breached for the transform step." },
  { id: "sla-3", dag: "dag_finance_backfill", due: "21:30", severity: "Medium", owner: "finance", detail: "Backfill window exceeded by 34 minutes." },
  { id: "sla-4", dag: "dag_marketing_attribution", due: "21:15", severity: "Medium", owner: "data-engineering", detail: "Stage deployment delay pushed the run past its SLA." },
  { id: "sla-5", dag: "dag_billing_monthly", due: "20:50", severity: "Low", owner: "finance", detail: "Monthly job queued longer than expected." }
]

export const incidents: readonly Incident[] = [
  { id: "inc-1", title: "Prod EU pipeline backlog", severity: "SEV-1", status: "Investigating", opened: "22:14", owner: "data-engineering", detail: "Customer profile and orders queues are above the 15-minute threshold." },
  { id: "inc-2", title: "Repeated task failures in dag_sales_transform", severity: "SEV-2", status: "Open", opened: "21:52", owner: "data-platform", detail: "Three consecutive failed attempts in the transform task." },
  { id: "inc-3", title: "Stage scheduler latency", severity: "SEV-3", status: "Open", opened: "21:31", owner: "platform", detail: "Scheduler heartbeat is 40s behind the expected interval." },
  { id: "inc-4", title: "Monthly backfill overran SLA", severity: "SEV-2", status: "Investigating", opened: "20:58", owner: "finance", detail: "Backfill exceeded its window but completed successfully." }
]

export const changes: readonly ChangeEntry[] = [
  { id: "chg-1", at: "22:18", author: "Ava Chen", kind: "Deploy", summary: "Rolled out airflow-prod-eu worker image 2026.11.30." },
  { id: "chg-2", at: "21:44", author: "Sam Lee", kind: "Config", summary: "Raised max_active_runs for dag_orders_incremental to 3." },
  { id: "chg-3", at: "21:12", author: "Lena Ortiz", kind: "Access", summary: "Granted Viewer access to the finance analytics group." },
  { id: "chg-4", at: "20:50", author: "Ava Chen", kind: "Config", summary: "Changed the SLA notification channel to #airflow-alerts." },
  { id: "chg-5", at: "20:10", author: "Sam Lee", kind: "Deploy", summary: "Promoted dbt transform DAGs to the prod-us deployment." },
  { id: "chg-6", at: "19:32", author: "Lena Ortiz", kind: "Access", summary: "Rotated the service-account key for the ingestion integration." }
]

export const healthChecks: readonly HealthCheck[] = [
  { name: "Scheduler", status: "Healthy", detail: "Heartbeat received 2s ago", latency: "2s" },
  { name: "Metadata database", status: "Healthy", detail: "Connection pool at 38%", latency: "18ms" },
  { name: "Celery workers", status: "Degraded", detail: "3 of 42 workers are draining", latency: "1.4s", availableWorkers: 39, totalWorkers: 42 },
  { name: "Triggerer", status: "Healthy", detail: "12 active triggers", latency: "84ms" },
  { name: "API server", status: "Healthy", detail: "p95 response time", latency: "142ms" }
]

export const watchedDags: readonly WatchedDag[] = [
  { name: "dag_sales_daily", dep: "airflow-prod-us", schedule: "Daily at 02:00", enabled: true },
  { name: "dag_customer_profile", dep: "airflow-prod-eu", schedule: "Every 4 hours", enabled: true },
  { name: "dag_orders_incremental", dep: "airflow-prod-eu", schedule: "Every 15 minutes", enabled: false },
  { name: "dag_finance_backfill", dep: "airflow-prod-eu", schedule: "Daily at 05:00", enabled: false },
  { name: "dag_billing_monthly", dep: "airflow-prod-eu", schedule: "Monthly", enabled: true }
]

export const integrations: readonly Integration[] = [
  { name: "Slack", category: "Notifications", description: "Send run and SLA alerts to channels.", enabled: true },
  { name: "PagerDuty", category: "Incidents", description: "Page the on-call rotation for SEV-1 and SEV-2.", enabled: true },
  { name: "Snowflake", category: "Warehouse", description: "Read query history for lineage and cost signals.", enabled: false },
  { name: "dbt Cloud", category: "Transform", description: "Link dbt jobs to their Airflow DAG runs.", enabled: true },
  { name: "Datadog", category: "Observability", description: "Forward task metrics and scheduler health.", enabled: false },
  { name: "GitHub", category: "Change tracking", description: "Attach deployment commits to change records.", enabled: true }
]

export const users: readonly UserRow[] = [
  { name: "Ava Chen", email: "ava@example.com", role: "Admin", lastActive: "now" },
  { name: "Sam Lee", email: "sam@example.com", role: "Operator", lastActive: "4m ago" },
  { name: "Lena Ortiz", email: "lena@example.com", role: "Operator", lastActive: "18m ago" },
  { name: "Noah Williams", email: "noah@example.com", role: "Viewer", lastActive: "1h ago" },
  { name: "Priya Patel", email: "priya@example.com", role: "Viewer", lastActive: "3h ago" }
]

export const currentUser = {
  name: "Ava Chen",
  role: "Admin"
} as const

/** The reference dataset every scenario starts from. */
export const baseData = {
  kpis,
  kpiOverrides,
  deployments,
  deploymentsTotal,
  deploymentsHealthy,
  runsByRange,
  states,
  topDags,
  failedDags,
  failedTotal,
  dagOptions,
  envOptions,
  rangeOptions,
  allDags,
  recentRuns,
  slaMisses,
  incidents,
  changes,
  healthChecks,
  watchedDags,
  integrations,
  users,
  currentUser
} as const satisfies SimData
