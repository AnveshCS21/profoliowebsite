import React, { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [loading, setLoading] = useState(true)

  // Check authentication status on mount
  useEffect(() => {
    const checkAuth = async () => {
      const storedToken = localStorage.getItem('token')
      const storedUser = localStorage.getItem('user')

      if (storedToken && storedUser) {
        try {
          setToken(storedToken)
          setUser(JSON.parse(storedUser))
        } catch (error) {
          console.error('Auth check failed:', error)
          logout()
        }
      }
      setLoading(false)
    }

    checkAuth()
  }, [])

  // Login function
  const login = async (email, password) => {
    try {
      const response = await authAPI.login({ email, password })
      const { token: newToken, user: userData } = response.data

      localStorage.setItem('token', newToken)
      localStorage.setItem('user', JSON.stringify(userData))

      setToken(newToken)
      setUser(userData)

      return { success: true }
    } catch (error) {
      const message = error.response?.data?.detail || error.response?.data?.message || 'Login failed'
      return { success: false, error: message }
    }
  }

  // Register function
  const register = async (name, email, password) => {
    try {
      const response = await authAPI.register({ name, email, password })
      const { token: newToken, user: userData } = response.data

      localStorage.setItem('token', newToken)
      localStorage.setItem('user', JSON.stringify(userData))

      setToken(newToken)
      setUser(userData)

      return { success: true }
    } catch (error) {
      const message = error.response?.data?.detail || error.response?.data?.message || 'Registration failed'
      return { success: false, error: message }
    }
  }

  // Handle Google OAuth callback
  const handleGoogleCallback = async (code) => {
    try {
      const response = await authAPI.googleCallback(code)
      const { token: newToken, user: userData } = response.data

      localStorage.setItem('token', newToken)
      localStorage.setItem('user', JSON.stringify(userData))

      setToken(newToken)
      setUser(userData)

      return { success: true }
    } catch (error) {
      console.error('Google Auth Callback Error:', error);
      const message = error.response?.data?.detail || error.response?.data?.message || 'Google authentication failed'
      return { success: false, error: message }
    }
  }

  // Logout function
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }

  // Check if user is authenticated
  const isAuthenticated = !!token && !!user

  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    handleGoogleCallback
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
