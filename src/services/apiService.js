const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      error: 'Unable to reach the backend API server. Verify the app is running and network access is enabled.',
    };
  }

  let payload = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await res.text();
    payload = text ? { message: text } : null;
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      code: payload?.code || 'API_ERROR',
      error: payload?.error || payload?.message || `Request failed (${res.status}).`,
      data: payload,
    };
  }

  return {
    ok: true,
    status: res.status,
    ...(payload || {}),
  };
}

export function checkDbHealth() {
  return apiRequest('/health');
}

export function loginApi({ username, password, expectedRole }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { username, password, expectedRole },
  });
}

export function logoutApi() {
  return apiRequest('/auth/logout', { method: 'POST' });
}

export function fetchMeApi() {
  return apiRequest('/auth/me');
}

export function fetchBootstrapApi() {
  return apiRequest('/bootstrap');
}

export function fetchStorageStatsApi() {
  return apiRequest('/storage-stats');
}

export function downloadBackupApi() {
  return apiRequest('/backup');
}
