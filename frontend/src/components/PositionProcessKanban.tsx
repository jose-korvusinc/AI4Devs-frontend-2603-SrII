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

        const message =
          error instanceof Error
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
                          <Badge bg="success">{candidate.averageScore.toFixed(1)}</Badge>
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
