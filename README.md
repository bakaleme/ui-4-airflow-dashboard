# Airflow Operations Overview

A dense, dark-first operations console for **Apache Airflow** fleets: deployments, DAGs, runs, SLA alerts, incidents, health, and access in one place.

Built with **React 19**, **Tailwind CSS v4**, and **UI SDK**.

> Built with **OpenCode** agents and **DeepSeek** models.

![Airflow Operations Overview in dark mode](docs/screenshot.png)

For previews of every page, see [ss.md](ss.md).

## What makes it different

- **12 working pages** — every nav item leads to a real, stateful view.
- **Real drill-downs** — KPIs, deployment cards, DAG-state legend rows, and DAG rows open the matching filtered view. Browser Back restores the prior page.
- **Working filters and actions** — time range, deployment, DAG, environment, status, runs, alerts, incidents, integrations, and users. No decorative controls.
- **Built like an operations tool** — compact 32px controls, tabular numerals, semantic status, flat surfaces, and keyboard/focus support.
- **Dark and light themes** — one token set, persisted across reloads.

## Stack

`React 19` · `Tailwind CSS v4` · `UI SDK 0.1 beta` · `Vite` · `TypeScript` · `Playwright`

## Run locally

Requires [Bun](https://bun.sh/) 1.4+ and a Chromium-based browser.

```bash
bun install
bun run dev
```

Checks:

```bash
bun run check    # strict TypeScript
bun run build    # typecheck + production build
bun run verify   # 27 browser checks across all 12 pages
```

## Build notes

This dashboard was built while testing **DeepSeek** with different **OpenCode**
setups. This session:

| Build session | |
| --- | --- |
| Session | Effect UI and UI SDK integration PoC |
| Provider | OpenCode Go |
| Model | DeepSeek V4.1 Flash 1017 |
| Messages | 1,137 |
| Context limit | 1,000,000 |
| Total tokens | 570,314 (57%) |
| Input / output / reasoning | 459 / 105 / 150 |
| Cache tokens (read/write) | 569,600 / 0 |
| User / assistant messages | 77 / 919 |
| Total cost | $7.29 |
| Session window | Nov 30, 2026 5:25 PM → Dec 1, 2026 11:27 PM |

## Notes

- The data is mock data; there is no backend.
- Navigation is reducer state, not a URL router.
- UI SDK is beta and pinned to `0.1.0-beta.23`.
