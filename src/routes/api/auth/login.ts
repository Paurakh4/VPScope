import { createFileRoute } from '@tanstack/react-router'
import { generateState, generateCodeVerifier } from "arctic"
import { google, GOOGLE_SCOPES } from "../../../lib/auth/oauth"
import { parseSessionCookie } from "../../../lib/auth/session"

// Store state in memory (use Redis/DB in production for multi-instance)
const oauthStateStore = new Map<string, { codeVerifier: string; createdAt: number }>()

// Clean up old states periodically
setInterval(() => {
  const now = Date.now()
  for (const [state, data] of oauthStateStore.entries()) {
    if (now - data.createdAt > 10 * 60 * 1000) { // 10 minutes
      oauthStateStore.delete(state)
    }
  }
}, 5 * 60 * 1000) // Run every 5 minutes

export const Route = createFileRoute('/api/auth/login')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        // Check if already logged in
        const cookieHeader = request.headers.get("cookie")
        const existingSession = parseSessionCookie(cookieHeader)
        
        if (existingSession) {
          // Already authenticated, redirect to home
          return new Response(null, {
            status: 302,
            headers: {
              "Location": new URL("/", request.url).toString(),
            }
          })
        }
        
        // Generate OAuth2 state and PKCE code verifier
        const state = generateState()
        const codeVerifier = generateCodeVerifier()
        
        // Store state with code verifier (10 min expiry)
        oauthStateStore.set(state, {
          codeVerifier,
          createdAt: Date.now(),
        })
        
        // Create Google authorization URL
        const url = google.createAuthorizationURL(state, codeVerifier, GOOGLE_SCOPES)
        
        // Redirect to Google OAuth
        return new Response(null, {
          status: 302,
          headers: {
            "Location": url.toString(),
          }
        })
      },
    },
  },
})

// Export for use in callback
export { oauthStateStore }
