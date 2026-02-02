import { createMiddleware, createServerFn } from "@tanstack/react-start"
import { parseSessionCookie } from "./session"
import type { SessionData } from "./session"

export type { SessionData } from "./session"

// Auth middleware to extract session from request
export const authMiddleware = createMiddleware().server(async ({ next, request }) => {
  const cookieHeader = request.headers.get("cookie")
  const session = parseSessionCookie(cookieHeader)
  
  // Add session to context for downstream use
  return next({
    context: {
      session,
    } as { session: SessionData | null },
  })
})

// Protected middleware that requires authentication
export const requireAuthMiddleware = createMiddleware().server(async ({ next, request }) => {
  const cookieHeader = request.headers.get("cookie")
  const session = parseSessionCookie(cookieHeader)
  
  if (!session) {
    throw new Error("Unauthorized - Please sign in")
  }
  
  return next({
    context: {
      session,
    } as { session: SessionData },
  })
})

// Get current session (can be null)
export const getSession = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<SessionData | null> => {
    return context.session
  })

// Check if user is authenticated
export const isAuthenticated = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<boolean> => {
    return context.session !== null
  })

// Get current user (throws if not authenticated)
export const getCurrentUser = createServerFn({ method: "GET" })
  .middleware([requireAuthMiddleware])
  .handler(async ({ context }) => {
    return context.session.user
  })
