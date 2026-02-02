import { encodeBase64, decodeBase64 } from "oslo/encoding"
import { env } from "../env"
import type { GoogleUser } from "./oauth"

// Session data structure
export interface SessionData {
  user: GoogleUser
  createdAt: string
  lastAccessedAt: string
}

// Cookie names
const SESSION_COOKIE_NAME = "vpscope_session"
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days in seconds

/**
 * Create a session cookie string
 */
export function createSessionCookie(sessionData: SessionData): string {
  const serialized = JSON.stringify(sessionData)
  const encoded = encodeBase64(new TextEncoder().encode(serialized))
  
  // Build cookie string
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${encoded}`,
    `Max-Age=${SESSION_MAX_AGE}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ]
  
  // Add Secure flag in production
  if (env.APP_URL.startsWith("https://")) {
    cookieParts.push("Secure")
  }
  
  return cookieParts.join("; ")
}

/**
 * Parse session from cookie string
 */
export function parseSessionCookie(cookieHeader: string | null): SessionData | null {
  if (!cookieHeader) return null
  
  const cookies = cookieHeader.split(";").map(c => c.trim())
  const sessionCookie = cookies.find(c => c.startsWith(`${SESSION_COOKIE_NAME}=`))
  
  if (!sessionCookie) return null
  
  const encoded = sessionCookie.split("=")[1]
  if (!encoded) return null
  
  try {
    const decoded = decodeBase64(encoded)
    const serialized = new TextDecoder().decode(decoded)
    const data = JSON.parse(serialized) as SessionData
    
    // Validate session structure
    if (!data.user || !data.user.id || !data.user.email) {
      return null
    }
    
    return data
  } catch {
    return null
  }
}

/**
 * Clear session cookie
 */
export function clearSessionCookie(): string {
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=`,
    "Max-Age=0",
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ]
  
  if (env.APP_URL.startsWith("https://")) {
    cookieParts.push("Secure")
  }
  
  return cookieParts.join("; ")
}

/**
 * Create session data from Google user
 */
export function createSession(user: GoogleUser): SessionData {
  const now = new Date().toISOString()
  return {
    user,
    createdAt: now,
    lastAccessedAt: now,
  }
}

/**
 * Check if user is authorized based on domain/email restrictions
 */
export function isUserAuthorized(user: GoogleUser): boolean {
  // Check allowed emails first (most specific)
  if (env.ALLOWED_EMAILS.length > 0) {
    if (!env.ALLOWED_EMAILS.includes(user.email.toLowerCase())) {
      return false
    }
  }
  
  // Check allowed domains
  if (env.ALLOWED_DOMAINS.length > 0) {
    const userDomain = user.email.split("@")[1]?.toLowerCase()
    if (!userDomain || !env.ALLOWED_DOMAINS.includes(userDomain)) {
      return false
    }
  }
  
  return true
}
