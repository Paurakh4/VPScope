import { z } from "zod"

const envSchema = z.object({
  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().min(1, "Google Client ID is required"),
  GOOGLE_CLIENT_SECRET: z.string().min(1, "Google Client Secret is required"),
  
  // Session
  SESSION_SECRET: z.string().min(32, "Session secret must be at least 32 characters"),
  
  // Optional: Domain restriction (comma-separated list)
  ALLOWED_DOMAINS: z.string().optional().transform((val) => {
    if (!val) return []
    return val.split(",").map(d => d.trim()).filter(Boolean)
  }),
  
  // Optional: Specific allowed emails (comma-separated list)
  ALLOWED_EMAILS: z.string().optional().transform((val) => {
    if (!val) return []
    return val.split(",").map(e => e.trim().toLowerCase()).filter(Boolean)
  }),
  
  // SSH Security
  VPSCOPE_ALLOW_PRIVATE_HOSTS: z.string().optional().transform((val) => val === "true"),
  
  // App URL (for OAuth callbacks)
  APP_URL: z.string().url().default("http://localhost:3000"),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error("❌ Invalid environment variables:")
  for (const [key, value] of Object.entries(parsed.error.flatten().fieldErrors)) {
    console.error(`  ${key}: ${value?.join(", ")}`)
  }
  throw new Error("Invalid environment variables")
}

export const env = parsed.data

// Client-safe environment variables (prefixed with VITE_)
export const clientEnv = {
  // None needed for auth - all auth is server-side
} as const
