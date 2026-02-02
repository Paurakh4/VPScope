import { createFileRoute } from '@tanstack/react-router'
import { parseSessionCookie, clearSessionCookie } from "../../../lib/auth/session"
import { logLogout } from "../../../lib/auth/audit"

export const Route = createFileRoute('/api/auth/logout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cookieHeader = request.headers.get("cookie")
        const session = parseSessionCookie(cookieHeader)
        
        // Log logout if there was an active session
        if (session) {
          logLogout(session.user)
        }
        
        // Clear session cookie and redirect
        return new Response(null, {
          status: 302,
          headers: {
            "Location": new URL("/login", request.url).toString(),
            "Set-Cookie": clearSessionCookie(),
          }
        })
      },
      
      // Also handle GET for convenience
      GET: async ({ request }) => {
        const cookieHeader = request.headers.get("cookie")
        const session = parseSessionCookie(cookieHeader)
        
        if (session) {
          logLogout(session.user)
        }
        
        return new Response(null, {
          status: 302,
          headers: {
            "Location": new URL("/login", request.url).toString(),
            "Set-Cookie": clearSessionCookie(),
          }
        })
      },
    },
  },
})
