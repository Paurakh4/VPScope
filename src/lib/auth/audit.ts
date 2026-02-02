import type { GoogleUser } from "./oauth"

interface AuditLogEntry {
  timestamp: string
  userId: string
  userEmail: string
  action: "ssh_connect" | "ssh_disconnect" | "ssh_command" | "login" | "logout"
  targetHost?: string
  targetPort?: number
  details?: Record<string, unknown>
  success: boolean
  errorMessage?: string
}

/**
 * Log an audit event
 * Note: In production, this should write to a persistent store
 * For now, we log to stdout (never log credentials/passwords)
 */
export function logAudit(event: Omit<AuditLogEntry, "timestamp">): void {
  const entry: AuditLogEntry = {
    ...event,
    timestamp: new Date().toISOString(),
  }
  
  // Log to stdout in structured format
  // IMPORTANT: Never log passwords, private keys, or other secrets
  console.log(`[AUDIT] ${JSON.stringify({
    time: entry.timestamp,
    user: entry.userEmail,
    action: entry.action,
    target: entry.targetHost ? `${entry.targetHost}:${entry.targetPort}` : undefined,
    success: entry.success,
    error: entry.errorMessage,
    details: entry.details,
  })}`)
}

/**
 * Log SSH connection attempt
 */
export function logSshConnect(
  user: GoogleUser,
  host: string,
  port: number,
  username: string,
  success: boolean,
  error?: string
): void {
  logAudit({
    userId: user.id,
    userEmail: user.email,
    action: "ssh_connect",
    targetHost: host,
    targetPort: port,
    details: { sshUsername: username },
    success,
    errorMessage: error,
  })
}

/**
 * Log user login
 */
export function logLogin(user: GoogleUser, success: boolean, error?: string): void {
  logAudit({
    userId: user.id,
    userEmail: user.email,
    action: "login",
    success,
    errorMessage: error,
  })
}

/**
 * Log user logout
 */
export function logLogout(user: GoogleUser): void {
  logAudit({
    userId: user.id,
    userEmail: user.email,
    action: "logout",
    success: true,
  })
}
