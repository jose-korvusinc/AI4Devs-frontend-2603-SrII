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
