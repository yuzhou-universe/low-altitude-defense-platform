const API_BASE = import.meta.env.VITE_API_BASE ?? '/api'

export const TOKEN_KEY = 'low-altitude-defense-token'
export const USER_KEY = 'low-altitude-defense-user'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getStoredToken(): string {
  return localStorage.getItem(TOKEN_KEY) ?? ''
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('无法连接本地 API，请确认 FastAPI 服务已启动', 0)
  }

  const contentType = response.headers.get('content-type') ?? ''
  const data = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }

    let message = data?.detail ?? `请求失败（${response.status}）`
    if (Array.isArray(message)) {
      message = message.map((item: { msg?: string }) => item.msg ?? '参数错误').join('；')
    }
    throw new ApiError(String(message), response.status)
  }

  return data as T
}
