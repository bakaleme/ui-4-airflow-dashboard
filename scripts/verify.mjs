import { strict as assert } from "node:assert"
import { existsSync } from "node:fs"
import { chromium } from "playwright"
import { preview } from "vite"

const PORT = 4179
const URL = `http://127.0.0.1:${PORT}/`

const chromiumCandidates = [
  process.env.CHROMIUM_PATH,
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome"
].filter(Boolean)

const executablePath = chromiumCandidates.find((candidate) =>
  existsSync(candidate)
)

const server = await preview({
  preview: { port: PORT, strictPort: true, host: "127.0.0.1" }
})

const browser = await chromium.launch(
  executablePath === undefined
    ? {}
    : { executablePath, args: ["--no-sandbox"] }
)

const page = await browser.newPage({ viewport: { width: 1584, height: 1100 } })
const consoleErrors = []

page.on("console", (message) => {
  if (message.type() === "error") {
    consoleErrors.push(message.text())
  }
})
page.on("pageerror", (error) => consoleErrors.push(String(error)))

const results = []
const pass = (message) => results.push(message)

const nav = async (name) => {
  await page.locator(".nav__link").filter({ hasText: name }).first().click()
  await page.waitForTimeout(70)
}

const pageTitle = async () =>
  (await page.locator(".page-intro__title").first().textContent())?.trim()

const toast = async (expected) => {
  const texts = page.locator(".toast__text")
  if (expected !== undefined) {
    await texts.filter({ hasText: expected }).first()
      .waitFor({ state: "visible", timeout: 3000 }).catch(() => {})
  } else {
    await texts.first()
      .waitFor({ state: "visible", timeout: 2000 }).catch(() => {})
  }
  return (await texts.allTextContents()).join(" | ").trim()
}

const dismissToast = async () => {
  for (let index = 0; index < 5; index += 1) {
    const close = page.locator(".toast__close")
    if (await close.count() === 0) break
    await close.first().click({ timeout: 1500 }).catch(() => {})
    await page.waitForTimeout(80)
  }
}

const row = (text) =>
  page.locator("table tbody tr").filter({ hasText: text }).first()

try {
  await page.goto(URL, { waitUntil: "networkidle" })

  // ---- Overview render ---------------------------------------------------
  assert.match(await page.title(), /Airflow Operations Overview/)
  assert.equal(await page.locator(".kpis .kpi").count(), 5)
  assert.equal(await page.locator(".deployments .deployment").count(), 5)
  assert.match(
    await page.locator(".deployment-section__header .tag").first().textContent(),
    /5 of 24/
  )
  assert.equal(await page.locator('.spark[role="img"]').count(), 10)
  assert.ok(
    (await page.locator(".spark").evaluateAll((sparks) =>
      sparks.map((spark) => spark.getAttribute("aria-label"))
    )).every((label) => label !== null && label.length > 10)
  )
  assert.equal(await page.getByRole("button", { name: "Auto refresh", exact: true }).count(), 1)
  assert.equal(
    await page.getByRole("button", { name: "Auto refresh", exact: true }).getAttribute("aria-pressed"),
    "true"
  )
  assert.equal(await page.locator('[data-slot="toast-region"]').count(), 1)
  assert.equal(await page.locator('a.skip-link[href="#main"]').count(), 1)
  assert.equal(await page.locator("main#main").count(), 1)
  pass("render: overview with 5 KPIs and UI SDK controls")
  pass("a11y: toggle state, live region, skip link, and main landmark")

  // ---- Light theme toggle and restore -----------------------------------
  const darkBackground = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor
  )
  await page.getByRole("button", { name: "Switch to light theme" }).click()
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light")
  assert.notEqual(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
    darkBackground
  )
  assert.equal(
    await page.getByRole("button", { name: "Switch to dark theme" }).count(),
    1
  )
  await page.reload({ waitUntil: "networkidle" })
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark")
  pass("theme: light mode toggles, changes tokens, and survives reload")

  // ---- Every page navigates and renders ---------------------------------
  const pages = [
    ["Deployments", "Deployments"],
    ["DAGs", "DAGs"],
    ["Runs", "Runs"],
    ["SLA & Alerts", "SLA & Alerts"],
    ["Incidents", "Incidents"],
    ["Change Log", "Change Log"],
    ["Health", "Health"],
    ["DAG Watcher", "DAG Watcher"],
    ["Config", "Config"],
    ["Integrations", "Integrations"],
    ["Users & Access", "Users & Access"],
    ["Overview", null]
  ]
  for (const [name, title] of pages) {
    await nav(name)
    if (title !== null) {
      assert.equal(await pageTitle(), title)
    } else {
      assert.equal(await page.locator(".kpis .kpi").count(), 5)
    }
    const layout = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((el) => el.id)
      const duplicateIds = ids.length - new Set(ids).size
      const unlabeled = [...document.querySelectorAll("input, select, textarea")]
        .filter((el) => {
          if (el.getAttribute("aria-hidden") === "true") return false
          if (el.type === "hidden") return false
          if (el.tabIndex < 0) return false
          if (el.getAttribute("aria-label")) return false
          if (el.getAttribute("aria-labelledby")) return false
          if (el.id && document.querySelector(`label[for="${el.id}"]`)) return false
          return !el.closest("label")
        }).length
      const emptyButtons = [...document.querySelectorAll("button")].filter(
        (button) =>
          button.textContent.trim() === "" &&
          !button.getAttribute("aria-label") &&
          !button.getAttribute("aria-labelledby")
      ).length
      return {
        unlabeled,
        emptyButtons,
        duplicateIds,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      }
    })
    assert.equal(layout.unlabeled, 0, `${name}: unlabeled controls`)
    assert.equal(layout.emptyButtons, 0, `${name}: unnamed buttons`)
    assert.equal(layout.duplicateIds, 0, `${name}: duplicate ids`)
    assert.ok(layout.overflow <= 1, `${name}: horizontal overflow`)
  }
  pass("navigation: all 12 sidebar pages render their own content")
  pass("layout: every page has unique ids, labeled controls, named buttons, and no overflow")

  // ---- Fixed sidebar, sticky header, collapse ---------------------------
  const sidebar = page.locator(".sidebar")
  const expandedBox = await sidebar.boundingBox()
  await page.locator(".sidebar__collapse").click()
  assert.equal(await page.locator(".app").getAttribute("data-sidebar"), "collapsed")
  await page.waitForTimeout(250)
  const collapsedBox = await sidebar.boundingBox()
  assert.ok(expandedBox !== null && collapsedBox !== null)
  assert.ok(collapsedBox.width < expandedBox.width)
  const overviewNav = page.locator(".sidebar .nav__link").filter({
    hasText: "Overview"
  }).first()
  await overviewNav.hover()
  await page.waitForTimeout(350)
  assert.equal(await page.locator(".tip:visible").count(), 1)
  assert.equal(await page.locator(".tip:visible").textContent(), "Overview")
  await page.keyboard.press("Escape")
  await page.locator(".sidebar__collapse").click()
  assert.equal(await page.locator(".app").getAttribute("data-sidebar"), "expanded")
  await page.waitForTimeout(250)

  await overviewNav.hover()
  await page.waitForTimeout(350)
  assert.equal(await page.locator(".tip:visible").count(), 0)
  await page.setViewportSize({ width: 1584, height: 800 })
  await page.evaluate(() => window.scrollTo(0, 500))
  await page.waitForTimeout(80)
  const sidebarBox = await sidebar.boundingBox()
  const topbarBox = await page.locator(".topbar").boundingBox()
  assert.ok(sidebarBox !== null && Math.abs(sidebarBox.y) < 1)
  assert.ok(topbarBox !== null && Math.abs(topbarBox.y) < 1)
  await page.setViewportSize({ width: 1584, height: 1100 })
  await page.evaluate(() => window.scrollTo(0, 0))
  assert.equal(await page.locator(".profile__role").textContent(), "Admin")
  pass("shell: fixed sidebar, sticky header, and collapse/expand work")

  // ---- Chart hover -------------------------------------------------------
  assert.equal(await page.locator(".chart__tooltip").count(), 0)
  await page.locator(".chart__hit").nth(10).hover()
  await page.waitForTimeout(100)
  assert.equal(await page.locator(".chart__tooltip").count(), 1)
  assert.match(
    await page.locator(".chart__tooltip").first().textContent(),
    /10:00/
  )
  await page.mouse.move(4, 4)
  await page.locator(".chart").focus()
  await page.keyboard.press("Home")
  await page.waitForTimeout(50)
  assert.match(await page.locator(".chart__tooltip-title").textContent(), /00:00/)
  await page.keyboard.press("End")
  await page.waitForTimeout(50)
  assert.match(await page.locator(".chart__tooltip-title").textContent(), /23:00/)
  assert.match(
    (await page.locator(".chart").getAttribute("aria-label")) ?? "",
    /arrow keys/
  )
  pass("chart: pointer and keyboard inspection show the typed SVG tooltip")

  // ---- Range filter changes the chart and its KPIs -----------------------
  const rangeSelect = page.getByRole("combobox", {
    name: "Time range",
    exact: true
  })
  assert.equal(await page.locator(".chart__total").textContent(), "52,418")
  await rangeSelect.click()
  await page.getByRole("option", { name: "Last 7 days" }).click()
  await page.waitForTimeout(100)
  assert.equal(await page.locator(".chart__total").textContent(), "345,600")
  assert.equal(
    await page.locator(".kpi").filter({ hasText: "Failed runs" })
      .locator(".kpi__value").textContent(),
    "512"
  )
  assert.equal(await page.locator(".chart__label--x").count(), 4)
  assert.equal(
    await page.locator(".chart__label--x").first().textContent(),
    "Nov 25"
  )
  assert.equal(
    await page.locator(".chart__label--x").last().textContent(),
    "Dec 1"
  )
  await page.locator(".chart__hit").nth(3).hover()
  await page.waitForTimeout(80)
  assert.match(
    await page.locator(".chart__tooltip-title").textContent(),
    /Nov 28/
  )
  await page.mouse.move(4, 4)
  assert.match(
    await page.locator(".chart").getAttribute("aria-label"),
    /Last 7 days/
  )
  await rangeSelect.click()
  await page.getByRole("option", { name: "Last 24 hours" }).click()
  await page.waitForTimeout(100)
  assert.equal(await page.locator(".chart__total").textContent(), "52,418")
  pass("range: time filter updates the chart, axis, and KPIs")

  // ---- Auto refresh (UI SDK Toggle) --------------------------------------------
  assert.equal(
    await page.getByRole("button", { name: "Auto refresh", exact: true }).getAttribute("aria-pressed"),
    "true"
  )
  await page.getByRole("button", { name: "Auto refresh", exact: true }).click()
  assert.equal(
    await page.getByRole("button", { name: "Auto refresh", exact: true }).getAttribute("aria-pressed"),
    "false"
  )
  await page.getByRole("button", { name: "Auto refresh", exact: true }).focus()
  await page.keyboard.press("Space")
  assert.equal(
    await page.getByRole("button", { name: "Auto refresh", exact: true }).getAttribute("aria-pressed"),
    "true"
  )
  pass("toggle: UI SDK Toggle pauses by click and resumes with Space")
  await dismissToast()

  // ---- Refresh control --------------------------------------------------
  const refresh = page.getByRole("button", { name: "Refresh now" })
  await refresh.hover()
  await page.waitForTimeout(350)
  assert.equal(await page.getByRole("tooltip").count(), 1)
  assert.equal(await page.getByRole("tooltip").textContent(), "Refresh data")
  await refresh.click()
  assert.equal(await refresh.getAttribute("aria-busy"), "true")
  assert.match(await toast(/Dashboard refreshed/), /Dashboard refreshed/)
  await dismissToast()
  await page.waitForTimeout(800)
  assert.equal(await refresh.getAttribute("aria-busy"), "false")
  assert.match(
    (await page.locator(".live__updated").textContent())?.trim() ?? "",
    /^Updated \d{2}:\d{2}:\d{2}$/
  )
  assert.notEqual(
    (await page.locator(".live__updated").textContent())?.trim(),
    "Updated 22:10:00"
  )
  pass("refresh: UI SDK Tooltip labels the control and the busy state is observable")

  // ---- Deployments ------------------------------------------------------
  await nav("Deployments")
  const envSelect = page.getByRole("combobox", { name: "Environment", exact: true })
  await envSelect.focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  assert.equal(await page.locator("table tbody tr").count(), 2)
  await page.getByRole("button", { name: "View DAGs" }).first().click()
  await page.waitForTimeout(80)
  assert.equal(await pageTitle(), "DAGs")
  assert.match(await page.locator(".card__header .tag").nth(1).textContent(), /airflow-prod-us/)
  pass("deployments: UI SDK Select environment filter and View DAGs navigation work")
  await dismissToast()

  // ---- DAGs -------------------------------------------------------------
  const dagStatusSelect = page.getByRole("combobox", { name: "DAG status", exact: true })
  await dagStatusSelect.click()
  await page.getByRole("option", { name: "Failed" }).click()
  assert.equal(await page.locator("table tbody tr").count(), 1)
  await page.getByRole("button", { name: "Pause" }).first().click()
  assert.match(await toast(/Paused dag_sales_transform/), /Paused dag_sales_transform/)
  await dismissToast()
  assert.equal(await page.locator("table tbody tr").count(), 0)
  await dagStatusSelect.click()
  await page.getByRole("option", { name: "All statuses" }).click()
  assert.equal(
    await row("dag_sales_transform").locator(".state").textContent(),
    "Paused"
  )
  await row("dag_sales_transform").getByRole("button", { name: "Resume" }).click()
  assert.equal(
    await row("dag_sales_transform").locator(".state").textContent(),
    "Failed"
  )
  await dismissToast()
  pass("dags: UI SDK Select status filter, pause, and resume work")

  // ---- Reset to clear the deployment filter -----------------------------
  await nav("Config")
  await page.getByRole("button", { name: "Reset demo" }).click()
  await page.waitForTimeout(80)

  // ---- Runs -------------------------------------------------------------
  await nav("Runs")
  const runStateSelect = page.getByRole("combobox", { name: "Run state", exact: true })
  await runStateSelect.click()
  await page.getByRole("option", { name: "Failed" }).click()
  await page.getByRole("button", { name: "Retry" }).first().click()
  assert.match(await toast(/Retry queued for run-88411/), /Retry queued for run-88411/)
  await dismissToast()
  await runStateSelect.click()
  await page.getByRole("option", { name: "All states" }).click()
  assert.equal(
    await row("run-88411").locator(".state").textContent(),
    "Queued"
  )
  const retryAgain = page.getByRole("button", { name: /^Retry run-/ }).first()
  await retryAgain.focus()
  await page.keyboard.press("Enter")
  await page.waitForTimeout(80)
  assert.match(
    (await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) ?? "",
    /^Retry queued for run-/
  )
  await dismissToast()
  pass("runs: UI SDK Select state filter and retry work")

  // ---- SLA --------------------------------------------------------------
  await nav("SLA & Alerts")
  await page.locator(".alert").first().getByRole("button", {
    name: /^Acknowledge /
  }).click()
  const ack = page.getByRole("button", { name: /^Acknowledged / }).first()
  assert.equal(await ack.isDisabled(), true)
  assert.equal(
    await page.locator(".alert").first().locator(".state").textContent(),
    "Acknowledged"
  )
  await dismissToast()
  pass("sla: per-alert acknowledgement works")

  // ---- Incidents --------------------------------------------------------
  await nav("Incidents")
  await page.getByRole("button", { name: /^Resolve / }).first().click()
  assert.equal(
    await page.locator(".incident").first().locator(".state").textContent(),
    "Resolved"
  )
  await dismissToast()
  await page.getByRole("button", { name: "Acknowledge all" }).click()
  assert.match(await toast(/All incidents acknowledged/), /All incidents acknowledged/)
  assert.deepEqual(
    (await page.locator(".incident .state").allTextContents()).map((text) =>
      text.trim()
    ),
    ["Resolved", "Acknowledged", "Acknowledged", "Acknowledged"]
  )
  await dismissToast()
  pass("incidents: resolve and acknowledge-all work")

  // ---- Clickable drill-downs -------------------------------------------
  await nav("Overview")
  await page.locator(".deployment-section .deployment").first().click()
  await page.waitForTimeout(100)
  assert.equal(await pageTitle(), "DAGs")
  assert.equal(
    await page.evaluate(() => document.activeElement?.id),
    "page-title"
  )
  assert.match(await page.title(), /^DAGs · Airflow Operations Overview$/)
  assert.match(
    await page.locator(".card__header .tag").nth(1).textContent(),
    /airflow-prod-us/
  )
  await dismissToast()
  await nav("Overview")
  const topDag = page.locator(".bottom article").first().locator(".table-link").first()
  const topDagName = (await topDag.textContent())?.trim() ?? ""
  await topDag.click()
  assert.equal(await pageTitle(), "Runs")
  assert.match(
    await page.locator(".page-intro__actions").textContent(),
    new RegExp(topDagName)
  )
  await page.getByRole("button", { name: /^Clear DAG filter / }).click()
  assert.equal(await page.locator("table tbody tr").count(), 10)
  pass("links: deployment and DAG drill-downs open real filtered views")

  // ---- KPI drill-downs and browser Back --------------------------------
  await nav("Overview")
  const kpiCases = [
    ["Deployments", "Deployments", undefined],
    ["Total DAGs", "DAGs", undefined],
    ["DAG run success rate", "Runs", "Success"],
    ["Failed runs", "Runs", "Failed"],
    ["SLA misses", "SLA & Alerts", undefined]
  ]
  for (const [label, pageName, runState] of kpiCases) {
    await page.locator(".kpis .kpi").filter({ hasText: label }).click()
    await page.waitForTimeout(100)
    assert.equal(await pageTitle(), pageName)
    if (runState !== undefined) {
      assert.equal(
        await page.getByRole("combobox", { name: "Run state", exact: true })
          .textContent(),
        runState
      )
    }
    await page.goBack()
    await page.waitForTimeout(150)
    assert.equal(
      await page.evaluate(() => document.activeElement?.id),
      "app-title"
    )
    assert.equal(
      await page.getByRole("combobox", { name: "Deployment", exact: true })
        .textContent(),
      "All deployments (24)"
    )
  }
  await page.locator(".deployment-section .deployment").first().click()
  await page.waitForTimeout(100)
  assert.equal(await pageTitle(), "DAGs")
  await page.goBack()
  await page.waitForTimeout(150)
  assert.equal(
    await page.getByRole("combobox", { name: "Deployment", exact: true })
      .textContent(),
    "All deployments (24)"
  )
  await dismissToast()

  await nav("Overview")
  await page.getByRole("button", { name: /Filter DAGs by Failed/ }).click()
  await page.waitForTimeout(100)
  assert.equal(await pageTitle(), "DAGs")
  assert.equal(
    await page.getByRole("combobox", { name: "DAG status", exact: true })
      .textContent(),
    "Failed"
  )
  assert.equal(await page.locator("table tbody tr").count(), 4)
  await page.goBack()
  await page.waitForTimeout(150)
  assert.equal(await page.locator("#app-title").textContent(), "Airflow Operations Overview")
  pass("overview: KPI, deployment, and DAG-state drill-downs survive browser Back")

  // ---- Change log -------------------------------------------------------
  await nav("Change Log")
  const changeTypeSelect = page.getByRole("combobox", { name: "Change type", exact: true })
  await changeTypeSelect.click()
  await page.getByRole("option", { name: "Config" }).click()
  assert.equal(await page.locator("table tbody tr").count(), 2)
  await changeTypeSelect.click()
  await page.getByRole("option", { name: "All changes" }).click()
  assert.equal(await page.locator("table tbody tr").count(), 6)
  pass("change log: UI SDK Select type filter works")

  // ---- Health -----------------------------------------------------------
  await nav("Health")
  assert.equal(await page.getByRole("meter").count(), 1)
  assert.equal(
    await page.getByRole("meter").getAttribute("aria-valuenow"),
    "39"
  )
  assert.equal(
    await page.getByRole("meter").getAttribute("aria-valuetext"),
    "39 of 42"
  )
  await page.getByRole("button", { name: "Run checks", exact: true }).click()
  assert.match(await toast(/Health checks completed/), /Health checks completed/)
  assert.match(await page.locator(".card__header .tag").first().textContent(), /just now/)
  await dismissToast()
  pass("health: UI SDK Meter reports worker capacity and run checks work")

  // ---- DAG Watcher (multiple UI SDK toggles) -----------------------------------
  await nav("DAG Watcher")
  assert.equal(
    (await page.locator(".page-intro .tag").textContent())?.trim(),
    "3 of 5 watching"
  )
  const firstWatcher = page.locator(".watcher .button--toggle").first()
  assert.equal(await firstWatcher.getAttribute("aria-pressed"), "true")
  await firstWatcher.click()
  assert.equal(
    (await page.locator(".page-intro .tag").textContent())?.trim(),
    "2 of 5 watching"
  )
  await firstWatcher.click()
  assert.equal(
    (await page.locator(".page-intro .tag").textContent())?.trim(),
    "3 of 5 watching"
  )
  await dismissToast()
  pass("watcher: multiple UI SDK Toggle instances update the model")

  // ---- Config -----------------------------------------------------------
  await nav("Config")
  await page.getByRole("textbox", { name: "Max retries", exact: true }).fill("5")
  await page.getByLabel("Alert email").fill("ops@example.com")
  const regionSelect = page.getByRole("combobox", { name: "Region", exact: true })
  await regionSelect.click()
  await page.getByRole("option", { name: "eu-west-1" }).click()
  await page.getByRole("button", { name: "Save configuration" }).click()
  assert.equal(await page.locator('[data-config="retries"]').textContent(), "5")
  assert.equal(
    await page.locator('[data-config="email"]').textContent(),
    "ops@example.com"
  )
  assert.equal(
    await page.locator('[data-config="region"]').textContent(),
    "eu-west-1"
  )
  assert.match(await toast(/Configuration saved/), /Configuration saved/)
  await dismissToast()
  pass("config: UI SDK Field, NumberInput, Input and Select save into the model and summary")

  // ---- Integrations -----------------------------------------------------
  await nav("Integrations")
  assert.equal(
    await page.locator(".integration .state").first().textContent(),
    "Connected"
  )
  const slackSwitch = page.getByRole("switch", {
    name: "Slack integration"
  })
  await slackSwitch.click()
  assert.equal(
    await page.locator(".integration .state").first().textContent(),
    "Disabled"
  )
  assert.equal(await slackSwitch.getAttribute("aria-checked"), "false")
  await slackSwitch.click()
  assert.equal(
    await page.locator(".integration .state").first().textContent(),
    "Connected"
  )
  assert.equal(await slackSwitch.getAttribute("aria-checked"), "true")
  await dismissToast()
  pass("integrations: UI SDK Switches enable and disable tools")

  // ---- Users ------------------------------------------------------------
  await nav("Users & Access")
  await page.getByLabel("Invite email").fill("not-an-email")
  await page.getByRole("button", { name: "Invite viewer" }).click()
  assert.match(
    await page.locator(".hint--error").textContent(),
    /Enter a valid email/
  )
  await dismissToast()
  await page.getByLabel("Invite email").fill("new.person@example.com")
  await page.getByRole("button", { name: "Invite viewer" }).click()
  assert.equal(await page.locator("table tbody tr").count(), 6)
  assert.match(await page.locator("table tbody").textContent(), /new.person@example.com/)
  await dismissToast()
  const roleSelect = page.getByRole("combobox", { name: "Role", exact: true })
  await roleSelect.click()
  await page.getByRole("option", { name: "Admin" }).click()
  assert.equal(await page.locator("table tbody tr").count(), 1)
  await roleSelect.click()
  await page.getByRole("option", { name: "All roles" }).click()
  assert.equal(await page.locator("table tbody tr").count(), 6)
  pass("users: invite and UI SDK Select role filter work")

  // ---- Global reset from the Config page --------------------------------
  await nav("Config")
  await page.getByRole("button", { name: "Reset demo" }).click()
  await page.waitForTimeout(100)
  assert.equal(await page.locator(".kpis .kpi").count(), 5)
  await nav("Config")
  assert.equal(await page.locator('[data-config="retries"]').textContent(), "3")
  await nav("DAG Watcher")
  assert.equal(
    (await page.locator(".page-intro .tag").textContent())?.trim(),
    "3 of 5 watching"
  )
  pass("reset: Reset demo restores the initial model across pages")

  // ---- Add deployment ----------------------------------------------------
  await nav("Deployments")
  await page.getByRole("button", { name: "Add deployment" }).first().click()
  assert.equal(
    await page.evaluate(() => document.activeElement?.getAttribute("name")),
    "deployment-name"
  )
  await page.locator(".dialog").getByRole("button", { name: "Add deployment" }).click()
  assert.match(
    await page.locator(".field__error").textContent(),
    /Enter a deployment name/
  )
  await page.locator('.dialog input[name="deployment-name"]')
    .fill("airflow-analytics")
  await page.getByRole("textbox", { name: "Initial DAGs" }).fill("42")
  await page.locator(".dialog").getByRole("button", { name: "Add deployment" }).click()
  await page.locator(".dialog")
    .waitFor({ state: "hidden", timeout: 1500 }).catch(() => {})
  assert.equal(await page.locator(".dialog").count(), 0)
  assert.equal(await page.locator(".table tbody tr").count(), 6)
  assert.match(await row("airflow-analytics").textContent(), /42/)
  assert.match(
    await page.locator(".nav__link").filter({ hasText: "Deployments" })
      .first().textContent(),
    /25/
  )
  assert.match(await toast("Added airflow-analytics"), /Added airflow-analytics/)
  await dismissToast()
  await nav("Overview")
  assert.match(
    await page.locator(".kpis .kpi").first().textContent(),
    /25/
  )
  assert.match(
    await page.locator(".deployments .deployment").first().textContent(),
    /airflow-analytics/
  )
  assert.equal(await page.locator(".deployments .deployment").count(), 6)
  assert.match(
    await page.locator(".deployment-section__header .tag").first().textContent(),
    /6 of 25/
  )
  pass("deployments: add deployment validates and updates overview totals")
  await nav("Config")
  await page.getByRole("button", { name: "Reset demo" }).click()
  await page.waitForTimeout(80)

  // ---- Mobile navigation -------------------------------------------------
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload({ waitUntil: "networkidle" })
  assert.equal(await page.locator(".sidebar").isVisible(), false)
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    )
  )
  await page.locator(".mobile-nav__trigger").click()
  await page.locator(".mobile-nav__panel .nav__link").filter({
    hasText: "Deployments"
  }).first().click()
  await page.waitForTimeout(100)
  assert.equal(await pageTitle(), "Deployments")
  await page.locator(".mobile-nav__panel")
    .waitFor({ state: "hidden", timeout: 1500 }).catch(() => {})
  assert.equal(await page.locator(".mobile-nav__panel").isVisible(), false)
  pass("responsive: mobile menu navigates while the fixed sidebar is hidden")

  assert.deepEqual(consoleErrors, [], "no browser console errors")
  pass("runtime: no console or page errors")

  console.log("\nVerification passed:")
  for (const result of results) {
    console.log(`  ✓ ${result}`)
  }
} finally {
  await browser.close()
  await server.close()
}
