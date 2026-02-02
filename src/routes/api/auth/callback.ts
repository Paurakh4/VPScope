import { createFileRoute } from '@tanstack/react-router'
import { oauthStateStore } from "./login"
import { google } from "../../../lib/auth/oauth"
import { createSession, createSessionCookie, isUserAuthorized } from "../../../lib/auth/session"
import { logLogin } from "../../../lib/auth/audit"
import type { GoogleUser } from "../../../lib/auth/oauth"

export const Route = createFileRoute('/api/auth/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const code = url.searchParams.get("code")
        const state = url.searchParams.get("state")
        
        if (!code || !state) {
          return new Response("Missing authorization code or state", { status: 400 })
        }
        
        // Verify state
        const storedData = oauthStateStore.get(state)
        if (!storedData) {
          return new Response("Invalid or expired state", { status: 400 })
        }
        
        // Clean up used state
        oauthStateStore.delete(state)
        
        try {
          // Exchange code for tokens
          const tokens = await google.validateAuthorizationCode(code, storedData.codeVerifier)
          
          // Fetch user info from Google
          const userResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
            headers: {
              Authorization: `Bearer ${tokens.accessToken()}`,
            },
          })
          
          if (!userResponse.ok) {
            throw new Error("Failed to fetch user info from Google")
          }
          
          const googleUser = (await userResponse.json()) as GoogleUser
          
          // Check if user is authorized
          if (!isUserAuthorized(googleUser)) {
            logLogin(googleUser, false, "User not authorized")
            return new Response(
              `Access denied. Your email (${googleUser.email}) is not authorized to use this application.`,
              { status: 403 }
            )
          }
          
          // Create session
          const session = createSession(googleUser)
          const sessionCookie = createSessionCookie(session)
          
          // Log successful login
          logLogin(googleUser, true)
          
          // Redirect to home with session cookie
          return new Response(null, {
            status: 302,
            headers: {
              "Location": new URL("/", request.url).toString(),
              "Set-Cookie": sessionCookie,
            }
          })
          
        } catch (error) {
          console.error("OAuth callback error:", error)
          return new Response(
            `Authentication failed: ${error instanceof Error ? error.message : "Unknown error"}`,
            { status: 500 }
          )
        }
      },
    },
  },
})
