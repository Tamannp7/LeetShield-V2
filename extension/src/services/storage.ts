export interface ExtensionAuthState {
  token: string | null;
  consent: boolean;
  accountId: string | null;
  apiBaseUrl: string;
  dashboardUrl: string;
  leetcodeUsername: string | null;
}

export const DEFAULT_API_URL = 'https://leetshield-v2-backend.onrender.com/api';
export const DEFAULT_DASHBOARD_URL = 'https://leet-shield-v2.vercel.app';

export async function getAuthState(): Promise<ExtensionAuthState> {
  const result = await chrome.storage.local.get([
    'token',
    'consent',
    'accountId',
    'apiBaseUrl',
    'dashboardUrl',
    'leetcodeUsername',
  ]);

  return {
    token: (result.token as string) || null,
    consent: result.consent === true,
    accountId: (result.accountId as string) || null,
    apiBaseUrl: DEFAULT_API_URL,
    dashboardUrl: DEFAULT_DASHBOARD_URL,
    leetcodeUsername: (result.leetcodeUsername as string) || null,
  };
}

export async function setAuthState(partial: Partial<ExtensionAuthState>): Promise<void> {
  await chrome.storage.local.set(partial);
}

export async function clearAuthState(): Promise<void> {
  await chrome.storage.local.remove(['token', 'leetcodeUsername','accountId','consent']);
}
