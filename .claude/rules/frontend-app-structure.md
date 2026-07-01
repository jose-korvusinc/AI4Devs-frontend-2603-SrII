# Frontend App — Structure & Principles

> Generated from `prompts/rule_frontend_app_structure_and_principles.md`.
> Documents the actual structure, libraries, and principles already in use in `frontend/`.
> Follow these conventions to keep the codebase coherent. Do **not** introduce new patterns or libraries without explicit approval.

---

## 1. Toolchain (do not change without approval)

- **Bootstrapping:** Create React App via `react-scripts@5.0.1`. Dev server on port `3000`; backend on `3010` (CORS is hard-coded to allow only `http://localhost:3000`).
- **Language:** TypeScript `^4.9.5` with `strict: true` and `allowJs: true`. The codebase is intentionally a **mix of `.js` and `.tsx`** — match the existing extension of any file you edit; do not convert files.
- **`tsconfig.json` highlights (treat as fixed):** `target: es5`, `jsx: react-jsx`, `module: esnext`, `moduleResolution: node`, `esModuleInterop: true`, `noEmit: true`, `forceConsistentCasingInFileNames: true`, `noFallthroughCasesInSwitch: true`, `isolatedModules: true`.
- **Entry points:** `src/index.tsx` mounts `<App />` inside `React.StrictMode`. The active app file is `src/App.js` (the `App.tsx` file is the unused CRA template — leave it alone).

## 2. Folder structure

```
frontend/src/
├── App.js                  ← active app (routes live here)
├── App.tsx                 ← unused CRA template — do not edit
├── App.css
├── index.tsx               ← React 18 root, StrictMode
├── index.css
├── react-app-env.d.ts
├── reportWebVitals.ts
├── logo.svg
├── assets/                 ← static images (e.g., lti-logo.png)
├── components/             ← page-level + reusable components
│   ├── AddCandidateForm.js
│   ├── FileUploader.js
│   ├── Positions.tsx
│   └── RecruiterDashboard.js
└── services/               ← HTTP/API helpers
    └── candidateService.js
```

**Principles derived from the layout:**
- Page-level views (`RecruiterDashboard`, `AddCandidateForm`, `Positions`) and reusable widgets (`FileUploader`) currently coexist in `components/`. Keep new components there until a deeper split is approved.
- API calls belong in `services/` when reused or when keeping components thin. Inline `fetch` in components is also present — match the file you're editing, but prefer `services/` for new HTTP code.
- Static assets go in `assets/` and are imported as ES modules (`import logo from '../assets/lti-logo.png'`).

## 3. Dependencies in use (prefer these — do not add new ones without approval)

- **React 18.3.1**, **react-dom 18.3.1**
- **react-router-dom 6.23.1** (use `BrowserRouter` + `Routes` + `Route`; no data routers)
- **bootstrap 5.3.3** + **react-bootstrap 2.10.2** for layout & components
- **react-bootstrap-icons 1.11.4** for icons
- **react-datepicker 6.9.0** for date inputs
- **axios** (in `services/`) and native **`fetch`** (in components) — both coexist
- **web-vitals 2.1.4** (called from `index.tsx` via `reportWebVitals.ts`)
- **@testing-library/react 13.4.0**, **@testing-library/jest-dom**, **@testing-library/user-event**, **@types/jest**
- **dotenv** (declared but not actively imported in `src/`)

If a task seems to need a new dependency, **stop and ask first** with options and trade-offs.

## 4. Routing

Routing is defined **centrally** in `src/App.js`:

```jsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<RecruiterDashboard />} />
    <Route path="/add-candidate" element={<AddCandidate />} />
    <Route path="/positions" element={<Positions />} />
  </Routes>
</BrowserRouter>
```

- New routes are added to this same `<Routes>` block.
- Navigation uses `<Link to="...">` from `react-router-dom`.
- No nested routes, loaders, or data-router APIs.

## 5. Component principles

- **Functional components only**, default-exported at the bottom of the file.
- **`useState` for local state**; no global state library, no context tree. Keep new state local unless approved otherwise.
- **TypeScript components** use `React.FC` and define a local `type` for domain shapes when needed (see `Positions.tsx`).
- **JavaScript components** (`.js`) do not type props — match this in existing `.js` files; do **not** silently migrate them to TS.
- Form components hold all form data in a **single `useState` object** and update it via spread (`setX({ ...candidate, field: value })`).
- Success / error feedback is held in **separate `useState` strings** and surfaced via React-Bootstrap `<Alert variant="success|danger">`.
- File uploads follow a **two-step** pattern: select via `<FormControl type="file">`, then explicitly upload via a button that POSTs `multipart/form-data` to `/upload`.

## 6. UI / styling principles

- **Styling system:** React-Bootstrap components + Bootstrap utility classes only. No CSS Modules, no Tailwind, no styled-components, no Sass.
- **Layout primitives:** `<Container>`, `<Row>`, `<Col>` with Bootstrap's 12-column grid. The codebase consistently uses the **`md`** breakpoint (`md={3}`, `md={4}`, `md={6}`) — grid kicks in from ~768px; below that, columns stack to full width.
- **Cards & shadows:** wrap content in `<Card className="shadow p-4">` or `shadow-sm` for elevation.
- **Spacing:** Bootstrap utility classes only (`mt-5`, `mb-4`, `mt-2`, `mr-2`, `p-4`). Do not introduce inline `style={{ ... }}` for spacing.
- **Icons:** import from `react-bootstrap-icons`.
- **Dates:** `react-datepicker` with `dateFormat="yyyy-MM-dd"`. Dates are converted to `YYYY-MM-DD` strings via `.toISOString().slice(0, 10)` before sending to the API.
- **Responsiveness baseline:** Bootstrap's responsive grid only — no custom media queries today. This is **desktop-first** in practice via Bootstrap's `md`/`lg` modifiers; if you believe a feature needs a true mobile-first treatment, raise it before coding.

## 7. HTTP / API principles

- **Base URL is hard-coded** to `http://localhost:3010` in both `components/AddCandidateForm.js` (native `fetch`) and `services/candidateService.js` (`axios`). Do not refactor to an env var without approval.
- **Two coexisting styles** — do not unify them on your own:
  - `services/candidateService.js` uses **axios**:
    ```js
    const response = await axios.post('http://localhost:3010/candidates', candidateData);
    ```
  - `components/AddCandidateForm.js` uses **native fetch** with manual status-code branching (`201`, `400`, `500`) and surfaces errors via `Alert`.
- File uploads POST `FormData` to `/upload` (multipart/form-data). The backend responds with `{ filePath, fileType }` which is then attached to the candidate payload.
- Error messages thrown from services are **Spanish strings** (`'Error al subir el archivo:'`). Match this convention.

## 8. Language & copy

- All **user-facing strings and inline comments are in Spanish** (`'Agregar Candidato'`, `'Posiciones'`, `'Subir Archivo'`, `'Error al añadir candidato'`).
- **Identifiers** (variables, functions, component names, props) are in **English**.
- When editing a file, **match its surrounding language**. Do not translate existing copy.

## 9. Known inconsistencies (preserve unless asked to fix)

- Two HTTP styles coexist (`axios` in services, `fetch` in components). Both are valid right now.
- `App.tsx` is the unused CRA template — `App.js` is the real entry. Do not delete `App.tsx` unprompted.
- `Positions.tsx` renders **mock data** (`mockPositions`) even though the backend exposes `GET /position/:id/candidates` and `GET /position/:id/interviewflow`. Wiring this up is a future task — do not do it spontaneously.
- The `package.json` `test` script points to a missing `jest.config.js`. Until that's added, run tests via `npx react-scripts test` rather than `npm test`.
- `tsconfig.json` allows `.js` via `allowJs: true`. Several components are intentionally `.js` and untyped — do not convert them.

## 10. Operating principle (most important)

When implementing any change in `frontend/`:

1. **Conform to the structure and principles above.** Don't introduce new folders, libraries, styling systems, state strategies, or HTTP layers.
2. **Match the file you're editing** — extension (`.js` vs `.tsx`), language (Spanish copy / English identifiers), API style (axios vs fetch), and surrounding patterns.
3. **If a task requires deviating** from any of the above (new dependency, new folder, new pattern, new breakpoint, file rename, type migration, refactor outside the scope), **stop and ask** with a brief recommendation and trade-offs. Wait for explicit approval before writing code.
4. **Implement only what was approved.** No bonus refactors, no opportunistic cleanups, no extra files.
5. **Report back** with the list of files changed, and explicitly call out anything noticed but not changed because it was out of scope.
