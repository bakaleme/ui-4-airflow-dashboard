/** Reviewed boot-time data scenarios, selected with `?sim=<id>`. */

import type {
  DagRow,
  Deployment,
  FailedDag,
  HealthCheck,
  Incident,
  Kpi,
  RunRow,
  Runs,
  Scenario,
  SimData,
  SlaMiss,
  StateSlice
} from "./types.ts"

export const defaultScenarioId = "default"

const generate = <T>(
  count: number,
  make: (index: number) => T
): readonly T[] => Array.from({ length: count }, (_, index) => make(index))

const repeat = <T>(count: number, value: T): readonly T[] =>
  Array.from({ length: count }, () => value)

const longName = (minLength: number, stem: string): string => {
  let name = stem
  while (name.length < minLength) name += "-pipeline"
  return name
}

const hourly = generate(
  24,
  (index) => `${String(index).padStart(2, "0")}:00`
)

/** Day labels ending on Dec 1, so 7d and 30d share one generator. */
const dateLabel = (index: number): string =>
  index < 29 ? `Nov ${index + 2}` : "Dec 1"

const days = (count: number): readonly string[] =>
  generate(count, (index) => dateLabel(30 - count + index))

const series = (
  hours: readonly string[],
  total: number,
  failed: number,
  delta: string,
  phase = 0
): Runs => {
  const curve = (end: number, power: number): readonly number[] =>
    generate(hours.length, (index) =>
      Math.round(end * ((index + 1) / hours.length) ** power))
  const active = total > 0
  return {
    total,
    delta,
    hours,
    success: curve(total, 0.9),
    failed: curve(failed, 0.95),
    running: generate(hours.length, (index) =>
      active ? 18 + ((index * 7 + phase) % 11) : 0),
    queued: generate(hours.length, (index) =>
      active ? 8 + ((index * 5 + phase) % 7) : 0)
  }
}

const zeroSeries = (hours: readonly string[]): Runs =>
  series(hours, 0, 0, "0%")

const zeroStates: readonly StateSlice[] = [
  { label: "Running", count: 0, tone: "info" },
  { label: "Success", count: 0, tone: "success" },
  { label: "Failed", count: 0, tone: "danger" },
  { label: "Paused", count: 0, tone: "muted" }
]

const zeroKpis: readonly Kpi[] = [
  {
    label: "Deployments",
    value: "0",
    note: "0 healthy",
    tone: "up",
    spark: repeat(6, 0)
  },
  {
    label: "Total DAGs",
    value: "0",
    note: "0",
    tone: "up",
    spark: repeat(6, 0)
  },
  {
    label: "DAG run success rate",
    value: "0%",
    note: "no runs",
    tone: "dn",
    spark: repeat(6, 0)
  },
  {
    label: "Failed runs",
    value: "0",
    note: "0",
    tone: "up",
    spark: repeat(6, 0)
  },
  {
    label: "SLA misses",
    value: "0",
    note: "0",
    tone: "up",
    spark: repeat(6, 0)
  }
]

const stormStates: readonly StateSlice[] = [
  { label: "Running", count: 41, tone: "info" },
  { label: "Success", count: 1200, tone: "success" },
  { label: "Failed", count: 2493, tone: "danger" },
  { label: "Paused", count: 108, tone: "muted" }
]

const failureMessages = [
  "Task failed after 3 retries",
  "Executor lost during the transform step",
  "SLA deadline passed while queued",
  "Upstream sensor timed out",
  "Worker heartbeat lost"
] as const

const incidentTitles = [
  "Scheduler backlog above threshold",
  "Repeated task failures across prod",
  "Worker pool saturation",
  "Metadata database latency",
  "Ingestion queue stalled"
] as const

const incidentOwners = ["data-engineering", "data-platform", "platform", "finance"]

const slaSeverities = ["High", "High", "Medium", "High", "Medium", "Low"] as const

const emptyPatch = (): Partial<SimData> => ({
  kpis: zeroKpis,
  kpiOverrides: {},
  deployments: [],
  deploymentsTotal: 0,
  deploymentsHealthy: 0,
  runsByRange: {
    "24h": zeroSeries(hourly),
    "7d": zeroSeries(days(7)),
    "30d": zeroSeries(days(30))
  },
  states: zeroStates,
  topDags: [],
  failedDags: [],
  failedTotal: 0,
  dagOptions: [],
  envOptions: ["Prod"],
  allDags: [],
  recentRuns: [],
  slaMisses: [],
  incidents: [],
  changes: [],
  healthChecks: [],
  watchedDags: [],
  integrations: [],
  users: []
})

const stormPatch = (data: SimData): Partial<SimData> => {
  const dagRows = data.allDags

  return {
    kpis: data.kpis.map((kpi): Kpi => {
      switch (kpi.label) {
        case "DAG run success rate":
          return {
            ...kpi,
            value: "94.2%",
            note: "-3.9 pp",
            tone: "dn",
            spark: [97.1, 96.4, 95.7, 95.0, 94.6, 94.2]
          }
        case "Failed runs":
          return {
            ...kpi,
            note: "+448%",
            tone: "dn"
          }
        case "SLA misses":
          return {
            ...kpi,
            value: "12",
            note: "+7",
            tone: "dn",
            spark: [3, 4, 5, 7, 9, 12]
          }
        default:
          return kpi
      }
    }),
    kpiOverrides: {
      "7d": {
        "DAG run success rate": { value: "98.8%", note: "-0.4 pp" },
        "Failed runs": { value: "400", note: "-18%" },
        "SLA misses": { value: "12", note: "+7" }
      },
      "30d": {
        "DAG run success rate": { value: "99.6%", note: "+0.2 pp" },
        "Failed runs": { value: "400", note: "-24%" },
        "SLA misses": { value: "12", note: "+7" }
      }
    },
    deployments: data.deployments.map((deployment): Deployment => ({
      ...deployment,
      status: "Degraded",
      lastCheck: "22:11",
      spark: deployment.spark.map((value, index) =>
        Math.max(0, Math.round(value * (1 - index * 0.025))))
    })),
    deploymentsTotal: data.deploymentsTotal,
    deploymentsHealthy: 0,
    runsByRange: {
      "24h": series(hourly, 6900, 400, "-18.6%", 3),
      "7d": series(days(7), 33000, 400, "-12.2%", 5),
      "30d": series(days(30), 96000, 400, "-8.4%", 7)
    },
    states: stormStates,
    failedDags: generate(40, (index): FailedDag => {
      const row = dagRows[index % dagRows.length]!
      return {
        dag: row.name,
        dep: row.dep,
        at: `22:${String(59 - index).padStart(2, "0")}`,
        message: failureMessages[index % failureMessages.length]!
      }
    }),
    failedTotal: 400,
    allDags: dagRows.map((row, index): DagRow => ({
      ...row,
      state: index === 0 ? "Running" : "Failed",
      lastRun: index === 0 ? "22:10" : `22:${String(59 - index).padStart(2, "0")}`
    })),
    recentRuns: generate(12, (index): RunRow => {
      const row = dagRows[index % dagRows.length]!
      return {
        id: `run-${90001 + index}`,
        dag: row.name,
        state: index === 0 ? "Running" : index === 5 ? "Queued" : "Failed",
        started: `22:${String(58 - index).padStart(2, "0")}`,
        duration: index === 5 ? "—" : `${1 + index % 5}m ${String(index * 7 % 60).padStart(2, "0")}s`
      }
    }),
    slaMisses: generate(12, (index): SlaMiss => {
      const row = dagRows[index % dagRows.length]!
      return {
        id: `sla-${index + 1}`,
        dag: row.name,
        due: `21:${String(59 - index).padStart(2, "0")}`,
        severity: slaSeverities[index % slaSeverities.length]!,
        owner: row.owner,
        detail: `${row.name} missed its deadline during the failure storm.`
      }
    }),
    incidents: generate(50, (index): Incident => ({
      id: `inc-${index + 1}`,
      title: `${incidentTitles[index % incidentTitles.length]!} (${index + 1})`,
      severity: index % 5 === 0
        ? "SEV-1"
        : index % 2 === 0
        ? "SEV-2"
        : "SEV-3",
      status: index % 3 === 0 ? "Open" : "Investigating",
      opened: `22:${String(58 - index).padStart(2, "0")}`,
      owner: incidentOwners[index % incidentOwners.length]!,
      detail: "Failure storm follow-up; on-call is triaging the affected deployment."
    })),
    healthChecks: data.healthChecks.map((check): HealthCheck => ({
      ...check,
      status: "Degraded",
      detail: `${check.name} is responding slowly during the failure storm`,
      latency: check.name === "Celery workers" ? "6.8s" : "2.4s"
    }))
  }
}

const quiescentPatch = (data: SimData): Partial<SimData> => ({
  kpis: data.kpis.map((kpi): Kpi => {
    switch (kpi.label) {
      case "DAG run success rate":
        return {
          ...kpi,
          value: "0%",
          note: "no runs",
          tone: "dn",
          spark: repeat(6, 0)
        }
      case "Failed runs":
        return {
          ...kpi,
          value: "0",
          note: "0",
          tone: "up",
          spark: repeat(6, 0)
        }
      case "SLA misses":
        return {
          ...kpi,
          value: "0",
          note: "0",
          tone: "up",
          spark: repeat(6, 0)
        }
      default:
        return kpi
    }
  }),
  kpiOverrides: {},
  deployments: data.deployments.map((deployment): Deployment => ({
    ...deployment,
    status: "Healthy",
    lastCheck: "22:12"
  })),
  deploymentsTotal: data.deploymentsTotal,
  deploymentsHealthy: data.deploymentsTotal,
  runsByRange: {
    "24h": zeroSeries(hourly),
    "7d": zeroSeries(days(7)),
    "30d": zeroSeries(days(30))
  },
  states: [
    { label: "Running", count: 0, tone: "info" },
    { label: "Success", count: 0, tone: "success" },
    { label: "Failed", count: 0, tone: "danger" },
    {
      label: "Paused",
      count: data.states.reduce((sum, slice) => sum + slice.count, 0),
      tone: "muted"
    }
  ],
  topDags: [],
  failedDags: [],
  failedTotal: 0,
  allDags: data.allDags.map((row): DagRow => ({
    ...row,
    state: "Paused",
    lastRun: "—"
  })),
  recentRuns: [],
  slaMisses: [],
  incidents: [],
  healthChecks: data.healthChecks.map((check): HealthCheck => ({
    ...check,
    status: "Healthy",
    detail: check.name === "Celery workers"
      ? "42 of 42 workers available"
      : "No issues detected",
    latency: check.name === "Celery workers" ? "120ms" : check.latency,
    ...(check.availableWorkers === undefined
      ? {}
      : { availableWorkers: check.totalWorkers })
  })),
  watchedDags: data.watchedDags.map((dag) => ({
    ...dag,
    enabled: false
  })),
  integrations: data.integrations.map((integration) => ({
    ...integration,
    enabled: false
  }))
})

const stressDeploymentName = longName(
  64,
  "airflow-prod-eu-west-observability"
)
const stressDagName = longName(72, "dag_stress_pipeline")
const unicodeDagName = "dag_produkt_übersicht_数据分析_daily"

const stressPatch = (data: SimData): Partial<SimData> => {
  const allDags: readonly DagRow[] = [
    ...data.allDags,
    {
      name: unicodeDagName,
      dep: "airflow-prod-us",
      schedule: "*/5 * * * *",
      owner: "analytics",
      state: "Running",
      lastRun: "22:12"
    },
    {
      name: stressDagName,
      dep: stressDeploymentName,
      schedule: "0 * * * *",
      owner: "platform",
      state: "Success",
      lastRun: "22:10"
    }
  ]

  return {
    kpis: data.kpis.map((kpi): Kpi => {
      switch (kpi.label) {
        case "Total DAGs":
          return { ...kpi, note: "100k in one deployment" }
        case "DAG run success rate":
          return {
            ...kpi,
            value: "99.0%",
            note: "+0.9 pp",
            tone: "up",
            spark: [98.1, 98.3, 98.4, 98.6, 98.9, 99.0]
          }
        case "Failed runs":
          return { ...kpi, note: "large fixture", tone: "dn" }
        default:
          return kpi
      }
    }),
    kpiOverrides: {
      "7d": {
        "DAG run success rate": { value: "98.9%", note: "+0.7 pp" },
        "Failed runs": { value: "8,901,234", note: "+1.1x" }
      },
      "30d": {
        "DAG run success rate": { value: "98.8%", note: "+0.6 pp" },
        "Failed runs": { value: "12,345,678", note: "+1.4x" }
      }
    },
    deployments: [
      ...data.deployments.map((deployment): Deployment => ({
        ...deployment,
        status: "Healthy",
        lastCheck: "22:12"
      })),
      {
        name: stressDeploymentName,
        env: "Prod",
        status: "Healthy",
        dags: 100_000,
        lastCheck: "22:12",
        spark: [72_000, 80_000, 86_000, 91_000, 96_000, 100_000]
      }
    ],
    deploymentsTotal: data.deploymentsTotal + 1,
    deploymentsHealthy: data.deploymentsTotal + 1,
    runsByRange: {
      "24h": series(hourly, 123_456_789, 1_234_567, "+4.2%", 1),
      "7d": series(days(7), 789_012_345, 8_901_234, "+3.8%", 2),
      "30d": series(days(30), 987_654_321, 12_345_678, "+3.1%", 3)
    },
    states: data.states.map((slice): StateSlice =>
      slice.label === "Success"
        ? { ...slice, count: slice.count + 100_000 }
        : slice),
    topDags: [
      { dag: unicodeDagName, dep: "airflow-prod-us", runs: 999_999_999 },
      { dag: stressDagName, dep: stressDeploymentName, runs: 123_456_789 },
      ...data.topDags
    ],
    failedDags: generate(12, (index): FailedDag => {
      const row = allDags[index % allDags.length]!
      return {
        dag: row.name,
        dep: row.dep,
        at: `22:${String(59 - index).padStart(2, "0")}`,
        message: failureMessages[index % failureMessages.length]!
      }
    }),
    failedTotal: 1_234_567,
    dagOptions: [
      unicodeDagName,
      stressDagName,
      ...data.dagOptions
    ],
    allDags,
    recentRuns: generate(12, (index): RunRow => {
      const row = allDags[index % allDags.length]!
      return {
        id: `run-stress-${index + 1}`,
        dag: row.name,
        state: index % 4 === 0
          ? "Failed"
          : index % 5 === 0
          ? "Running"
          : "Success",
        started: `22:${String(58 - index).padStart(2, "0")}`,
        duration: `${2 + index % 7}m ${String(index * 11 % 60).padStart(2, "0")}s`
      }
    })
  }
}

export const scenarios: Readonly<Record<string, Scenario>> = {
  default: {
    id: defaultScenarioId,
    label: "Default",
    description: "The production reference data, unchanged.",
    patches: []
  },
  empty: {
    id: "empty",
    label: "Empty",
    description: "No deployments, DAGs, runs, alerts, or activity.",
    patches: [emptyPatch]
  },
  storm: {
    id: "storm",
    label: "Storm",
    description: "A degraded fleet with heavy failures, SLA misses, and incidents.",
    patches: [stormPatch]
  },
  quiescent: {
    id: "quiescent",
    label: "Quiescent",
    description: "Everything paused: no runs, alerts, watchers, or integrations.",
    patches: [quiescentPatch]
  },
  stress: {
    id: "stress",
    label: "Stress",
    description: "Long names, unicode, large totals, and extra deployments.",
    patches: [stressPatch]
  }
}
