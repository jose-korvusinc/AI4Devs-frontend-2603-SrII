# Position Process Kanban Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a frontend page at `/positions/:id` that opens from the `Ver proceso` button and shows the selected position's interview flow as a Kanban-style board with candidates grouped by their current interview step.

**Architecture:** Keep routing centralized in `frontend/src/App.js`, keep page components under `frontend/src/components/`, and place new reusable HTTP calls under `frontend/src/services/`. Use React-Bootstrap and Bootstrap utility classes only, with no new dependency, no backend edits, no `App.tsx` edits, and no custom media queries.

**Tech Stack:** Create React App, React 18, TypeScript 4.9, React Router 6, React-Bootstrap, Bootstrap 5, native `fetch`, React Testing Library, `react-scripts`.

---

## Context From AGENTS.md

- `frontend/src/App.js` is the active router; `frontend/src/App.tsx` is unused and must not be edited.
- New page-level components belong in `frontend/src/components/` unless a deeper split is approved.
- New HTTP helpers belong in `frontend/src/services/` when they keep components thin.
- UI must use React-Bootstrap and Bootstrap utilities only.
- User-facing copy must be Spanish; identifiers should be English.
- Existing `Positions.tsx` uses mock data; this plan only adds IDs to that mock data so the existing button can navigate.
- Verification should use `npx react-scripts test --watchAll=false` and `npx tsc --noEmit` from `frontend/`; do not rely on `npm test`.

## File Structure

- Modify `frontend/src/App.js`: import the new page and add `<Route path="/positions/:id" ... />`.
- Modify `frontend/src/components/Positions.tsx`: add `id` to mock positions and wire the existing `Ver proceso` button to navigate to `/positions/{id}`.
- Create `frontend/src/services/positionService.ts`: fetch interview-flow and candidate data from the existing backend endpoints.
- Create `frontend/src/components/PositionProcessKanban.tsx`: route page that reads `id`, fetches both datasets, and renders the Kanban board.
- Create `frontend/src/components/PositionProcessKanban.test.tsx`: tests for loading, success, grouping, empty states, and fetch error behavior.

## Data Contracts

Use these response shapes based on the backend implementation and OpenAPI spec:

```ts
type InterviewStep = {
  id: number;
  interviewFlowId: number;
  interviewTypeId: number;
  name: string;
  orderIndex: number;
};

type InterviewFlowResponse = {
  interviewFlow: {
    positionName: string;
    interviewFlow: {
      id: number;
      description: string | null;
      interviewSteps: InterviewStep[];
    };
  };
};

type PositionCandidate = {
  id: number;
  applicationId: number;
  fullName: string;
  currentInterviewStep: string;
  averageScore: number;
};
```

## Task 1: Add Position API Service

**Files:**
- Create: `frontend/src/services/positionService.ts`
- Test indirectly through: `frontend/src/components/PositionProcessKanban.test.tsx`

- [ ] **Step 1: Create strict response types and API helpers**

Implement the service with native `fetch` to avoid relying on undeclared `axios` and to keep the hard-coded backend URL pattern already used in the app.

```ts
const API_BASE_URL = 'http://localhost:3010';

export type InterviewStep = {
  id: number;
  interviewFlowId: number;
  interviewTypeId: number;
  name: string;
  orderIndex: number;
};

export type InterviewFlowResponse = {
  interviewFlow: {
    positionName: string;
    interviewFlow: {
      id: number;
      description: string | null;
      interviewSteps: InterviewStep[];
    };
  };
};

export type PositionCandidate = {
  id: number;
  applicationId: number;
  fullName: string;
  currentInterviewStep: string;
  averageScore: number;
};

const parseJsonResponse = async <T>(response: Response, errorMessage: string): Promise<T> => {
  if (!response.ok) {
    throw new Error(errorMessage);
  }

  const data: T = await response.json();

  return data;
};

export const getInterviewFlowByPosition = async (positionId: string): Promise<InterviewFlowResponse> => {
  const response = await fetch(`${API_BASE_URL}/position/${positionId}/interviewflow`);

  return parseJsonResponse<InterviewFlowResponse>(
    response,
    'No se pudo cargar el flujo de entrevistas.'
  );
};

export const getCandidatesByPosition = async (positionId: string): Promise<PositionCandidate[]> => {
  const response = await fetch(`${API_BASE_URL}/position/${positionId}/candidates`);

  return parseJsonResponse<PositionCandidate[]>(
    response,
    'No se pudieron cargar los candidatos.'
  );
};
```

- [ ] **Step 2: Confirm TypeScript accepts the service**

Run from `frontend/`:

```bash
npx tsc --noEmit
```

Expected: no errors related to `positionService.ts`.

## Task 2: Create Position Kanban Page

**Files:**
- Create: `frontend/src/components/PositionProcessKanban.tsx`
- Uses: `frontend/src/services/positionService.ts`

- [ ] **Step 1: Build the page component**

Create a route-driven component that reads `id` with `useParams`, loads interview flow and candidates in parallel, sorts steps by `orderIndex`, and groups candidates by `currentInterviewStep`.

```tsx
import React, { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Container, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import {
  getCandidatesByPosition,
  getInterviewFlowByPosition,
  InterviewStep,
  PositionCandidate,
} from '../services/positionService';

type PageState =
  | { status: 'loading' }
  | {
      status: 'success';
      positionName: string;
      steps: InterviewStep[];
      candidates: PositionCandidate[];
    }
  | { status: 'error'; message: string };

const groupCandidatesByStep = (
  candidates: PositionCandidate[]
): Record<string, PositionCandidate[]> =>
  candidates.reduce<Record<string, PositionCandidate[]>>((groups, candidate) => {
    const candidatesInStep = groups[candidate.currentInterviewStep] ?? [];

    return {
      ...groups,
      [candidate.currentInterviewStep]: [...candidatesInStep, candidate],
    };
  }, {});

const PositionProcessKanban: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [pageState, setPageState] = useState<PageState>({ status: 'loading' });

  useEffect(() => {
    let isMounted = true;

    const loadPositionProcess = async (): Promise<void> => {
      if (!id) {
        setPageState({ status: 'error', message: 'No se encontró la posición solicitada.' });
        return;
      }

      try {
        const [flowResponse, candidatesResponse] = await Promise.all([
          getInterviewFlowByPosition(id),
          getCandidatesByPosition(id),
        ]);

        if (!isMounted) {
          return;
        }

        const sortedSteps = [...flowResponse.interviewFlow.interviewFlow.interviewSteps].sort(
          (firstStep, secondStep) => firstStep.orderIndex - secondStep.orderIndex
        );

        setPageState({
          status: 'success',
          positionName: flowResponse.interviewFlow.positionName,
          steps: sortedSteps,
          candidates: candidatesResponse,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error
          ? error.message
          : 'No se pudo cargar el proceso de la posición.';

        setPageState({ status: 'error', message });
      }
    };

    loadPositionProcess();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (pageState.status === 'loading') {
    return (
      <Container className="mt-5 text-center">
        <Spinner animation="border" role="status" aria-label="Cargando proceso" />
        <p className="mt-3">Cargando proceso de entrevistas...</p>
      </Container>
    );
  }

  if (pageState.status === 'error') {
    return (
      <Container className="mt-5">
        <Alert variant="danger">{pageState.message}</Alert>
        <Link to="/positions" className="btn btn-secondary">
          Volver a posiciones
        </Link>
      </Container>
    );
  }

  const candidatesByStep = groupCandidatesByStep(pageState.candidates);

  return (
    <Container fluid className="mt-5 px-4">
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h2>{pageState.positionName}</h2>
          <p className="text-muted mb-0">Proceso de entrevistas por etapa</p>
        </div>
        <Link to="/positions" className="btn btn-outline-secondary">
          Volver
        </Link>
      </div>

      <Row className="g-3">
        {pageState.steps.map((step) => {
          const candidates = candidatesByStep[step.name] ?? [];

          return (
            <Col key={step.id} xs={12} md={6} lg={3}>
              <Card className="shadow-sm h-100">
                <Card.Header className="fw-bold">
                  {step.name}
                  <Badge bg="success" className="ms-2">
                    {candidates.length}
                  </Badge>
                </Card.Header>
                <Card.Body className="bg-light">
                  {candidates.length === 0 ? (
                    <p className="text-muted mb-0">Sin candidatos en esta etapa.</p>
                  ) : (
                    candidates.map((candidate) => (
                      <Card key={candidate.applicationId} className="mb-3">
                        <Card.Body>
                          <Card.Title className="h6">{candidate.fullName}</Card.Title>
                          <Badge bg="success">
                            {candidate.averageScore.toFixed(1)}
                          </Badge>
                        </Card.Body>
                      </Card>
                    ))
                  )}
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>
    </Container>
  );
};

export default PositionProcessKanban;
```

- [ ] **Step 2: Confirm the page is accessible by structure**

Check the component manually before testing:

- Loading state exposes `role="status"` and an accessible label.
- Error state uses `Alert` and provides a keyboard-reachable link back to positions.
- Candidate cards do not rely on score color alone because the numeric score is visible.
- Buttons/links are native Bootstrap-compatible interactive elements.

## Task 3: Add Route and Wire the Existing Button

**Files:**
- Modify: `frontend/src/App.js`
- Modify: `frontend/src/components/Positions.tsx`

- [ ] **Step 1: Add the new route in `App.js`**

```jsx
import PositionProcessKanban from './components/PositionProcessKanban';
```

Then add the route inside the existing `<Routes>` block:

```jsx
<Route path="/positions/:id" element={<PositionProcessKanban />} />
```

- [ ] **Step 2: Add IDs to mock positions and wire `Ver proceso`**

Update the `Position` type and mock data:

```tsx
type Position = {
    id: number;
    title: string;
    manager: string;
    deadline: string;
    status: 'Abierto' | 'Contratado' | 'Cerrado' | 'Borrador';
};

const mockPositions: Position[] = [
    { id: 1, title: 'Senior Backend Engineer', manager: 'John Doe', deadline: '2024-12-31', status: 'Abierto' },
    { id: 2, title: 'Junior Android Engineer', manager: 'Jane Smith', deadline: '2024-11-15', status: 'Contratado' },
    { id: 3, title: 'Product Manager', manager: 'Alex Jones', deadline: '2024-07-31', status: 'Borrador' }
];
```

Use a stable key and keep `Ver proceso` as a button that navigates with React Router:

```tsx
<Col md={4} key={position.id} className="mb-4">
```

```tsx
<Button variant="primary" onClick={() => navigate(`/positions/${position.id}`)}>
    Ver proceso
</Button>
```

Also add `useNavigate` to the existing import and initialize it inside the component:

```tsx
import { useNavigate } from 'react-router-dom';
```

```tsx
const navigate = useNavigate();
```

Place it as the first statement inside `const Positions: React.FC = () => { ... }`. Keep the existing `return` block unchanged except for the stable `key` and the `Ver proceso` button shown above.

- [ ] **Step 3: Confirm the click path**

Manual check in the browser:

- Open `/positions`.
- Click `Ver proceso` on the first position.
- Expected URL: `/positions/1`.
- Expected page title: `Senior Backend Engineer` once API responses load.

## Task 4: Add React Testing Library Coverage

**Files:**
- Create: `frontend/src/components/PositionProcessKanban.test.tsx`

- [ ] **Step 1: Mock `fetch` at the network boundary**

Use `MemoryRouter` and `Routes` so `useParams` receives the same route shape as the real app.

```tsx
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PositionProcessKanban from './PositionProcessKanban';

const renderPage = (): void => {
  render(
    <MemoryRouter initialEntries={['/positions/1']}>
      <Routes>
        <Route path="/positions/:id" element={<PositionProcessKanban />} />
      </Routes>
    </MemoryRouter>
  );
};

beforeEach(() => {
  jest.restoreAllMocks();
});
```

- [ ] **Step 2: Test successful grouping**

```tsx
it('muestra candidatos agrupados por etapa de entrevista', async () => {
  jest.spyOn(global, 'fetch')
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        interviewFlow: {
          positionName: 'Senior Backend Engineer',
          interviewFlow: {
            id: 1,
            description: 'Backend flow',
            interviewSteps: [
              { id: 2, interviewFlowId: 1, interviewTypeId: 2, name: 'Entrevista técnica', orderIndex: 2 },
              { id: 1, interviewFlowId: 1, interviewTypeId: 1, name: 'Llamada telefónica', orderIndex: 1 },
            ],
          },
        },
      }),
    } as Response)
    .mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          id: 10,
          applicationId: 100,
          fullName: 'John Doe',
          currentInterviewStep: 'Llamada telefónica',
          averageScore: 3,
        },
        {
          id: 11,
          applicationId: 101,
          fullName: 'Jane Smith',
          currentInterviewStep: 'Entrevista técnica',
          averageScore: 4,
        },
      ],
    } as Response);

  renderPage();

  expect(screen.getByLabelText('Cargando proceso')).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Senior Backend Engineer' })).toBeInTheDocument();
  expect(screen.getByText('Llamada telefónica')).toBeInTheDocument();
  expect(screen.getByText('Entrevista técnica')).toBeInTheDocument();
  expect(screen.getByText('John Doe')).toBeInTheDocument();
  expect(screen.getByText('Jane Smith')).toBeInTheDocument();

  await waitFor(() => {
    expect(global.fetch).toHaveBeenCalledWith('http://localhost:3010/position/1/interviewflow');
    expect(global.fetch).toHaveBeenCalledWith('http://localhost:3010/position/1/candidates');
  });
});
```

- [ ] **Step 3: Test empty column state**

```tsx
it('muestra un mensaje cuando una etapa no tiene candidatos', async () => {
  jest.spyOn(global, 'fetch')
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        interviewFlow: {
          positionName: 'Senior Backend Engineer',
          interviewFlow: {
            id: 1,
            description: null,
            interviewSteps: [
              { id: 1, interviewFlowId: 1, interviewTypeId: 1, name: 'Llamada telefónica', orderIndex: 1 },
            ],
          },
        },
      }),
    } as Response)
    .mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    } as Response);

  renderPage();

  expect(await screen.findByText('Sin candidatos en esta etapa.')).toBeInTheDocument();
});
```

- [ ] **Step 4: Test fetch error state**

```tsx
it('muestra error cuando no se puede cargar el flujo', async () => {
  jest.spyOn(global, 'fetch')
    .mockResolvedValueOnce({
      ok: false,
      json: async () => ({}),
    } as Response)
    .mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    } as Response);

  renderPage();

  expect(await screen.findByText('No se pudo cargar el flujo de entrevistas.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Volver a posiciones' })).toHaveAttribute('href', '/positions');
});
```

- [ ] **Step 5: Run component tests**

Run from `frontend/`:

```bash
npx react-scripts test --watchAll=false --testPathPattern=PositionProcessKanban.test.tsx
```

Expected: all tests pass.

## Task 5: Verify Full Frontend

**Files:**
- No new files; verification only.

- [ ] **Step 1: Type-check the frontend**

Run from `frontend/`:

```bash
npx tsc --noEmit
```

Expected: TypeScript completes with zero errors.

- [ ] **Step 2: Run the CRA test runner**

Run from `frontend/`:

```bash
npx react-scripts test --watchAll=false
```

Expected: all discovered tests pass.

- [ ] **Step 3: Manual browser check**

Run the frontend and backend separately, then check:

- `/positions` renders the current positions list.
- The first `Ver proceso` button navigates to `/positions/1`.
- The page shows interview-flow columns ordered by `orderIndex`.
- Candidate cards appear under the column matching `currentInterviewStep`.
- Empty columns show `Sin candidatos en esta etapa.`.
- API errors show a Spanish danger alert and a link back to `/positions`.

## Out Of Scope

- Do not modify `backend/`, Prisma, Docker, or root environment files.
- Do not replace mock positions with a live positions list.
- Do not add drag-and-drop behavior; the requested page is a read-only Kanban visualization.
- Do not add a new Kanban/canvas dependency.
- Do not introduce custom CSS media queries or a new styling system.
