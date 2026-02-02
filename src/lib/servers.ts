export type ServerStatus = "online" | "offline" | "unknown"

export type SavedServer = {
  id: string
  name: string
  host: string
  port: number
  username: string
  status?: ServerStatus
  os?: string
  uptimeSeconds?: number
  lastCheckedAt?: number
}

const STORAGE_KEY = "vpscope.servers.v1"

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined"
}

export function loadServers(): SavedServer[] {
  if (!isBrowser()) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(Boolean) as SavedServer[]
  } catch {
    return []
  }
}

export function saveServers(servers: SavedServer[]) {
  if (!isBrowser()) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(servers))
}

export function upsertServer(server: SavedServer) {
  const existing = loadServers()
  const idx = existing.findIndex((s) => s.id === server.id)
  const next = idx === -1 ? [server, ...existing] : existing.map((s) => (s.id === server.id ? server : s))
  saveServers(next)
  return next
}

export function updateServer(id: string, patch: Partial<SavedServer>) {
  const existing = loadServers()
  const next = existing.map((s) => (s.id === id ? { ...s, ...patch } : s))
  saveServers(next)
  return next
}

export function getServerById(id: string) {
  return loadServers().find((s) => s.id === id) ?? null
}
