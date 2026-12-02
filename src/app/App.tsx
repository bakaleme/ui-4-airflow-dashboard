import {
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch
} from "react"
import {
  Avatar,
  AvatarFallback
} from "@ui-sdk/react/avatar"
import { Button } from "@ui-sdk/react/button"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger
} from "@ui-sdk/react/popover"
import {
  Toast,
  ToastClose,
  ToastRegion,
  ToastTitle,
  createToaster
} from "@ui-sdk/react/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@ui-sdk/react/tooltip"
import { Glyph } from "./ui.tsx"
import { activeScenarioId, currentUser, deploymentsTotal } from "./data.ts"
import { pageView } from "./pages.tsx"
import {
  dashboardReducer,
  initialDashboard,
  pageLabels,
  type DashboardAction,
  type DashboardState,
  type Page
} from "./state.ts"

const icons = {
  home: "M3 11l9-8 9 8v10H3z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  tree: "M6 4a2 2 0 100 4 2 2 0 000-4zM18 16a2 2 0 100 4 2 2 0 000-4zM6 8v5a3 3 0 003 3h7",
  play: "M12 3a9 9 0 100 18 9 9 0 000-18zM10 8l6 4-6 4z",
  bell: "M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4",
  warn: "M12 3L2 20h20zM12 10v4M12 17v1",
  doc: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
  pulse: "M3 12h4l3-7 4 14 3-7h4",
  cog: "M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3",
  user: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0"
} as const

type IconName = keyof typeof icons

function Logo() {
  return (
    <svg className="brand__logo" viewBox="0 0 32 32" aria-hidden="true">
      <rect
        width="32"
        height="32"
        rx="8"
        fill="var(--primary)"
      />
      <path
        d="M9 22.5L16 9l7 13.5M12.4 17.5h7.2"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface NavItemProps {
  readonly page: Page
  readonly label: string
  readonly icon: IconName
  readonly count?: number | undefined
  readonly dispatch: Dispatch<DashboardAction>
  readonly current: Page
  readonly collapsed: boolean
}

function NavItem({
  page,
  label,
  icon,
  count,
  dispatch,
  current,
  collapsed
}: NavItemProps) {
  return (
    <Tooltip type="label" disabled={!collapsed} delay={200}>
      <TooltipTrigger
        className="nav__link"
        data-page={page}
        aria-current={current === page ? "page" : undefined}
        onClick={() => dispatch({ type: "changedPage", page })}
      >
        <svg className="nav__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d={icons[icon]} />
        </svg>
        <span className="nav__label">{label}</span>
        <span className="nav__count">
          {count === undefined ? "" : String(count)}
        </span>
      </TooltipTrigger>
      <TooltipContent className="tip" side="right" sideOffset={8}>
        {count === undefined ? label : `${label} ${count}`}
      </TooltipContent>
    </Tooltip>
  )
}

function NavLinks({
  dispatch,
  current,
  collapsed,
  deploymentsCount
}: {
  readonly dispatch: Dispatch<DashboardAction>
  readonly current: Page
  readonly collapsed: boolean
  readonly deploymentsCount: number
}) {
  const item = (
    page: Page,
    label: string,
    icon: IconName,
    count?: number
  ) => (
    <NavItem
      key={page}
      page={page}
      label={label}
      icon={icon}
      count={count}
      dispatch={dispatch}
      current={current}
      collapsed={collapsed}
    />
  )

  return (
    <div className="nav__links">
      {item("overview", "Overview", "home")}
      {item("deployments", "Deployments", "grid", deploymentsCount)}
      {item("dags", "DAGs", "tree")}
      {item("runs", "Runs", "play")}
      {item("sla", "SLA & Alerts", "bell")}
      {item("incidents", "Incidents", "warn")}
      {item("changes", "Change Log", "doc")}
      <p className="nav__group">Monitoring</p>
      {item("health", "Health", "pulse")}
      {item("watcher", "DAG Watcher", "grid")}
      <p className="nav__group">Settings</p>
      {item("config", "Config", "cog")}
      {item("integrations", "Integrations", "tree")}
      {item("users", "Users & Access", "user")}
    </div>
  )
}

function MobileNav({
  dispatch,
  current,
  deploymentsCount
}: {
  readonly dispatch: Dispatch<DashboardAction>
  readonly current: Page
  readonly deploymentsCount: number
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const handleFocusIn = (event: FocusEvent) => {
      const panel = document.querySelector(".mobile-nav__panel")
      const target = event.target
      if (!(target instanceof Node)) return
      if (panel?.contains(target) || triggerRef.current?.contains(target)) {
        return
      }
      setOpen(false)
    }
    document.addEventListener("focusin", handleFocusIn)
    return () => document.removeEventListener("focusin", handleFocusIn)
  }, [open])

  return (
    <div className="mobile-nav">
      <Popover
        open={open}
        onOpenChange={(next, details) => {
          if (
            !next &&
            (details.reason === "escape-key" ||
              details.reason === "outside-press" ||
              details.reason === "close-press")
          ) {
            window.requestAnimationFrame(() => triggerRef.current?.focus())
          }
          setOpen(next)
        }}
      >
        <PopoverTrigger
          ref={triggerRef}
          className="button button--ghost mobile-nav__trigger"
        >
          Menu
        </PopoverTrigger>
        <PopoverContent
          className="popover popover--menu mobile-nav__panel"
          side="bottom"
          align="end"
          sideOffset={8}
          finalFocus="none"
          onClick={(event) => {
            const link = event.target instanceof Element
              ? event.target.closest<HTMLElement>(".nav__link")
              : null
            if (link === null) return
            setOpen(false)
            if (link.dataset.page === current) {
              window.requestAnimationFrame(() => triggerRef.current?.focus())
            }
          }}
        >
          <PopoverTitle className="sr-only">Navigation</PopoverTitle>
          <PopoverClose className="mobile-nav__close" aria-label="Close menu">
            ×
          </PopoverClose>
          <nav aria-label="Main navigation">
            <NavLinks
              dispatch={dispatch}
              current={current}
              collapsed={false}
              deploymentsCount={deploymentsCount}
            />
          </nav>
        </PopoverContent>
      </Popover>
    </div>
  )
}

function Sidebar({
  state,
  dispatch
}: {
  readonly state: DashboardState
  readonly dispatch: Dispatch<DashboardAction>
}) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo />
        <div className="brand__copy">
          <p className="brand__name">Airflow Ops</p>
          <p className="brand__meta">Multi-deployment monitor</p>
        </div>
        <Button
          className="sidebar__collapse"
          aria-label="Toggle sidebar"
          aria-expanded={!state.sidebarCollapsed}
          onClick={() => dispatch({ type: "toggledSidebar" })}
        >
          <Glyph
            path={state.sidebarCollapsed
              ? "M9 6l6 6-6 6"
              : "M15 6l-6 6 6 6"}
          />
        </Button>
      </div>
      <nav className="nav" aria-label="Main navigation">
        <NavLinks
          dispatch={dispatch}
          current={state.page}
          collapsed={state.sidebarCollapsed}
          deploymentsCount={deploymentsTotal + state.addedDeployments.length}
        />
      </nav>
      <div className="profile">
        <Avatar
          className="profile__avatar"
          title={`${currentUser.name}, ${currentUser.role}`}
        >
          <AvatarFallback>A</AvatarFallback>
        </Avatar>
        <div className="profile__copy">
          <span className="profile__name">{currentUser.name}</span>
          <span className="profile__role">{currentUser.role}</span>
        </div>
        {state.sidebarCollapsed ? (
          <span className="sr-only">
            {currentUser.name}, {currentUser.role}
          </span>
        ) : null}
      </div>
    </aside>
  )
}

export default function App() {
  const [state, dispatch] = useReducer(
    dashboardReducer,
    undefined,
    initialDashboard
  )
  const [toaster] = useState(() => createToaster())
  const previousPage = useRef(state.page)

  useEffect(() => {
    if (window.history.state?.page !== state.page) {
      window.history.pushState(
        { page: state.page },
        "",
        `${window.location.pathname}${window.location.search}#${state.page}`
      )
    }
  }, [state.page])

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const page = event.state?.page
      dispatch({
        type: "changedPage",
        page:
          typeof page === "string" && page in pageLabels
            ? (page as Page)
            : "overview"
      })
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  useEffect(() => () => toaster.dismiss(), [toaster])

  useEffect(() => {
    document.title = `${pageLabels[state.page]} · Airflow Operations Overview`
    if (previousPage.current === state.page) return
    previousPage.current = state.page
    const id = state.page === "overview" ? "app-title" : "page-title"
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      document.getElementById(id)?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [state.page])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    window.localStorage.setItem("airflow-theme", state.theme)
  }, [state.theme])

  useEffect(() => {
    if (state.notice === null) return
    if (state.notice.type === "error") {
      toaster.error(state.notice.title, { id: "app-notice" })
    } else {
      toaster.success(state.notice.title, { id: "app-notice" })
    }
  }, [state.notice, toaster])

  useEffect(() => {
    if (!state.refreshing) return
    const timer = window.setTimeout(
      () =>
        dispatch({
          type: "finishedRefresh",
          at: new Date().toLocaleTimeString("en-US", { hour12: false })
        }),
      700
    )
    return () => window.clearTimeout(timer)
  }, [state.refreshing])

  useEffect(() => {
    if (!state.autoRefresh) return
    const timer = window.setInterval(
      () => {
        if (!document.hidden) dispatch({ type: "tickedAutoRefresh" })
      },
      30_000
    )
    return () => window.clearInterval(timer)
  }, [state.autoRefresh])

  return (
    <div className="root">
      <div
        className="app"
        data-sidebar={state.sidebarCollapsed ? "collapsed" : "expanded"}
        data-scenario={activeScenarioId}
      >
        <a className="skip-link" href="#main">Skip to main content</a>
        <Sidebar state={state} dispatch={dispatch} />
        <main className="main" id="main">
          <header className="topbar">
            <div className="topbar__title">
              <h1
                className="topbar__heading"
                id="app-title"
                tabIndex={-1}
              >
                Airflow Operations Overview
              </h1>
            </div>
            <div className="topbar__actions">
              <MobileNav
                dispatch={dispatch}
                current={state.page}
                deploymentsCount={
                  deploymentsTotal + state.addedDeployments.length
                }
              />
            </div>
          </header>
          {pageView({ state, dispatch })}
        </main>
      </div>
      <ToastRegion
        toaster={toaster}
        side="bottom"
        align="end"
        maxVisible={1}
        className="toast-viewport"
        aria-label="Notifications"
      >
        {() => (
          <Toast className="toast">
            <ToastTitle className="toast__text" />
            <ToastClose className="toast__close" aria-label="Dismiss notification">
              ×
            </ToastClose>
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}
