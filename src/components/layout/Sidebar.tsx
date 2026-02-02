import { Link, useRouteContext } from '@tanstack/react-router'
import { LayoutDashboard, Server, Settings, LogOut, Menu } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../lib/utils'

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const context = useRouteContext({ from: '__root__' })
  const session = context.session

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/' },
    { icon: Server, label: 'Servers', to: '/' }, // For now same as dashboard
    { icon: Settings, label: 'Settings', to: '/settings' },
  ]

  const handleLogout = () => {
    window.location.href = '/api/auth/logout'
  }

  // Get user initials for avatar
  const userInitials = session?.user?.name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U'

  return (
    <aside className={cn(
      "fixed left-4 top-4 z-40 h-[calc(100vh-2rem)] bg-surface text-foreground rounded-[2rem] shadow-xl transition-all duration-300 ease-in-out flex flex-col overflow-hidden",
      collapsed ? "w-20" : "w-72"
    )}>
      <div className="flex items-center p-4 h-20">
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="p-3 rounded-full bg-surface-variant hover:bg-surface-dim active:scale-95 transition-all text-primary"
        >
          <Menu className="w-6 h-6" />
        </button>
        <span className={cn(
          "ml-4 font-bold text-2xl tracking-tight text-foreground overflow-hidden whitespace-nowrap transition-all duration-300",
          collapsed ? "w-0 opacity-0" : "w-auto opacity-100"
        )}>
          VPScope
        </span>
      </div>

      <nav className="flex-1 px-3 space-y-2 py-4">
        {navItems.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            activeProps={{
              className: "bg-primary text-primary-foreground font-bold",
            }}
            inactiveProps={{
              className: "text-foreground hover:bg-surface-variant",
            }}
            className={cn(
              "flex items-center p-4 rounded-full transition-all duration-200 group relative overflow-hidden",
              collapsed ? "justify-center" : "px-6"
            )}
          >
            <item.icon className={cn("w-6 h-6 shrink-0", collapsed ? "" : "mr-4")} />
            <span className={cn(
              "whitespace-nowrap transition-all duration-300 font-medium",
              collapsed ? "w-0 opacity-0 absolute" : "w-auto opacity-100"
            )}>
              {item.label}
            </span>
          </Link>
        ))}
      </nav>

      {/* User Section */}
      {session?.user && (
        <div className={cn(
          "px-4 py-3 mb-2",
          collapsed ? "text-center" : ""
        )}>
          <div className={cn(
            "flex items-center gap-3 p-3 rounded-2xl bg-surface-variant/50",
            collapsed ? "justify-center" : ""
          )}>
            {session.user.picture ? (
              <img 
                src={session.user.picture} 
                alt={session.user.name}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                {userInitials}
              </div>
            )}
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground text-sm truncate">
                  {session.user.name}
                </p>
                <p className="text-outline-variant text-xs truncate">
                  {session.user.email}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="p-4">
        <button 
          onClick={handleLogout}
          className={cn(
            "flex items-center w-full p-4 rounded-full bg-surface-variant hover:bg-error-container hover:text-error-container-foreground transition-all duration-200 text-error font-medium",
            collapsed ? "justify-center" : "px-6"
          )}>
          <LogOut className={cn("w-6 h-6 shrink-0", collapsed ? "" : "mr-4")} />
          <span className={cn(
            "whitespace-nowrap transition-all duration-300",
            collapsed ? "w-0 opacity-0 absolute" : "w-auto opacity-100"
          )}>
            Logout
          </span>
        </button>
      </div>
    </aside>
  )
}
