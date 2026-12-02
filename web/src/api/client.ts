import type {
  AnswerAction,
  AnswerResponse,
  CreateRunResponse,
  Difficulty,
  FinishReason,
  FinishResponse,
  QuestionsResponse,
  RankingResponse,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/$/, "");

interface ErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, init);
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "サーバーに接続できませんでした。通信環境を確認してください。",
    );
  }

  if (!response.ok) {
    let body: ErrorBody | null = null;
    try {
      body = (await response.json()) as ErrorBody;
    } catch {
      body = null;
    }
    throw new ApiClientError(
      response.status,
      body?.error?.code ?? "REQUEST_FAILED",
      body?.error?.message ?? "リクエストに失敗しました",
    );
  }

  return (await response.json()) as T;
}

function jsonInit(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  };
}

export const api = {
  createRun(input: {
    nickname: string;
    difficulty: Difficulty;
    player_id: string;
  }): Promise<CreateRunResponse> {
    return request<CreateRunResponse>("/api/runs", jsonInit("POST", input));
  },

  getQuestions(runId: string, limit: number): Promise<QuestionsResponse> {
    return request<QuestionsResponse>(
      `/api/runs/${encodeURIComponent(runId)}/questions?limit=${limit}`,
    );
  },

  answer(
    runId: string,
    input: {
      question_id: number;
      action: AnswerAction;
      response_ms: number;
    },
  ): Promise<AnswerResponse> {
    return request<AnswerResponse>(
      `/api/runs/${encodeURIComponent(runId)}/answers`,
      jsonInit("POST", input),
    );
  },

  finish(
    runId: string,
    input: { reason: FinishReason; question_id?: number },
  ): Promise<FinishResponse> {
    return request<FinishResponse>(
      `/api/runs/${encodeURIComponent(runId)}/finish`,
      jsonInit("POST", input),
    );
  },

  getRanking(
    difficulty: Difficulty,
    playerId?: string,
  ): Promise<RankingResponse> {
    const params = new URLSearchParams({
      difficulty: String(difficulty),
      limit: "100",
    });
    if (playerId) {
      params.set("player_id", playerId);
    }
    return request<RankingResponse>(`/api/rankings?${params.toString()}`);
  },
};
