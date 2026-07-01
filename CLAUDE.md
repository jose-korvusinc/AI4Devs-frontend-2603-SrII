# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Monorepo-style layout with two independent npm projects: `backend/` (Express + TypeScript + Prisma) and `frontend/` (Create React App + TypeScript). They are launched separately, talk over HTTP (backend on `:3010`, frontend on `:3000`), and CORS in `backend/src/index.ts` is hard-coded to allow `http://localhost:3000`.

The root `package.json` only declares `dotenv` and a Prisma `schema` pointer; it is not the entry point — install and run scripts live inside `backend/` and `frontend/`.

## Common commands

Run all backend commands from `backend/`, frontend commands from `frontend/`.

**Database (run from repo root):**
- `docker-compose up -d` — start Postgres. Reads `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` from the root `.env`. The current `.env` defines user `LTIdbUser`, db `LTIdb`, port `5432` — note `schema.prisma` currently hard-codes the same connection string in `datasource db.url` rather than reading `DATABASE_URL`, so changing the `.env` alone will not redirect Prisma.
- `npx prisma migrate dev` (from `backend/`) — apply migrations.
- `ts-node prisma/seed.ts` (from `backend/`) — seed example data.

**Backend (`backend/`):**
- `npm run dev` — hot-reload via `ts-node-dev` (preferred for development).
- `npm run build` — compile TS to `dist/`.
- `npm start` — run compiled `dist/index.js` (requires prior `build`).
- `npm test` — Jest via `ts-jest` (config: `jest.config.js`). Run a single file: `npx jest src/application/services/candidateService.test.ts`. Run by name: `npx jest -t "pattern"`.

**Frontend (`frontend/`):**
- `npm start` — CRA dev server on `:3000`.
- `npm run build` — production build.
- `npm test` — note this is overridden to `jest --config jest.config.js`, but `frontend/jest.config.js` does not exist in the repo. Use `npx react-scripts test` to run the standard CRA test runner instead, or add the missing config before relying on `npm test`.

## Architecture

### Backend — layered, with anemic-vs-active-record split

`backend/src/index.ts` wires Express, attaches a singleton `PrismaClient` to every request as `req.prisma`, mounts routers, and serves `/upload` via Multer.

Layering (mirrors the directory names):
- `routes/` — Express routers; thin, delegate to controllers. `candidateRoutes` mixes inline handlers and controller references; `positionRoutes` uses controllers consistently.
- `presentation/controllers/` — translate HTTP <-> service calls, parse params, map errors to status codes.
- `application/services/` — orchestration. `candidateService` instantiates domain models (`new Candidate(...)`) and calls `.save()` on them. `positionService` bypasses the domain layer and queries Prisma directly via its own `new PrismaClient()` instance — be aware of this inconsistency when adding code (you will see two patterns in the codebase).
- `application/validator.ts` — input validation (regex-based) used by `candidateService` before persistence.
- `domain/models/` — active-record-style classes (`Candidate`, `Education`, `WorkExperience`, `Resume`, `Application`, etc.). Each owns its own `PrismaClient` instance and exposes `.save()` / static `findOne(...)` methods. This means there are multiple `PrismaClient` instances at runtime (one in `index.ts`, one per domain model, one in `positionService`). Reuse the existing pattern within a file rather than introducing a fourth.
- `prisma/schema.prisma` — Postgres data model. Core entities: `Candidate` (with `Education`/`WorkExperience`/`Resume`), `Company` -> `Position` -> `Application` -> `Interview`, and a configurable interview pipeline via `InterviewFlow` -> `InterviewStep` -> `InterviewType`.

File uploads: `application/services/fileUploadService.ts` writes to `../uploads/` (path is relative to the process CWD — when running `npm run dev` from `backend/`, that resolves to the repo root's `uploads/`). PDF and DOCX only, 10 MB cap.

### Frontend — CRA with React Router

`src/App.js` (not `App.tsx`; the `.tsx` file is the unused CRA template) defines three routes:
- `/` -> `RecruiterDashboard`
- `/add-candidate` -> `AddCandidateForm`
- `/positions` -> `Positions`

Two API-call styles coexist:
- `services/candidateService.js` uses `axios`.
- `components/AddCandidateForm.js` calls `fetch` directly with the URL hard-coded to `http://localhost:3010`.

`components/Positions.tsx` still renders **mock data** — the backend endpoints `GET /position/:id/candidates` and `GET /position/:id/interviewflow` exist but are not wired into the UI yet.

UI uses `react-bootstrap` + `bootstrap` CSS, `react-datepicker` for dates, and `react-bootstrap-icons`. Components are a mix of `.js` and `.tsx` — match the existing extension of the file you are editing rather than converting.

## Reference docs in the repo

- `backend/api-spec.yaml` — OpenAPI spec for the candidate/position endpoints.
- `backend/ModeloDatos.md` — data model description and diagram (Spanish).
- `backend/ManifestoBuenasPracticas.md` — project-specific best-practices guide (Spanish). Worth consulting before larger backend changes.

## Conventions to keep in mind

- Most user-facing strings and inline comments are in Spanish; error messages thrown from services mix Spanish and English. Match the surrounding language of the file when editing.
- The Prisma connection string is duplicated between `.env` (`DATABASE_URL`) and `schema.prisma` (hard-coded `url`). Prisma will use the hard-coded value unless you change it to `env("DATABASE_URL")`.
