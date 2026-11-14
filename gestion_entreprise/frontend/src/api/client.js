import axios from 'axios'
import { SESSION_KEY } from '../data/seed'

const baseURL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000/api'

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: { Accept: 'application/json' },
})

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

api.interceptors.request.use((request) => {
  const session = readSession()
  if (session?.token) {
    request.headers.Authorization = `Bearer ${session.token}`
  }
  return request
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem(SESSION_KEY)
      window.dispatchEvent(new Event('psytech:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function apiErrorMessage(
  error,
  fallback = 'Une erreur est survenue. Réessayez.',
) {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.code === 'ERR_NETWORK') {
    return 'Serveur indisponible. Vérifiez que l’API est démarrée.'
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Le serveur met trop de temps à répondre.'
  }
  return fallback
}
