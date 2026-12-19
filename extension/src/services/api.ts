import { getAuthState } from './storage';

export interface SubmissionPayload {
  leetcodeSubmissionId: string;
  questionId: string;
  questionTitle: string;
  questionSlug: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard' | 'Unknown';
  language: string;
  sourceCode?: string;
  submittedAt?: string;
  timestampSource?: 'leetcode'|'observed'|'captured';
  verdict: string;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}, expectedToken?:string
): Promise<T> {
  const { token, apiBaseUrl } = await getAuthState();
  if(expectedToken && token!==expectedToken)throw new Error('Account changed; sync paused');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    signal: options.signal || AbortSignal.timeout(90000),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw Object.assign(new Error(body.error || `Request failed with status ${response.status}`),{status:response.status});
  }

  return response.json() as Promise<T>;
}

export async function sendSubmission(payload: SubmissionPayload, expectedToken?:string) {
  return apiRequest<{
    duplicateEvent: boolean;
    submission: {
      _id: string;
      classification: string;
      similarityScore: number;
    };
  }>('/extension/submissions', {
    method: 'POST',
    body: JSON.stringify(payload),
  },expectedToken);
}

export async function fetchExtensionStatus() {
  return apiRequest<{
    connected: boolean;
    accountId: string;
    leetcodeUsername: string | null;
    lastSync: string | null;
    today: { total: number; unique: number; duplicates: number; unavailable?:number };
    latestDuplicate: {
      id: string;
      questionTitle: string;
      questionSlug: string;
      classification: string;
      similarityScore: number;
      submittedAt: string;
    } | null;
  }>('/extension/status');
}
