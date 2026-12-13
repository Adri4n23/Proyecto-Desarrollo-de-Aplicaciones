/** Cliente HTTP pequeño para la API de Django REST Framework. */

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const SESSION_KEY = 'nexusreal.session'

function endpoint(path) {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function getSession() {
  const storedSession = sessionStorage.getItem(SESSION_KEY)
  if (!storedSession) return null

  try {
    return JSON.parse(storedSession)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    sessionStorage.removeItem(SESSION_KEY)
    return null
  }
}

export function saveSession(tokens) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(tokens))
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
}

async function refreshSession() {
  const session = getSession()
  if (!session?.refresh) return false

  const response = await fetch(endpoint('/token/refresh/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: session.refresh }),
  })

  if (!response.ok) {
    clearSession()
    return false
  }

  const tokens = await response.json()
  if (!tokens.access) {
    clearSession()
    return false
  }

  saveSession({
    access: tokens.access,
    refresh: tokens.refresh || session.refresh,
  })
  return true
}

async function responseError(response) {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    return `La API respondió con el estado ${response.status}.`
  }
  const body = await response.json()

  if (body && typeof body === 'object' && !Array.isArray(body) && body.detail) {
    return String(body.detail)
  }
  if (!body || typeof body !== 'object') return `La API respondió con el estado ${response.status}.`
  return Object.entries(body)
    .map(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(' ') : String(messages)
      return `${field}: ${text}`
    })
    .join(' ')
}

async function sendRequest(path, options, retry) {
  const { auth = true, ...fetchOptions } = options
  const headers = new Headers(fetchOptions.headers || {})
  const session = getSession()

  if (auth && session?.access) headers.set('Authorization', `Bearer ${session.access}`)

  let body = fetchOptions.body
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(body)
  }

  const response = await fetch(endpoint(path), { ...fetchOptions, headers, body })
  if (response.status === 401 && retry && auth && session?.refresh) {
    if (await refreshSession()) return sendRequest(path, options, false)
    window.dispatchEvent(new Event('nexusreal:session-expired'))
  }

  if (!response.ok) throw new Error(await responseError(response))
  if (response.status === 204) return null
  return response.json()
}

export function apiRequest(path, options = {}) {
  return sendRequest(path, options, true)
}
