import { createFileRoute, redirect } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'

export const Route = createFileRoute('/login')({
  component: LoginPage,
  // If already logged in, redirect to home
  beforeLoad: async ({ context }) => {
    if (context.session) {
      throw redirect({ to: '/' })
    }
  },
})

function LoginPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = () => {
    setIsLoading(true)
    setError(null)
    
    // Redirect to OAuth endpoint
    window.location.href = '/api/auth/login'
  }

  return (
    <div className="flex items-center justify-center min-h-[80vh] w-full">
      <div className="w-full max-w-md bg-surface p-8 rounded-[2rem] shadow-none relative overflow-hidden">
        
        <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-primary-container rounded-full flex items-center justify-center mb-8 text-primary">
                <div className="w-10 h-10 bg-primary rounded-full" />
            </div>

            <h1 className="text-4xl font-bold text-foreground mb-3 tracking-tight">Welcome Back</h1>
            <p className="text-outline-variant mb-10 text-lg">Sign in to manage your VPS infrastructure</p>

            {error && (
              <div className="w-full mb-4 p-4 bg-error-container text-on-error-container rounded-xl text-sm">
                {error}
              </div>
            )}

            <button
                onClick={handleLogin}
                disabled={isLoading}
                className="w-full py-5 rounded-full bg-primary text-primary-foreground font-bold text-xl hover:brightness-105 active:scale-95 transition-all shadow-none flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
            >
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                    <div className="w-6 h-6 bg-primary-foreground rounded-full flex items-center justify-center">
                         <span className="font-bold text-primary text-xs">G</span>
                    </div>
                )}
                {isLoading ? 'Redirecting...' : 'Continue with Google'}
            </button>
            
            <p className="mt-8 text-sm text-outline-variant">
                By continuing, you agree to our Terms of Service and Privacy Policy.
            </p>
        </div>
      </div>
    </div>
  )
}
