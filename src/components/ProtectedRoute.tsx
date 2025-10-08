import { useEffect } from 'react'
import { useAppStore } from '../store/appStore'
import AuthPage from './AuthPage'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, authLoading, checkAuthStatus, user } = useAppStore()
  
  // Check auth status on mount
  useEffect(() => {
    checkAuthStatus()
  }, [checkAuthStatus])
  
  // Show loading spinner while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500 mb-4"></div>
          <p className="text-gray-300 text-lg">Loading Nyx Vision...</p>
        </div>
      </div>
    )
  }
  
  // Show auth page if not authenticated
  if (!isAuthenticated || !user) {
    return <AuthPage />
  }
  
  // User is authenticated, show protected content
  return <>{children}</>
}
