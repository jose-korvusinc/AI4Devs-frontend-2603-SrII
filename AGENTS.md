# AGENTS.md

This file documents the AI agent configuration for this repository. It is intended to be picked up by Cursor IA (and other tool-agnostic AGENTS.md-aware tools) so that any AI assistant working in this repo follows the same persona, rules, and skill definitions originally authored for Claude Code under `.claude/`.

> Repository: **LTI Recruiter** monorepo (`backend/` Express + Prisma + Postgres; `frontend/` CRA + React + TypeScript).
> Scope of these agent assets: **`frontend/` only**. Backend has its own conventions documented in `CLAUDE.md` and is **out of scope** for the agents listed here.

---

## How to use this file

Cursor IA (and similar tools) should load `AGENTS.md` at session start and treat each linked file under `.claude/` as authoritative project guidance. When working on a task:

1. Read the relevant **rules** first — they describe non-negotiable conventions.
2. Adopt the relevant **skill** persona — it defines how the AI should behave and decide.
3. Optionally delegate isolated work to the **agent** definition — it is self-contained and ideal for one-shot, well-scoped tasks.
4. Always honor the repo-wide context in `CLAUDE.md` (it documents repo layout, commands, and the canonical list of quirks that must not be silently "fixed").

The single most important behavior across all of these assets is: **ask before deciding**. When a task implies a non-obvious decision (file location, `.js` vs `.tsx`, new dependency, custom breakpoint, etc.), stop and ask the user rather than guessing.

---

## Rules (authoritative project conventions)

Located in `.claude/rules/`. Treat these as non-negotiable unless the user explicitly approves an exception.

- **[`.claude/rules/frontend-app-structure.md`](.claude/rules/frontend-app-structure.md)**
  Project-specific structure and principles of the `frontend/` subapplication, derived from inspecting the actual code:
  - Toolchain: CRA + `react-scripts@5.0.1`, TypeScript `^4.9.5` (`strict: true`, `allowJs: true`, `jsx: react-jsx`).
  - Folder layout: `src/App.js` (active), `src/App.tsx` (unused CRA template), `src/components/**`, `src/services/**`, `src/assets/**`.
  - Routing: central `<BrowserRouter><Routes>` block in `src/App.js`.
  - Libraries in use: React 18.3.1, react-router-dom 6.23.1, react-bootstrap 2.10.2 + bootstrap 5.3.3, react-bootstrap-icons, react-datepicker, axios, web-vitals, testing-library.
  - Styling: React-Bootstrap + Bootstrap utility classes only (no CSS Modules / Tailwind / styled-components / Sass).
  - HTTP: axios in `services/`, native `fetch` in components — both coexist intentionally.
  - Language: Spanish for user-facing copy + comments, English for identifiers.
  - Preserved inconsistencies: hard-coded `http://localhost:3010`, mock data in `Positions.tsx`, missing `jest.config.js` (use `npx react-scripts test` instead of `npm test`).

- **[`.claude/rules/react-typescript-mobile-first.md`](.claude/rules/react-typescript-mobile-first.md)**
  General React + TypeScript engineering standards:
  - Strict typing (no `any`, discriminated unions, derived types via `typeof` / `keyof` / `Pick` / `Omit`).
  - Hooks discipline (correct deps, cleanup, no premature `useMemo`/`useCallback`).
  - Controlled forms, validate at boundary, surface errors via accessible patterns.
  - Accessibility (WCAG AA): semantic HTML, labels, keyboard reachability, visible focus, contrast.
  - **Mobile-first responsive design** with `min-width` media queries, fluid units, ≥44×44 touch targets, Core Web Vitals targets (LCP < 2.5s, INP < 200ms, CLS < 0.1).
  - Testing via React Testing Library — query by role/label/text, not by class or test id.

> **Known tension between the two rules:** the existing app is **desktop-first via Bootstrap's `md`/`lg` modifiers**, while the mobile-first rule mandates mobile-first as a discipline. Default policy: project rule wins for existing files; mobile-first applies to brand-new components/pages — but **always ask the user first** before introducing custom CSS media queries or non-Bootstrap breakpoints.

---

## Skills (persona + operating manual to adopt in-context)

Located in `.claude/skills/`. A skill is loaded into the AI's own context to adopt a persona.

- **[`.claude/skills/frontend-engineer/SKILL.md`](.claude/skills/frontend-engineer/SKILL.md)** — `frontend-engineer`
  Senior frontend engineer (React + TypeScript) scoped to `frontend/`. Defines:
  - **Role & scope** — what the persona covers and explicitly excludes (no `backend/`, no `prisma/`, no root Docker/DB).
  - **Operating principles** — references both rule files, codifies "ask before deciding" as the default stance, and handles the desktop-first vs mobile-first tension.
  - **Workflow** — orient → restate task → list decisions → ask → implement only what's approved → a11y check → tests via `npx react-scripts test` → report back.
  - **Conventions for this repo** — concrete quirks (mixed `.js`/`.tsx`, axios+fetch split, hard-coded API URL, mock data in `Positions.tsx`, unused `App.tsx`, broken `npm test` script).
  - **Output format** — Plan / Decisions / Changes / Verification / Out of scope.
  - **Anti-patterns** — long list of "no without approval" items.

  *Cursor IA usage:* adopt this skill's persona when working on any task that touches `frontend/`.

---

## Agents (delegate subagent definitions)

Located in `.claude/agents/`. An agent runs in an isolated context window and returns a single structured result to the caller. It is self-contained — it loads its operating manual from on-disk files at startup.

- **[`.claude/agents/frontend-engineer-agent.md`](.claude/agents/frontend-engineer-agent.md)** — `frontend-engineer-agent`
  Delegate subagent that mirrors the `frontend-engineer` skill but runs in isolation. Defines:
  - **Authoritative references** it reads at startup: the skill, both rule files, `CLAUDE.md`, `frontend/package.json`, `frontend/tsconfig.json`.
  - **Inputs expected** from the caller: task description, non-negotiable constraints, optional ticket reference.
  - **Workflow & output contract** — Plan / Decisions (tagged `[rule: ...]` or `[approved: ...]`) / Changes / Verification (`npx react-scripts test --watchAll=false`, `npx tsc --noEmit`) / Notes / Open questions. If any question is open, the agent stops and does NOT implement.
  - **Tool allowlist:** `Read, Edit, Write, Bash, Grep, Glob`. No notebook tools, no nested agent spawning.
  - **Constraints:** mirrors the skill's anti-patterns plus subagent-specific ones (no destructive shell commands, no commits/pushes).

  *Cursor IA usage:* use this definition's persona and constraints when delegating a self-contained frontend task to an isolated chat or background job.

---

## Settings

- **[`.claude/settings.local.json`](.claude/settings.local.json)** — local Claude Code harness settings (permissions, env vars). Not authoritative for Cursor; included here for completeness. Other AI tools should ignore this file unless they explicitly support the Claude Code format.

---

## Quick-reference command map (frontend)

When verifying frontend changes, run from `frontend/`:

```
npx react-scripts test --watchAll=false   # tests (npm test is broken — see rule file)
npx tsc --noEmit                          # type check
npm start                                 # CRA dev server on :3000
```

Backend runs separately on `:3010`. CORS is locked to `http://localhost:3000`.

---

## Out of scope for these agents

The agents/skills/rules in this file apply **only** to the `frontend/` subapplication. They explicitly exclude:

- Anything under `backend/` (Express, Prisma, services, controllers, routes, OpenAPI spec).
- Anything under `prisma/` (schema, migrations, seed).
- Root-level `docker-compose.yml`, root `.env`, and DB/devops concerns.

If a task requires touching any of the above, the AI should stop and ask the user to coordinate with the backend rather than editing those files.
