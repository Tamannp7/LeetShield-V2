export interface ExtensionAuthState {
  token: string | null;
  accountId: string | null;
  apiBaseUrl: string;
  dashboardUrl: string;
  leetcodeUsername: string | null;
}

const DEFAULT_API_URL = 'http://localhost:5000/api';
const DEFAULT_DASHBOARD_URL = 'http://localhost:5173';

export async function getAuthState(): Promise<ExtensionAuthState> {
  const result = await chrome.storage.local.get([
    'token',
    'accountId',
    'apiBaseUrl',
    'dashboardUrl',
    'leetcodeUsername',
  ]);

  return {
    token: (result.token as string) || null,
    accountId: (result.accountId as string) || null,
    apiBaseUrl: (result.apiBaseUrl as string) || DEFAULT_API_URL,
    dashboardUrl: (result.dashboardUrl as string) || DEFAULT_DASHBOARD_URL,
    leetcodeUsername: (result.leetcodeUsername as string) || null,
  };
}

export async function setAuthState(partial: Partial<ExtensionAuthState>): Promise<void> {
  await chrome.storage.local.set(partial);
}

export async function clearAuthState(): Promise<void> {
  await chrome.storage.local.remove(['token', 'leetcodeUsername','accountId']);
}
