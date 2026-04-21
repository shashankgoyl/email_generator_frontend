import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({ baseURL: API_BASE })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Auth
export const login = (email, password) => {
  const form = new URLSearchParams()
  form.append('username', email)
  form.append('password', password)
  return api.post('/login', form, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
}

// Email
export const fetchThreads = (data) => api.post('/fetch-threads', data)
export const generateEmail = (data) => api.post('/generate-email', data)
export const generateMultiple = (data) => api.post('/generate-multiple', data)

// History
export const getHistory = (limit = 50) => api.get(`/history?limit=${limit}`)
export const getSessionById = (id) => api.get(`/history/${id}`)
export const updateSession = (id, data) => api.put(`/history/${id}`, data)
export const deleteSession = (id) => api.delete(`/history/${id}`)
export const clearHistory = () => api.post('/history/clear')

// Stats
export const getStats = () => api.get('/stats')
export const getHealth = () => api.get('/health')

// Admin (uses X-Admin-Key header)
const adminHeaders = () => ({ 'X-Admin-Key': localStorage.getItem('adminKey') || '' })
export const adminListUsers = () => api.get('/admin/users', { headers: adminHeaders() })
export const adminAddUser = (email, password) =>
  api.post('/admin/users', { email, password }, { headers: adminHeaders() })
export const adminDeleteUser = (email) =>
  api.delete(`/admin/users/${encodeURIComponent(email)}`, { headers: adminHeaders() })
export const adminResetPassword = (email, new_password) =>
  api.post(`/admin/users/${encodeURIComponent(email)}/reset-password`, { new_password }, { headers: adminHeaders() })

// Gmail
export const getGmailAuthUrl = () => api.get('/gmail/auth-url')
export const gmailCompleteAuth = (code) => api.post(`/gmail/complete-auth?code=${encodeURIComponent(code)}`)

export default api
