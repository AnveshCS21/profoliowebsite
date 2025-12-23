import axios from 'axios'

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.hash = '#/login'
    }
    return Promise.reject(error)
  }
)

// Auth API calls
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleAuth: () => `${api.defaults.baseURL}/auth/google`,
  googleCallback: (code) => api.get(`/auth/google/callback?code=${code}`),
  getProfile: () => api.get('/auth/profile')
}

export const profileAPI = {
  get: () => api.get('/profile'),
  getPublic: () => api.get('/profile/public'),
  update: (data) => api.post('/profile', data),
  uploadResume: (formData) => api.post('/profile/upload-resume', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  uploadPhoto: (formData) => api.post('/profile/upload-photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  downloadCV: () => api.get('/profile/download-cv', { responseType: 'blob' }),
  downloadCVPublic: () => api.get('/profile/download-cv-public', { responseType: 'blob' })
}

// Projects API calls
export const projectsAPI = {
  getAll: (page = 1, limit = 6) => api.get(`/projects?page=${page}&limit=${limit}`),
  getOne: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  softDelete: (id) => api.patch(`/projects/${id}/soft-delete`),
  bulkUpload: (data) => api.post('/projects/bulk', data)
}

// Contact API calls
export const contactAPI = {
  send: (data) => api.post('/contact', data),
  getAll: () => api.get('/contact'),
  delete: (id) => api.delete(`/contact/${id}`)
}

// Dashboard API calls (GraphQL)
export const dashboardAPI = {
  getStats: () => api.post('/graphql', {
    query: `
      query {
        dashboardStats {
          totalProjects
          totalViews
          totalContacts
          recentProjects {
            id
            title
            views
            createdAt
          }
        }
      }
    `
  })
}

export default api
