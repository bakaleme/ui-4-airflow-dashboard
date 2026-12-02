# React, Tailwind CSS, and UI SDK

This repository uses **React 19**, **Tailwind CSS v4**, and **UI SDK**.

Before writing UI code:

1. Read `node_modules/@ui-sdk/react/docs/llms.txt` for the installed UI SDK
   version.
2. Read only the component pages you need, such as
   `docs/components/select.md`, `docs/components/tooltip.md`, or
   `docs/components/toast.md`.
3. Follow the installed **ui-sdk** skill at
   `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md` when composing or
   extending components.
4. Keep the existing dark dashboard design and semantic CSS tokens in
   `src/styles/theme.css` and `src/styles/app.css`. Tailwind is the styling
   pipeline; do not replace working design tokens with ad-hoc colors.
5. Use real application state from `src/app/state.ts` and data from
   `src/app/data.ts`. Do not add placeholder controls.

The verification command is `bun run verify`. It builds with Vite, launches
Chromium through Playwright, and exercises all 12 pages and their interactions.

### Code Mode Usage

- Prefer Code Mode for multi-tool workflows and parallel independent operations.
- Discover relevant tools before using them.
- Batch independent calls with Promise.all.
- Filter and summarize results before returning them to the model.
- Avoid loading unnecessary file contents into context.
- Use direct tool calls for simple, single-step tasks.
- Respect tool permissions and existing project boundaries.
- Never assume Code Mode has unrestricted filesystem or shell access.

## Visual checks

- Use the OpenCode browser MCP tools when they are available for live page
  inspection, screenshots, console/network checks, and Lighthouse. Do not spend
  time rebuilding the same check in Playwright when the browser is present.
- Use Playwright only for the deterministic `bun run verify` suite or when the
  browser MCP is unavailable.
