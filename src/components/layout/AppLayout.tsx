import { Sidebar } from './Sidebar'
import { useLocation } from '@tanstack/react-router'

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const isLoginPage = location.pathname === '/login'

  return (
    <div className="min-h-screen bg-background text-foreground flex selection:bg-primary selection:text-primary-foreground">
      {!isLoginPage && <Sidebar />}
      <main className={`flex-1 transition-all duration-300 p-6 lg:p-8 ${!isLoginPage ? 'ml-[7rem] lg:ml-[21rem]' : ''}`}>
        <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
          {children}
        </div>
      </main>
    </div>
  )
}

