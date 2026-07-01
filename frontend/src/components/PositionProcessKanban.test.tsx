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

it('muestra candidatos agrupados por etapa de entrevista', async () => {
  jest
    .spyOn(global, 'fetch')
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

it('muestra un mensaje cuando una etapa no tiene candidatos', async () => {
  jest
    .spyOn(global, 'fetch')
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

it('muestra error cuando no se puede cargar el flujo', async () => {
  jest
    .spyOn(global, 'fetch')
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
