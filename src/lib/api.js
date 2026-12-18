// Laravel origin. Empty (the default) = same origin: the SPA served by Laravel, or the
// Vite dev proxy. Set VITE_API_URL (e.g. https://lms.example.com) when the SPA is hosted
// elsewhere, such as Vercel; the backend then has to allow CORS with credentials.
export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE = `${API_ORIGIN}/api/v1`;
// Cookies (Laravel session) only travel cross-origin with 'include'.
export const API_CREDENTIALS = API_ORIGIN ? 'include' : 'same-origin';

let csrfTokenCache = null;

/**
 * Read Laravel boot data injected by resources/views/spa.blade.php (window.__LMS__).
 */
export function getBootData() {
  if (typeof window === 'undefined') return { user: null, blade: {} };
  return window.__LMS__ || { user: null, blade: {} };
}

/**
 * Update the cached CSRF token and keep <meta name="csrf-token"> in sync.
 */
export function setCsrfToken(token) {
  if (!token || typeof token !== 'string') return;
  csrfTokenCache = token;
  if (typeof document !== 'undefined') {
    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta) {
      meta.setAttribute('content', token);
    }
  }
}

/**
 * Resolve CSRF token from memory cache or <meta name="csrf-token">.
 */
export function getCsrfToken() {
  if (csrfTokenCache) return csrfTokenCache;
  if (typeof document !== 'undefined') {
    const meta = document.querySelector('meta[name="csrf-token"]');
    const content = meta?.getAttribute('content');
    if (content) {
      csrfTokenCache = content;
      return content;
    }
  }
  return null;
}

/**
 * Structured error thrown by apiFetch for HTTP >= 400 responses.
 */
export class ApiError extends Error {
  constructor(message, { status = 0, errors = null, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.data = data;
  }

  /** Return the first validation error message for a field, or null. */
  fieldError(field) {
    const list = this.errors?.[field];
    return Array.isArray(list) && list.length > 0 ? list[0] : null;
  }
}

function buildUrl(path, query) {
  const normalized = path.startsWith('http')
    ? path
    : `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;

  if (!query) return normalized;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      params.append(key, String(val));
    }
  });
  const qs = params.toString();
  return qs ? `${normalized}?${qs}` : normalized;
}

const BACKEND_DOWN_MESSAGE = import.meta.env.DEV
  ? 'Server backend (Laravel) tidak merespons. Pastikan "php artisan serve" berjalan di http://127.0.0.1:8000.'
  : 'Server sedang tidak dapat dihubungi. Coba lagi beberapa saat.';

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    // Non-JSON body (HTML error page, proxy error): never show raw HTML in the UI.
    const plain = text.trim();
    return plain.startsWith('<') || plain.length > 300 ? null : { message: plain };
  }
}

function extractErrorMessage(status, data) {
  if (data?.errors && typeof data.errors === 'object') {
    const firstKey = Object.keys(data.errors)[0];
    const firstMsg = Array.isArray(data.errors[firstKey]) ? data.errors[firstKey][0] : null;
    if (firstMsg) return firstMsg;
  }
  // Laravel's generic 500 text ("Server Error") hides the cause; the hint below is more useful.
  if (data?.message && !(status >= 500 && /^server error$/i.test(data.message))) return data.message;
  if (status === 401) return 'Sesi berakhir. Silakan login kembali.';
  if (status === 403) return 'Anda tidak memiliki akses ke fitur ini.';
  if (status === 419) return 'Token keamanan kedaluwarsa. Muat ulang halaman dan coba lagi.';
  if (status === 429) return 'Terlalu banyak permintaan. Coba lagi beberapa saat.';
  // Empty 500 from the Vite proxy, or 502/503/504: Laravel is not reachable.
  if (status === 0 || (status >= 500 && !data)) return BACKEND_DOWN_MESSAGE;
  if (status >= 500) return `Terjadi kesalahan di server (${status}). Cek storage/logs/laravel.log.`;
  return `Permintaan gagal (${status}).`;
}

/**
 * Core HTTP wrapper for Laravel session + CSRF JSON API (/api/v1/*).
 */
export async function apiFetch(path, options = {}) {
  const {
    method = 'GET',
    body,
    query,
    headers = {},
    retryOn419 = true,
  } = options;

  const upperMethod = method.toUpperCase();
  const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(upperMethod);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (isMutating && !getCsrfToken()) {
    await refreshSessionToken();
  }

  const finalHeaders = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...headers,
  };

  if (!isFormData && body !== undefined && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (isMutating) {
    const csrf = getCsrfToken();
    if (csrf) {
      finalHeaders['X-CSRF-TOKEN'] = csrf;
    }
  }

  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method: upperMethod,
      credentials: API_CREDENTIALS,
      headers: finalHeaders,
      body: body === undefined ? undefined : (isFormData || typeof body === 'string' ? body : JSON.stringify(body)),
    });
  } catch (networkError) {
    throw new ApiError(BACKEND_DOWN_MESSAGE, { status: 0, data: { cause: String(networkError) } });
  }

  if (response.status === 419 && retryOn419 && isMutating) {
    const refreshed = await refreshSessionToken();
    if (refreshed) {
      return apiFetch(path, { ...options, retryOn419: false });
    }
  }

  const data = await parseJsonSafe(response);

  if (data?.csrf) {
    setCsrfToken(data.csrf);
  }

  if (!response.ok) {
    throw new ApiError(extractErrorMessage(response.status, data), {
      status: response.status,
      errors: data?.errors || null,
      data,
    });
  }

  return data;
}

async function refreshSessionToken() {
  try {
    const res = await fetch(`${API_BASE}/me`, {
      method: 'GET',
      credentials: API_CREDENTIALS,
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    const data = await parseJsonSafe(res);
    if (data?.csrf) {
      setCsrfToken(data.csrf);
      return true;
    }
  } catch {
    // Ignore network error during token refresh; caller will surface failure.
  }
  return false;
}

export const api = {
  get: (path, query, options = {}) => apiFetch(path, { ...options, method: 'GET', query }),
  post: (path, body, options = {}) => apiFetch(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => apiFetch(path, { ...options, method: 'PUT', body }),
  delete: (path, options = {}) => apiFetch(path, { ...options, method: 'DELETE' }),
};

// ---- Auth & Public API helpers -------------------------------------------

export function fetchMe() {
  return api.get('/me');
}

export function loginRequest({ email, password, remember = false }) {
  return api.post('/login', { email, password, remember });
}

export function logoutRequest() {
  return api.post('/logout');
}

export function fetchPublicFaqs() {
  return api.get('/faq');
}
