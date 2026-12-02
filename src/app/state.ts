import { incidents, integrations, users, watchedDags } from "./data.ts"
import type { Deployment } from "./data.ts"

export const pages = [
  "overview",
  "deployments",
  "dags",
  "runs",
  "sla",
  "incidents",
  "changes",
  "health",
  "watcher",
  "config",
  "integrations",
  "users"
] as const

export type Page = (typeof pages)[number]

export const pageLabels: Record<Page, string> = {
  overview: "Overview",
  deployments: "Deployments",
  dags: "DAGs",
  runs: "Runs",
  sla: "SLA & Alerts",
  incidents: "Incidents",
  changes: "Change Log",
  health: "Health",
  watcher: "DAG Watcher",
  config: "Config",
  integrations: "Integrations",
  users: "Users & Access"
}

export interface Notice {
  readonly title: string
  readonly type: "success" | "error"
}

export interface DashboardState {
  readonly page: Page
  readonly theme: "dark" | "light"
  readonly sidebarCollapsed: boolean
  readonly range: string
  readonly deployment: string
  readonly addedDeployments: readonly Deployment[]
  readonly dag: string
  readonly env: string
  readonly autoRefresh: boolean
  readonly refreshing: boolean
  readonly lastUpdated: string
  readonly hoveredPoint: number | null
  readonly pausedDags: readonly string[]
  readonly retriedRuns: readonly string[]
  readonly acknowledgedSlas: readonly string[]
  readonly resolvedIncidents: readonly string[]
  readonly acknowledgedIncidents: readonly string[]
  readonly dagStatusFilter: string
  readonly runStateFilter: string
  readonly runDagFilter: string
  readonly dagsDeploymentFilter: string
  readonly changeTypeFilter: string
  readonly roleFilter: string
  readonly watched: readonly string[]
  readonly enabledIntegrations: readonly string[]
  readonly configRetries: number | null
  readonly configEmail: string
  readonly configRegion: string
  readonly inviteEmail: string
  readonly inviteError: string | null
  readonly invitedUsers: readonly string[]
  readonly healthChecked: boolean
  readonly notice: Notice | null
}

export type DashboardAction =
  | { readonly type: "changedPage"; readonly page: Page }
  | { readonly type: "toggledTheme" }
  | { readonly type: "toggledSidebar" }
  | { readonly type: "changedRange"; readonly range: string }
  | { readonly type: "changedDeployment"; readonly deployment: string }
  | { readonly type: "changedDag"; readonly dag: string }
  | { readonly type: "changedEnv"; readonly env: string }
  | { readonly type: "toggledAutoRefresh"; readonly autoRefresh: boolean }
  | { readonly type: "pressedRefresh" }
  | { readonly type: "finishedRefresh"; readonly at: string }
  | { readonly type: "pressedAcknowledge" }
  | { readonly type: "hoveredPoint"; readonly index: number | null }
  | { readonly type: "changedDagStatus"; readonly status: string }
  | { readonly type: "toggledDagPaused"; readonly dag: string }
  | { readonly type: "openedDeployment"; readonly deployment: string }
  | { readonly type: "addedDeployment"; readonly deployment: Deployment }
  | { readonly type: "changedRunState"; readonly state: string }
  | { readonly type: "openedDag"; readonly dag: string }
  | { readonly type: "clearedRunDagFilter" }
  | { readonly type: "retriedRun"; readonly id: string }
  | { readonly type: "acknowledgedSla"; readonly id: string }
  | { readonly type: "resolvedIncident"; readonly id: string }
  | { readonly type: "changedChangeType"; readonly changeType: string }
  | { readonly type: "ranHealthChecks" }
  | {
    readonly type: "toggledWatcher"
    readonly dag: string
    readonly watching: boolean
  }
  | { readonly type: "changedConfigRetries"; readonly retries: number | null }
  | { readonly type: "changedConfigEmail"; readonly email: string }
  | { readonly type: "changedConfigRegion"; readonly region: string }
  | { readonly type: "pressedSaveConfig" }
  | {
    readonly type: "toggledIntegration"
    readonly name: string
    readonly enabled: boolean
  }
  | { readonly type: "changedRoleFilter"; readonly role: string }
  | { readonly type: "updatedInviteEmail"; readonly email: string }
  | { readonly type: "pressedInvite" }
  | { readonly type: "pressedReset" }
  | { readonly type: "tickedAutoRefresh" }

const notify = (
  state: DashboardState,
  title: string,
  type: "success" | "error" = "success"
): DashboardState => ({
  ...state,
  notice: { title, type }
})

const storedTheme =
  typeof window !== "undefined" &&
  window.localStorage.getItem("airflow-theme") === "light"
    ? "light"
    : "dark"

export const initialDashboard = (): DashboardState => ({
  page: "overview",
  theme: storedTheme,
  sidebarCollapsed: false,
  range: "24h",
  deployment: "",
  addedDeployments: [],
  dag: "",
  env: "",
  autoRefresh: true,
  refreshing: false,
  lastUpdated: "22:10:00",
  hoveredPoint: null,
  pausedDags: [],
  retriedRuns: [],
  acknowledgedSlas: [],
  resolvedIncidents: [],
  acknowledgedIncidents: [],
  dagStatusFilter: "",
  runStateFilter: "",
  runDagFilter: "",
  dagsDeploymentFilter: "",
  changeTypeFilter: "",
  roleFilter: "",
  watched: watchedDags.filter((dag) => dag.enabled).map((dag) => dag.name),
  enabledIntegrations: integrations
    .filter((integration) => integration.enabled)
    .map((integration) => integration.name),
  configRetries: 3,
  configEmail: "ava@example.com",
  configRegion: "us-east-1",
  inviteEmail: "",
  inviteError: null,
  invitedUsers: [],
  healthChecked: false,
  notice: null
})

export const dashboardReducer = (
  state: DashboardState,
  action: DashboardAction
): DashboardState => {
  switch (action.type) {
    case "toggledTheme":
      return { ...state, theme: state.theme === "dark" ? "light" : "dark" }
    case "changedPage":
      return {
        ...state,
        page: action.page,
        hoveredPoint: null,
        runDagFilter: "",
        dagsDeploymentFilter: "",
      }
    case "toggledSidebar": {
      const sidebarCollapsed = !state.sidebarCollapsed
      return {
        ...state,
        sidebarCollapsed,
      }
    }
    case "changedRange":
      return {
        ...state,
        range: action.range,
        hoveredPoint: null,
      }
    case "changedDeployment":
      return {
        ...state,
        deployment: action.deployment,
      }
    case "changedDag":
      return {
        ...state,
        dag: action.dag,
      }
    case "changedEnv":
      return {
        ...state,
        env: action.env,
      }
    case "toggledAutoRefresh":
      return notify(
        {
          ...state,
          autoRefresh: action.autoRefresh,
        },
        action.autoRefresh ? "Auto refresh enabled" : "Auto refresh paused"
      )
    case "pressedRefresh":
      return state.refreshing
        ? state
        : notify(
          {
            ...state,
            refreshing: true,
          },
          "Dashboard refreshed"
        )
    case "finishedRefresh":
      return {
        ...state,
        refreshing: false,
        lastUpdated: action.at,
      }
    case "pressedAcknowledge":
      return notify(
        {
          ...state,
          acknowledgedIncidents: incidents.map((incident) => incident.id),
        },
        "All incidents acknowledged"
      )
    case "hoveredPoint":
      return state.hoveredPoint === action.index
        ? state
        : { ...state, hoveredPoint: action.index }
    case "changedDagStatus":
      return {
        ...state,
        dagStatusFilter: action.status,
      }
    case "toggledDagPaused": {
      const paused = state.pausedDags.includes(action.dag)
      return notify(
        {
          ...state,
          pausedDags: paused
            ? state.pausedDags.filter((name) => name !== action.dag)
            : [...state.pausedDags, action.dag],
        },
        paused ? `Resumed ${action.dag}` : `Paused ${action.dag}`
      )
    }
    case "addedDeployment": {
      if (state.addedDeployments.some((deployment) =>
        deployment.name === action.deployment.name
      )) {
        return state
      }
      return notify(
        {
          ...state,
          addedDeployments: [action.deployment, ...state.addedDeployments],
        },
        `Added ${action.deployment.name}`
      )
    }
    case "openedDeployment":
      return notify(
        {
          ...state,
          page: "dags",
          dagsDeploymentFilter: action.deployment,
        },
        `Showing DAGs for ${action.deployment}`
      )
    case "changedRunState":
      return {
        ...state,
        runStateFilter: action.state,
      }
    case "openedDag":
      return {
        ...state,
        page: "runs",
        runDagFilter: action.dag,
      }
    case "clearedRunDagFilter":
      return {
        ...state,
        runDagFilter: "",
      }
    case "retriedRun":
      return notify(
        {
          ...state,
          retriedRuns: state.retriedRuns.includes(action.id)
            ? state.retriedRuns
            : [...state.retriedRuns, action.id],
        },
        `Retry queued for ${action.id}`
      )
    case "acknowledgedSla":
      return notify(
        {
          ...state,
          acknowledgedSlas: state.acknowledgedSlas.includes(action.id)
            ? state.acknowledgedSlas
            : [...state.acknowledgedSlas, action.id],
        },
        "SLA alert acknowledged"
      )
    case "resolvedIncident":
      return notify(
        {
          ...state,
          resolvedIncidents: state.resolvedIncidents.includes(action.id)
            ? state.resolvedIncidents
            : [...state.resolvedIncidents, action.id],
        },
        "Incident resolved"
      )
    case "changedChangeType":
      return {
        ...state,
        changeTypeFilter: action.changeType,
      }
    case "ranHealthChecks":
      return notify(
        {
          ...state,
          healthChecked: true,
        },
        "Health checks completed"
      )
    case "toggledWatcher":
      return notify(
        {
          ...state,
          watched: action.watching
            ? state.watched.includes(action.dag)
              ? state.watched
              : [...state.watched, action.dag]
            : state.watched.filter((name) => name !== action.dag),
        },
        action.watching ? `Watching ${action.dag}` : `Paused ${action.dag}`
      )
    case "changedConfigRetries":
      return {
        ...state,
        configRetries: action.retries,
      }
    case "changedConfigEmail":
      return {
        ...state,
        configEmail: action.email,
      }
    case "changedConfigRegion":
      return {
        ...state,
        configRegion: action.region,
      }
    case "pressedSaveConfig":
      return notify(
        {
          ...state,
        },
        "Configuration saved"
      )
    case "toggledIntegration":
      return notify(
        {
          ...state,
          enabledIntegrations: action.enabled
            ? state.enabledIntegrations.includes(action.name)
              ? state.enabledIntegrations
              : [...state.enabledIntegrations, action.name]
            : state.enabledIntegrations.filter((name) => name !== action.name),
        },
        action.enabled
          ? `${action.name} connected`
          : `${action.name} disconnected`
      )
    case "changedRoleFilter":
      return {
        ...state,
        roleFilter: action.role,
      }
    case "updatedInviteEmail":
      return {
        ...state,
        inviteEmail: action.email,
        inviteError: null,
      }
    case "pressedInvite": {
      const email = state.inviteEmail.trim()
      if (email === "" || !email.includes("@")) {
        return notify(
          {
            ...state,
            inviteError: "Enter a valid email to invite a viewer",
          },
          "Enter a valid email to invite a viewer",
          "error"
        )
      }
      if (users.some((user) => user.email === email)) {
        return notify(
          {
            ...state,
            inviteError: "That user already has access",
          },
          "That user already has access",
          "error"
        )
      }
      return notify(
        {
          ...state,
          invitedUsers: state.invitedUsers.includes(email)
            ? state.invitedUsers
            : [...state.invitedUsers, email],
          inviteEmail: "",
        },
        `Invitation queued for ${email}`
      )
    }
    case "pressedReset":
      return { ...initialDashboard(), theme: state.theme }
    case "tickedAutoRefresh":
      return state.refreshing
        ? state
        : {
          ...state,
          refreshing: true,
        }
  }
}
