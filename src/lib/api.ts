export const UNAUTHORIZED_EVENT = 'delta:unauthorized';

const TAB_TOKEN_STORAGE_KEY = 'delta_tab_token';
const LAST_ACTIVITY_STORAGE_KEY = 'delta_last_activity';

let inMemoryTabToken: string | null = null;

export interface UnauthorizedEventDetail {
  code?: string;
  message?: string;
}

export function getTabToken(): string | null {
  if (inMemoryTabToken) return inMemoryTabToken;
  try {
    const stored = window.sessionStorage.getItem(TAB_TOKEN_STORAGE_KEY);
    if (stored) {
      inMemoryTabToken = stored;
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted modes
  }
  return null;
}

export function setTabToken(token: string | null) {
  inMemoryTabToken = token;
  try {
    if (token) {
      window.sessionStorage.setItem(TAB_TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TAB_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getLastActivityAt(): number | null {
  try {
    const raw = window.sessionStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setLastActivityAt(timestamp: number | null) {
  try {
    if (timestamp !== null) {
      window.sessionStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(timestamp));
    } else {
      window.sessionStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearTabSessionStorage() {
  inMemoryTabToken = null;
  try {
    window.sessionStorage.removeItem(TAB_TOKEN_STORAGE_KEY);
    window.sessionStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function notifyUnauthorized(detail?: UnauthorizedEventDetail) {
  window.dispatchEvent(new CustomEvent<UnauthorizedEventDetail>(UNAUTHORIZED_EVENT, { detail }));
}

export async function apiFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const tabToken = getTabToken();
  if (tabToken && !headers.has('X-Tab-Token')) {
    headers.set('X-Tab-Token', tabToken);
  }

  const res = await fetch(input, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !input.startsWith('/api/auth/login')) {
    const payload = await res
      .clone()
      .json()
      .catch(() => null as UnauthorizedEventDetail | null);
    notifyUnauthorized({
      code: payload?.code,
      message: payload?.message,
    });
  }

  return res;
}
