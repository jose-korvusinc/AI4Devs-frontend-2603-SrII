# Rule: React + TypeScript Best Practices with Mobile-First Responsive Design

## Purpose

This rule defines the **engineering standards** to follow when writing, reviewing, or modifying any frontend code in this project. All React + TypeScript code must conform to these practices, and all UI must be built **mobile-first**.

---

## 1. Project & file conventions

- Use **functional components** with **hooks**. No class components.
- One component per file. The filename matches the component name (PascalCase).
- Use `.tsx` for files containing JSX; `.ts` for pure logic, types, and utilities.
- Co-locate component-specific files: `Button.tsx`, `Button.module.css` (or equivalent), `Button.test.tsx`, `Button.types.ts` when needed.
- Folder structure groups by **feature/domain**, not by file type. Shared primitives live under `components/` or `ui/`.
- Match the language (English / Spanish) of surrounding files for user-facing strings and comments.

## 2. TypeScript standards

- `strict: true` assumed. No `any`. Use `unknown` and narrow, or define explicit types.
- Type every prop, state value, hook return, event handler, and API response.
- Use **discriminated unions** for state with multiple shapes (e.g., `{ status: "idle" } | { status: "loading" } | { status: "success"; data: T } | { status: "error"; error: Error }`).
- Prefer `type` for unions/intersections/aliases; `interface` for extensible object shapes. Stay consistent within a file.
- Public/exported functions and components declare explicit return types.
- Avoid type assertions (`as`). When unavoidable, justify with a short comment.
- Derive types from sources of truth: use `typeof`, `keyof`, `ReturnType`, `Awaited`, `Pick`, `Omit`, etc., instead of duplicating shapes.
- Never use enum unless required; prefer string literal unions.

## 3. React best practices

### Components
- Components are **small, focused, and composable**. If a component handles more than one responsibility, split it.
- Pass data **down**; raise events **up**. Avoid prop drilling beyond 2–3 levels — use composition (children/render props) or context for truly shared state.
- Prefer **composition over configuration**: a component with 12 boolean props is a smell.
- Container vs. presentational separation when it adds clarity; do not enforce dogmatically.

### Hooks
- Follow the **Rules of Hooks**: top-level only, never inside conditionals/loops.
- `useEffect` must have a **correct dependency array** and must **clean up** subscriptions, timers, listeners, and aborted fetches.
- Use `useMemo` / `useCallback` only when there is a measurable benefit (referential stability for memoized children, expensive computations). Don't wrap everything by default.
- Extract reusable logic into **custom hooks** (`useX`) with clear, single-purpose APIs.
- Derive state instead of syncing state with `useEffect` whenever possible.

### State management
- Start local. Lift state only when needed. Reach for global state only when the value is truly cross-cutting.
- For server state (data fetching, caching, revalidation), prefer a purpose-built library pattern (e.g., React Query / SWR style) over hand-rolled `useEffect + useState` chains.
- Keep state **minimal and normalized**. Don't store what you can derive.

### Rendering & performance
- Use stable, unique **keys** in lists. Never use the array index as a key for dynamic/reorderable lists.
- Avoid unnecessary re-renders: stable references, `React.memo` on genuinely expensive children only, split contexts to limit re-render blast radius.
- Code-split routes and heavy components with `React.lazy` + `Suspense`.
- Defer non-critical work with transitions / idle callbacks when appropriate.

### Forms
- Prefer **controlled** components for forms unless there's a clear reason otherwise.
- Validate at the boundary (on submit and on blur), not on every keystroke unless UX requires it.
- Provide accessible labels, error messages tied to inputs via `aria-describedby`, and clear focus states.

### Errors & async
- Wrap subtrees in **Error Boundaries** for unrecoverable render errors.
- Handle async errors explicitly; never swallow them. Surface user-friendly error states.
- Cancel in-flight requests on unmount or dependency change (`AbortController`).

## 4. Accessibility (a11y) — non-negotiable

- Use **semantic HTML** first (`<button>`, `<nav>`, `<main>`, `<header>`, `<label>`, `<ul>`). Reach for ARIA only to fill semantic gaps.
- All interactive elements are **keyboard reachable and operable** with visible focus states.
- Images have meaningful `alt` (or `alt=""` if purely decorative).
- Form inputs have associated `<label>` elements.
- Color contrast meets **WCAG AA** minimum (4.5:1 for normal text, 3:1 for large).
- Don't rely on color alone to convey meaning.
- Respect `prefers-reduced-motion`.

## 5. Mobile-First Responsive Design — mandatory

### Mindset
- **Design and code for the smallest viewport first.** Default styles target mobile. Use `min-width` media queries to progressively enhance for tablet, desktop, and beyond.
- Never start desktop-first and try to "shrink" the layout afterwards.

### Layout
- Use **CSS Grid** and **Flexbox** for layout. Avoid floats and absolute positioning for structural layout.
- Use fluid units: `rem`, `em`, `%`, `fr`, `min()`, `max()`, `clamp()`. Avoid fixed `px` widths for containers.
- Containers should never overflow the viewport horizontally on mobile.
- Use logical properties (`margin-inline`, `padding-block`, `inset`) when relevant for i18n readiness.

### Breakpoints (suggested baseline; adjust per design)
- Base: `0–599px` (mobile)
- `min-width: 600px` — large mobile / small tablet
- `min-width: 900px` — tablet
- `min-width: 1200px` — desktop
- `min-width: 1536px` — large desktop

Always **mobile-first**:
```css
.card { padding: 1rem; }
@media (min-width: 900px) {
  .card { padding: 2rem; }
}
```

### Typography & spacing
- Use a **modular scale** (e.g., `clamp()` for fluid type) so text scales smoothly across viewports.
- Minimum body font size of `16px` to prevent iOS auto-zoom on inputs.
- Generous line-height on mobile (1.5+).

### Touch & input
- **Touch targets ≥ 44×44 CSS pixels** with adequate spacing.
- Never depend on `:hover` to reveal critical UI; provide tap/focus equivalents.
- Use appropriate `inputmode` and `autocomplete` attributes on form fields.

### Media
- Images: `max-width: 100%; height: auto;` by default.
- Use `srcset` / `sizes` for responsive images and `loading="lazy"` for below-the-fold content.
- Provide width/height attributes to prevent CLS.

### Performance on mobile
- Minimize JS shipped: code-split, tree-shake, avoid heavy dependencies for simple needs.
- Defer non-critical CSS/JS.
- Test on **real network throttling** (Slow 3G / 4G) and low-end devices, not only on desktop.
- Aim for good **Core Web Vitals**: LCP < 2.5s, INP < 200ms, CLS < 0.1.

## 6. Styling

- Pick **one** styling approach per project and stick to it (CSS Modules, Tailwind, styled-components, vanilla CSS with BEM, etc.). Do not mix.
- Keep styles co-located with the component when possible.
- Define **design tokens** (colors, spacing, font sizes, breakpoints, radii, shadows) in a single source of truth. Never hardcode magic numbers across components.
- Support **dark mode** via `prefers-color-scheme` or a theme provider when the design calls for it.

## 7. Testing

- Test **behavior**, not implementation details. Prefer **React Testing Library** patterns: query by role / label / text, simulate real user interactions.
- Cover: happy path, edge cases, error states, accessibility (e.g., focus, ARIA).
- Mock at the network boundary, not at the component boundary.
- Keep tests fast and deterministic. No reliance on timers or animation timing unless explicitly faked.

## 8. Code quality & hygiene

- Meaningful, intention-revealing names. No abbreviations that hide meaning.
- No dead code, commented-out blocks, or stray `console.log` in committed code.
- No premature abstraction — duplicate twice before extracting.
- Comments explain **why**, never **what**. Well-named code documents itself.
- Errors are handled at boundaries (API, user input), never silently swallowed.
- Keep functions short and focused. If a component file exceeds ~200 lines, consider splitting.

## 9. Security

- Never inject untrusted HTML; avoid `dangerouslySetInnerHTML`. If unavoidable, sanitize.
- Validate and escape user input on both client and server.
- Never store secrets, tokens, or credentials in the frontend repo or in `localStorage` for sensitive data.
- Use `rel="noopener noreferrer"` on external `target="_blank"` links.

## 10. Tooling

- ESLint + Prettier enforced; code must lint clean before commit.
- TypeScript must compile with zero errors. No `// @ts-ignore` without justification.
- Conventional, descriptive commit messages.
- No dependency added without justification — prefer the platform / standard library / existing dependencies first.

---

## Summary

Write React + TypeScript code that is **typed strictly, composed cleanly, accessible by default, performant on mobile, and progressively enhanced for larger screens**. Mobile-first is not optional — it is the starting point of every component, every layout, and every style.
