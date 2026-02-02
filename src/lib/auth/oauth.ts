import { Google } from "arctic"
import { env } from "../env"

// Google OAuth2 provider instance
export const google = new Google(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET,
  `${env.APP_URL}/api/auth/callback`
)

// Google OAuth2 scopes
export const GOOGLE_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/userinfo.email",
]

// Types
export interface GoogleUser {
  id: string
  email: string
  name: string
  picture?: string
  verified_email: boolean
}

export interface GoogleTokens {
  accessToken: string
  refreshToken: string | null
  accessTokenExpiresAt: Date
}
