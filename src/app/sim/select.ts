/** Resolve the active scenario id: `?sim=` query, then dev hook, then default. */

import { defaultScenarioId, scenarios } from "./scenarios.ts"

declare global {
  interface Window {
    __AIRFLOW_SIM__?: string | null
  }
}

export interface ScenarioSource {
  readonly search?: string
  readonly hookId?: string | null
}

const normalize = (value: string | null | undefined): string | null => {
  if (value === null || value === undefined) return null
  const trimmed = value.trim()
  return trimmed === "" ? null : trimmed
}

const queryScenarioId = (search: string): string | null => {
  if (search === "") return null
  const params = new URLSearchParams(
    search.startsWith("?") ? search : `?${search}`
  )
  return normalize(params.get("sim"))
}

const windowHookId = (): string | null => {
  if (typeof window === "undefined") return null
  return normalize(window.__AIRFLOW_SIM__)
}

const isKnownScenario = (id: string): boolean => Object.hasOwn(scenarios, id)

export const selectScenarioId = (source: ScenarioSource = {}): string => {
  const search =
    source.search
    ?? (typeof window === "undefined" ? "" : window.location.search)
  const hookId =
    "hookId" in source ? normalize(source.hookId) : windowHookId()
  const candidate = queryScenarioId(search) ?? hookId
  return candidate !== null && isKnownScenario(candidate)
    ? candidate
    : defaultScenarioId
}
