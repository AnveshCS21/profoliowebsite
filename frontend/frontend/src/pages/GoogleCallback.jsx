import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function GoogleCallback() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { handleGoogleCallback } = useAuth()
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    const processCallback = async () => {
      const code = searchParams.get('code')
      const errorParam = searchParams.get('error')

      if (errorParam) {
        setStatus('error')
        setError('Google authentication was cancelled')
        setTimeout(() => navigate('/login'), 3000)
        return
      }

      if (!code) {
        setStatus('error')
        setError('No authorization code received')
        setTimeout(() => navigate('/login'), 3000)
        return
      }

      try {
        const result = await handleGoogleCallback(code)

        if (result.success) {
          setStatus('success')
          setTimeout(() => navigate('/admin'), 2000)
        } else {
          setStatus('error')
          setError(result.error)
          setTimeout(() => navigate('/login'), 3000)
        }
      } catch (err) {
        setStatus('error')
        setError('Authentication failed. Please try again.')
        setTimeout(() => navigate('/login'), 3000)
      }
    }

    processCallback()
  }, [searchParams, handleGoogleCallback, navigate])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto mb-6" />
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              Completing sign in...
            </h2>
            <p className="text-muted">Please wait while we verify your account</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-success" />
            </div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              Sign in successful!
            </h2>
            <p className="text-muted">Redirecting to dashboard...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10 text-danger" />
            </div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              Authentication failed
            </h2>
            <p className="text-muted mb-4">{error}</p>
            <p className="text-sm text-muted">Redirecting to login...</p>
          </>
        )}
      </div>
    </div>
  )
}
