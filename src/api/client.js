const DEFAULT_BASE = import.meta.env.VITE_API_BASE_URL || 'https://3.26.215.216:5000/api/v1'

export const apiConfig = {
  getBaseUrl() {
    return localStorage.getItem('sibms_api_base') || DEFAULT_BASE
  },
  setBaseUrl(url) {
    localStorage.setItem('sibms_api_base', url)
  },
  getToken() {
    return localStorage.getItem('sibms_access_token') || sessionStorage.getItem('sibms_access_token') || ''
  },
  getRefreshToken() {
    return localStorage.getItem('sibms_refresh_token') || sessionStorage.getItem('sibms_refresh_token') || ''
  },
  setTokens(accessToken, refreshToken, remember = true) {
    const store = remember ? localStorage : sessionStorage
    const other = remember ? sessionStorage : localStorage
    other.removeItem('sibms_access_token')
    other.removeItem('sibms_refresh_token')
    if (accessToken) store.setItem('sibms_access_token', accessToken)
    if (refreshToken) store.setItem('sibms_refresh_token', refreshToken)
  },
  clearTokens() {
    localStorage.removeItem('sibms_access_token')
    localStorage.removeItem('sibms_refresh_token')
    sessionStorage.removeItem('sibms_access_token')
    sessionStorage.removeItem('sibms_refresh_token')
  }
}

export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR', details = null) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

async function tryRefreshToken() {
  const refresh = apiConfig.getRefreshToken()
  if (!refresh) return false
  try {
    const res = await fetch(`${apiConfig.getBaseUrl()}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh })
    })
    if (!res.ok) return false
    const json = await res.json()
    const payload = json?.data ?? json
    if (payload?.access_token) {
      const remember = Boolean(localStorage.getItem('sibms_refresh_token'))
      apiConfig.setTokens(payload.access_token, payload.refresh_token || refresh, remember)
      return true
    }
    return false
  } catch {
    return false
  }
}

export async function request(method, endpoint, options = {}) {
  const { body = null, params = null, auth = true, retry = true } = options
  let path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`

  if (params) {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
    })
    const q = qs.toString()
    if (q) path += (path.includes('?') ? '&' : '?') + q
  }

  const token = apiConfig.getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`
  }

  let res
  try {
    res = await fetch(`${apiConfig.getBaseUrl()}${path}`, {
      method,
      headers,
      body: body !== null && method !== 'GET' ? JSON.stringify(body) : undefined
    })
  } catch (err) {
    throw new ApiError(
      `Cannot connect to API server at ${apiConfig.getBaseUrl()}`,
      0,
      'NETWORK_ERROR',
      err?.message || null
    )
  }

  if (res.status === 401 && auth && retry && path !== '/auth/login' && path !== '/auth/refresh') {
    const refreshed = await tryRefreshToken()
    if (refreshed) {
      return request(method, endpoint, { body, params, auth, retry: false })
    }
  }

  if (res.status === 204) {
    return { success: true, data: null, message: 'No content' }
  }

  const contentType = res.headers.get('content-type') || ''
  const json = contentType.includes('application/json') ? await res.json() : null

  if (!res.ok || json?.success === false) {
    throw new ApiError(
      json?.message || json?.detail || `Request failed with status ${res.status}`,
      res.status,
      json?.error?.code || 'HTTP_ERROR',
      json?.error?.details || null
    )
  }

  return json || { success: true, data: null }
}
