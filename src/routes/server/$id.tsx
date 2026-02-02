import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { generateStats, type LogEntry, type Process, type Service, type Stats } from '../../lib/mock-data'
import { ServerOverview } from '../../components/server/ServerOverview'
import { ServerProcesses } from '../../components/server/ServerProcesses'
import { ServerServices } from '../../components/server/ServerServices'
import { ServerLogs } from '../../components/server/ServerLogs'
import { ServerNotes } from '../../components/server/ServerNotes'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ArrowLeft, LayoutDashboard, Cpu, Layers, ScrollText, MessageSquare } from 'lucide-react'
import { useState, useEffect } from 'react'
import { createServerFn } from '@tanstack/react-start'
import { getServerById, updateServer, type SavedServer } from '../../lib/servers'
import { requireAuthMiddleware } from '../../lib/auth/server'
import { logSshConnect } from '../../lib/auth/audit'

export const Route = createFileRoute('/server/$id')({
  component: ServerDetail,
  // Require authentication
  beforeLoad: async ({ context }) => {
    if (!context.session) {
      throw redirect({ to: '/login' })
    }
  },
})

type SshProbeInput =
  | {
      host: string
      port: number
      username: string
      auth: { type: "password"; password: string }
    }
  | {
      host: string
      port: number
      username: string
      auth: { type: "privateKey"; privateKey: string; passphrase?: string }
    }

type SshAuth = SshProbeInput["auth"]

type SshConnectConfig = {
  host: string
  port: number
  username: string
  auth: SshAuth
}

function normalizeConnectConfig(d: unknown): SshConnectConfig {
  const data = d as Partial<SshConnectConfig>
  if (!data || typeof data !== "object") throw new Error("Invalid payload")
  if (typeof data.host !== "string" || data.host.trim().length === 0) throw new Error("Host is required")
  if (typeof data.port !== "number" || !Number.isFinite(data.port) || data.port <= 0) throw new Error("Port is invalid")
  if (typeof data.username !== "string" || data.username.trim().length === 0) throw new Error("Username is required")

  const auth = (data as any).auth as any
  if (!auth || typeof auth !== "object") throw new Error("Auth is required")

  if (auth.type === "password") {
    if (typeof auth.password !== "string" || auth.password.length === 0) throw new Error("Password is required")
    if (auth.password.length > 2048) throw new Error("Password is too long")
    return {
      host: data.host.trim(),
      port: data.port,
      username: data.username.trim(),
      auth: { type: "password", password: auth.password },
    }
  }

  if (auth.type === "privateKey") {
    if (typeof auth.privateKey !== "string" || auth.privateKey.trim().length === 0) throw new Error("Private key is required")
    if (auth.privateKey.length > 200_000) throw new Error("Private key is too large")
    return {
      host: data.host.trim(),
      port: data.port,
      username: data.username.trim(),
      auth: {
        type: "privateKey",
        privateKey: auth.privateKey,
        passphrase: typeof auth.passphrase === "string" ? auth.passphrase : undefined,
      },
    }
  }

  throw new Error("Unsupported auth type")
}

function parseIPv4(host: string): [number, number, number, number] | null {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!m) return null
  const nums = m.slice(1).map((x) => Number(x))
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return nums as [number, number, number, number]
}

function isBlockedHost(host: string, allowPrivateHosts: boolean) {
  const h = host.trim().toLowerCase()
  if (h === "localhost" || h === "localhost.") return true
  if (h === "0.0.0.0") return true

  const ip = parseIPv4(h)
  if (!ip) return false

  const [a, b, c, d] = ip
  if (a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 169 && b === 254 && c === 169 && d === 254) return true
  if (a === 0) return true
  if (a >= 224) return true

  if (allowPrivateHosts) return false

  if (a === 10) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true

  return false
}

function assertHostAllowed(host: string) {
  const allowPrivateHosts = process.env.VPSCOPE_ALLOW_PRIVATE_HOSTS === "true"
  if (isBlockedHost(host, allowPrivateHosts)) {
    throw new Error("Host is blocked by server policy")
  }
}

async function getSshClient() {
  const ssh2Module = (await import(/* @vite-ignore */ "ssh2")) as any
  const Client = ssh2Module?.Client ?? ssh2Module?.default?.Client
  if (!Client) throw new Error("SSH module not available")
  return { Client }
}

async function sshConnect({ host, port, username, auth }: SshConnectConfig) {
  assertHostAllowed(host)

  const { Client } = await getSshClient()
  const conn = new Client()
  const connectConfig: any = {
    host,
    port,
    username,
    readyTimeout: 15_000,
  }
  if (auth.type === "password") {
    connectConfig.password = auth.password
  } else {
    connectConfig.privateKey = auth.privateKey
    if (auth.passphrase) connectConfig.passphrase = auth.passphrase
  }
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      try {
        conn.end()
      } catch {
      }
      reject(new Error("SSH connection timed out"))
    }, 20_000)

    conn
      .on("ready", () => {
        clearTimeout(timeout)
        resolve()
      })
      .on("error", (e: unknown) => {
        clearTimeout(timeout)
        reject(e)
      })
      .connect(connectConfig)
  })
  return conn
}

function sshExec(conn: any, command: string) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    conn.exec(command, (err: unknown, stream: any) => {
      if (err) return reject(err)
      let stdout = ""
      let stderr = ""
      stream.on("data", (chunk: Buffer) => {
        stdout += chunk.toString("utf8")
      })
      stream.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString("utf8")
      })
      stream.on("close", () => resolve({ stdout, stderr }))
    })
  })
}

const sshProbe = createServerFn({ method: "POST" })
  .middleware([requireAuthMiddleware])
  .inputValidator((d: unknown) => normalizeConnectConfig(d))
  .handler(async ({ data, context }) => {
    let conn: any | null = null
    const user = context.session.user

    try {
      conn = await sshConnect(data)
      logSshConnect(user, data.host, data.port, data.username, true)

      const [hostnameRes, unameRes, uptimeRes] = await Promise.all([
        sshExec(conn, "hostname"),
        sshExec(conn, "uname -a"),
        sshExec(conn, "cat /proc/uptime 2>/dev/null || uptime -p"),
      ])

      const hostname = hostnameRes.stdout.trim().split("\n")[0] ?? ""
      const os = unameRes.stdout.trim().split("\n")[0] ?? ""

      let uptimeSeconds: number | undefined
      const firstToken = uptimeRes.stdout.trim().split(/\s+/)[0]
      const parsed = Number(firstToken)
      if (Number.isFinite(parsed)) uptimeSeconds = parsed

      return {
        ok: true as const,
        hostname,
        os,
        uptimeSeconds,
      }
    } catch (e: any) {
      logSshConnect(user, data.host, data.port, data.username, false, e?.message)
      return {
        ok: false as const,
        error: e?.message ? String(e.message) : "SSH connection failed",
      }
    } finally {
      try {
        conn?.end()
      } catch {
      }
    }
  })

const sshFetchStats = createServerFn({ method: "POST" })
  .middleware([requireAuthMiddleware])
  .inputValidator((d: unknown) => normalizeConnectConfig(d))
  .handler(async ({ data, context }) => {
    let conn: any | null = null
    const user = context.session.user
    try {
      conn = await sshConnect(data)
      logSshConnect(user, data.host, data.port, data.username, true)
      const [cpuOut, memOut, diskOut, netOut] = await Promise.all([
        sshExec(conn, "LC_ALL=C top -bn1 | grep -E 'Cpu\\(s\\)|%Cpu\\(s\\)' | head -n 1"),
        sshExec(conn, "LC_ALL=C free -m"),
        sshExec(conn, "LC_ALL=C df -P /"),
        sshExec(conn, "LC_ALL=C sh -lc 'cat /proc/net/dev; sleep 1; cat /proc/net/dev'"),
      ])

      const cpuLine = cpuOut.stdout.trim()
      let cpu = 0
      const idMatch = cpuLine.match(/([0-9.]+)\\s*id/)
      if (idMatch?.[1]) {
        const idle = Number(idMatch[1])
        if (Number.isFinite(idle)) cpu = Math.max(0, Math.min(100, 100 - idle))
      }

      let ram = 0
      const memLine = memOut.stdout
        .split("\n")
        .map((l) => l.trim())
        .find((l) => l.startsWith("Mem:"))
      if (memLine) {
        const parts = memLine.split(/\s+/)
        const total = Number(parts[1])
        const used = Number(parts[2])
        if (Number.isFinite(total) && Number.isFinite(used) && total > 0) {
          ram = Math.max(0, Math.min(100, (used / total) * 100))
        }
      }

      let disk = 0
      const dfLines = diskOut.stdout.trim().split("\n")
      if (dfLines.length >= 2) {
        const parts = dfLines[1]!.trim().split(/\s+/)
        const usePct = parts.find((p) => p.endsWith("%"))
        if (usePct) {
          const n = Number(usePct.replace("%", ""))
          if (Number.isFinite(n)) disk = Math.max(0, Math.min(100, n))
        }
      }

      const netDump = netOut.stdout
      const [first, second] = netDump.split(/\\n(?=Inter-|\\s*Inter-)/).length > 2
        ? [netDump.slice(0, netDump.length / 2), netDump.slice(netDump.length / 2)]
        : (() => {
            const lines = netDump.split("\n")
            const mid = Math.floor(lines.length / 2)
            return [lines.slice(0, mid).join("\n"), lines.slice(mid).join("\n")]
          })()

      const parseNetBytes = (raw: string) => {
        const lines = raw.split("\n").map((l) => l.trim())
        let rx = 0
        let tx = 0
        for (const line of lines) {
          if (!line || line.startsWith("Inter-") || line.startsWith("face") || !line.includes(":")) continue
          const [ifacePart, dataPart] = line.split(":")
          const iface = ifacePart?.trim()
          if (!iface || iface === "lo") continue
          const cols = dataPart.trim().split(/\s+/)
          const rxBytes = Number(cols[0])
          const txBytes = Number(cols[8])
          if (Number.isFinite(rxBytes)) rx += rxBytes
          if (Number.isFinite(txBytes)) tx += txBytes
        }
        return { rx, tx }
      }

      const a = parseNetBytes(first)
      const b = parseNetBytes(second)
      const networkIn = Math.max(0, Math.floor((b.rx - a.rx) / 1024))
      const networkOut = Math.max(0, Math.floor((b.tx - a.tx) / 1024))

      const stat: Stats = {
        cpu: Math.floor(cpu),
        ram: Math.floor(ram),
        disk: Math.floor(disk),
        networkIn,
        networkOut,
        timestamp: Date.now(),
      }

      return { ok: true as const, stat }
    } catch (e: any) {
      logSshConnect(user, data.host, data.port, data.username, false, e?.message)
      return { ok: false as const, error: e?.message ? String(e.message) : "Failed to fetch stats" }
    } finally {
      try {
        conn?.end()
      } catch {
      }
    }
  })

const sshFetchProcesses = createServerFn({ method: "POST" })
  .middleware([requireAuthMiddleware])
  .inputValidator((d: unknown) => normalizeConnectConfig(d))
  .handler(async ({ data, context }) => {
    let conn: any | null = null
    const user = context.session.user
    try {
      conn = await sshConnect(data)
      logSshConnect(user, data.host, data.port, data.username, true)
      const res = await sshExec(conn, "LC_ALL=C ps -eo pid,comm,user,%cpu,%mem --sort=-%cpu | head -n 26")
      const lines = res.stdout.trim().split("\n").slice(1)
      const processes: Process[] = lines
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split(/\s+/)
          const pid = Number(parts[0])
          const cpu = Number(parts[3])
          const ram = Number(parts[4])
          return {
            pid: Number.isFinite(pid) ? pid : 0,
            name: parts[1] ?? "",
            user: parts[2] ?? "",
            cpu: Number.isFinite(cpu) ? cpu : 0,
            ram: Number.isFinite(ram) ? ram : 0,
          }
        })
        .filter((p) => p.pid > 0 && p.name.length > 0)
      return { ok: true as const, processes }
    } catch (e: any) {
      logSshConnect(user, data.host, data.port, data.username, false, e?.message)
      return { ok: false as const, error: e?.message ? String(e.message) : "Failed to fetch processes" }
    } finally {
      try {
        conn?.end()
      } catch {
      }
    }
  })

const sshFetchServices = createServerFn({ method: "POST" })
  .middleware([requireAuthMiddleware])
  .inputValidator((d: unknown) => normalizeConnectConfig(d))
  .handler(async ({ data, context }) => {
    let conn: any | null = null
    const user = context.session.user
    try {
      conn = await sshConnect(data)
      logSshConnect(user, data.host, data.port, data.username, true)
      const res = await sshExec(
        conn,
        "LC_ALL=C sh -lc 'command -v systemctl >/dev/null 2>&1 && systemctl list-units --type=service --all --no-legend --no-pager || service --status-all 2>/dev/null || true'",
      )
      const out = res.stdout.trim()

      let services: Service[] = []

      if (out.includes(".service")) {
        services = out
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 60)
          .map((line) => {
            const parts = line.split(/\s+/)
            const unit = parts[0] ?? ""
            const active = parts[2] ?? ""
            const sub = parts[3] ?? ""
            const name = unit.replace(/\.service$/, "")
            let status: Service["status"] = "stopped"
            if (active === "active" && (sub === "running" || sub === "exited")) status = "running"
            else if (active === "failed") status = "failed"
            else if (active === "inactive") status = "stopped"
            return { name, status, restarts: 0 }
          })
          .filter((s) => s.name.length > 0)
      } else if (out.length > 0) {
        services = out
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 60)
          .map((line) => {
            const match = line.match(/\[\s*([+\-?])\s*\]\s*(.+)$/)
            const flag = match?.[1] ?? "?"
            const rawName = match?.[2]?.trim() ?? line
            let status: Service["status"] = "stopped"
            if (flag === "+") status = "running"
            if (flag === "-") status = "stopped"
            if (flag === "?") status = "failed"
            return { name: rawName, status, restarts: 0 }
          })
      }

      return { ok: true as const, services }
    } catch (e: any) {
      logSshConnect(user, data.host, data.port, data.username, false, e?.message)
      return { ok: false as const, error: e?.message ? String(e.message) : "Failed to fetch services" }
    } finally {
      try {
        conn?.end()
      } catch {
      }
    }
  })

const sshFetchLogs = createServerFn({ method: "POST" })
  .middleware([requireAuthMiddleware])
  .inputValidator((d: unknown) => normalizeConnectConfig(d))
  .handler(async ({ data, context }) => {
    let conn: any | null = null
    const user = context.session.user
    try {
      conn = await sshConnect(data)
      logSshConnect(user, data.host, data.port, data.username, true)
      const res = await sshExec(
        conn,
        "LC_ALL=C sh -lc 'command -v journalctl >/dev/null 2>&1 && journalctl -n 200 --no-pager -o json || (tail -n 200 /var/log/syslog 2>/dev/null || tail -n 200 /var/log/messages 2>/dev/null || true)'",
      )
      const out = res.stdout.trim()

      const logs: LogEntry[] = []

      if (out.startsWith("{")) {
        const lines = out.split("\n").filter(Boolean)
        for (const line of lines) {
          try {
            const obj = JSON.parse(line) as any
            const tsMicro = Number(obj.__REALTIME_TIMESTAMP)
            const timestamp = Number.isFinite(tsMicro) ? Math.floor(tsMicro / 1000) : Date.now()
            const service = String(obj.SYSLOG_IDENTIFIER || obj._SYSTEMD_UNIT || obj._COMM || "system")
            const message = String(obj.MESSAGE || "")
            if (!message) continue
            logs.push({ timestamp, service, message })
          } catch {
          }
        }
      } else if (out.length > 0) {
        out.split("\n").forEach((line) => {
          const msg = line.trim()
          if (!msg) return
          logs.push({ timestamp: Date.now(), service: "system", message: msg })
        })
      }

      return { ok: true as const, logs }
    } catch (e: any) {
      logSshConnect(user, data.host, data.port, data.username, false, e?.message)
      return { ok: false as const, error: e?.message ? String(e.message) : "Failed to fetch logs" }
    } finally {
      try {
        conn?.end()
      } catch {
      }
    }
  })

function ServerDetail() {
  const { id } = Route.useParams()
  const [server, setServer] = useState<SavedServer | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'processes' | 'services' | 'logs' | 'notes'>('overview')
  const [sshOpen, setSshOpen] = useState(false)
  const [sshAuthType, setSshAuthType] = useState<"password" | "privateKey">("password")
  const [sshPassword, setSshPassword] = useState("")
  const [sshPrivateKey, setSshPrivateKey] = useState("")
  const [sshPassphrase, setSshPassphrase] = useState("")
  const [sshLoading, setSshLoading] = useState(false)
  const [sshResult, setSshResult] = useState<null | { ok: true; os: string; hostname: string; uptimeSeconds?: number } | { ok: false; error: string }>(null)
  const [sshAuth, setSshAuth] = useState<SshAuth | null>(null)
  
  // Mock live data for overview
  const [stats, setStats] = useState<Stats[]>(() => Array.from({ length: 8 }, generateStats))
  const [processes, setProcesses] = useState<Process[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [dataError, setDataError] = useState<string | null>(null)

  useEffect(() => {
    if (!server || !sshAuth) return
    let cancelled = false
    let interval: any = null

    const tick = async () => {
      const res = await sshFetchStats({
        data: {
          host: server.host,
          port: server.port,
          username: server.username,
          auth: sshAuth,
        },
      })
      if (cancelled) return
      if (res.ok) {
        setDataError(null)
        setStats((prev) => [...prev.slice(-19), res.stat])
      } else {
        setDataError(res.error)
      }
    }

    tick()
    interval = setInterval(tick, 5000)
    return () => {
      cancelled = true
      if (interval) clearInterval(interval)
    }
  }, [server, sshAuth])

  useEffect(() => {
    setServer(getServerById(id))
  }, [id])

  useEffect(() => {
    if (!server || !sshAuth) return
    let cancelled = false

    const run = async () => {
      if (activeTab === "processes") {
        const res = await sshFetchProcesses({ data: { host: server.host, port: server.port, username: server.username, auth: sshAuth } })
        if (!cancelled && res.ok) setProcesses(res.processes)
      }
      if (activeTab === "services") {
        const res = await sshFetchServices({ data: { host: server.host, port: server.port, username: server.username, auth: sshAuth } })
        if (!cancelled && res.ok) setServices(res.services)
      }
      if (activeTab === "logs") {
        const res = await sshFetchLogs({ data: { host: server.host, port: server.port, username: server.username, auth: sshAuth } })
        if (!cancelled && res.ok) setLogs(res.logs)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [activeTab, server, sshAuth])

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'processes', label: 'Processes', icon: Cpu },
    { id: 'services', label: 'Services', icon: Layers },
    { id: 'logs', label: 'Logs', icon: ScrollText },
    { id: 'notes', label: 'Notes', icon: MessageSquare },
  ] as const

  if (!server) {
    return (
      <div className="space-y-6 pb-20">
        <Link
          to="/"
          className="flex items-center gap-2 text-outline hover:text-primary transition-colors w-fit group"
        >
          <div className="p-1.5 rounded-full group-hover:bg-primary-container group-hover:text-primary-container-foreground transition-all">
            <ArrowLeft className="w-4 h-4" />
          </div>
          <span className="text-sm font-medium">Back to Dashboard</span>
        </Link>

        <div className="bg-surface p-10 rounded-[2rem] border-none">
          <h1 className="text-2xl font-bold text-foreground mb-2">Server not found</h1>
          <p className="text-outline-variant">This server id doesn’t exist in your saved servers list.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link 
            to="/" 
            className="flex items-center gap-2 text-outline hover:text-primary transition-colors w-fit group"
        >
            <div className="p-1.5 rounded-full group-hover:bg-primary-container group-hover:text-primary-container-foreground transition-all">
                <ArrowLeft className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium">Back to Dashboard</span>
        </Link>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2 flex items-center gap-3">
                    {server.name}
                    <StatusBadge status={server.status ?? "unknown"} />
                </h1>
                <p className="text-outline font-mono flex items-center gap-4 text-sm">
                    <span>{server.host}:{server.port}</span>
                    <span className="w-1 h-1 rounded-full bg-outline"></span>
                    <span>{server.os ?? "Unknown OS"}</span>
                    <span className="w-1 h-1 rounded-full bg-outline"></span>
                    <span>
                      {typeof server.uptimeSeconds === "number" ? `Up: ${Math.floor(server.uptimeSeconds / 86400)}d` : "Up: —"}
                    </span>
                </p>
            </div>
            
            {/* Action Buttons */}
            <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSshResult(null)
                    setSshPassword("")
                    setSshPrivateKey("")
                    setSshPassphrase("")
                    setSshOpen(true)
                  }}
                  className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground font-medium hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20"
                >
                    Connect via SSH
                </button>
                <button
                  disabled
                  className="px-5 py-2.5 rounded-full bg-surface-variant text-foreground font-medium hover:bg-outline-variant transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    Restart
                </button>
            </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-outline-variant/30 overflow-x-auto">
        <div className="flex gap-1 min-w-max pb-1">
            {tabs.map((tab) => {
                const isActive = activeTab === tab.id
                const Icon = tab.icon
                return (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`
                            relative flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium transition-all duration-300
                            ${isActive 
                                ? 'bg-secondary-container text-secondary-container-foreground' 
                                : 'text-outline hover:text-foreground hover:bg-surface-variant/50'
                            }
                        `}
                    >
                        <Icon className={`w-4 h-4 ${isActive ? 'text-secondary-container-foreground' : ''}`} />
                        {tab.label}
                    </button>
                )
            })}
        </div>
      </div>

      {/* Content */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {dataError ? (
              <div className="bg-error-container/40 rounded-[1.5rem] p-4">
                <div className="font-bold text-foreground">Live data error</div>
                <div className="text-sm text-outline-variant">{dataError}</div>
              </div>
            ) : null}
            {!sshAuth ? (
              <div className="bg-surface-container-low rounded-[2rem] p-6 border-none shadow-sm">
                <div className="font-bold text-foreground mb-1">Demo charts are shown until you connect</div>
                <div className="text-sm text-outline-variant">Click “Connect via SSH” to start pulling real metrics.</div>
              </div>
            ) : null}
            <ServerOverview server={server} stats={stats} />
          </div>
        )}
        {activeTab === 'processes' && (
          sshAuth ? <ServerProcesses processes={processes} /> : <ServerProcesses processes={[]} />
        )}
        {activeTab === 'services' && (
          sshAuth ? <ServerServices services={services} /> : <ServerServices services={[]} />
        )}
        {activeTab === 'logs' && (
          sshAuth ? <ServerLogs logs={logs} /> : <ServerLogs logs={[]} />
        )}
        {activeTab === 'notes' && <ServerNotes />}
      </div>

      {sshOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => !sshLoading && setSshOpen(false)} />
          <div className="relative w-full max-w-2xl bg-surface rounded-[2rem] p-8 shadow-xl">
            <div className="flex items-start justify-between gap-6 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground">SSH Connect</h2>
                <p className="text-outline-variant text-sm mt-1">
                  {server.username}@{server.host}:{server.port}
                </p>
              </div>
              <button
                disabled={sshLoading}
                onClick={() => setSshOpen(false)}
                className="px-4 py-2 rounded-full bg-surface-variant text-foreground font-medium hover:bg-outline-variant transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Close
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-outline-variant ml-4">Auth Type</label>
                <select
                  value={sshAuthType}
                  onChange={(e) => setSshAuthType(e.target.value as any)}
                  className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                >
                  <option value="password">Password</option>
                  <option value="privateKey">Private Key</option>
                </select>
              </div>

              {sshAuthType === "password" ? (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-outline-variant ml-4">Password</label>
                  <input
                    type="password"
                    value={sshPassword}
                    onChange={(e) => setSshPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-outline-variant ml-4">Private Key</label>
                    <textarea
                      value={sshPrivateKey}
                      onChange={(e) => setSshPrivateKey(e.target.value)}
                      placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                      rows={8}
                      className="w-full bg-surface-variant/50 border-none rounded-[1.5rem] py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-outline-variant ml-4">Passphrase (optional)</label>
                    <input
                      type="password"
                      value={sshPassphrase}
                      onChange={(e) => setSshPassphrase(e.target.value)}
                      className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                    />
                  </div>
                </div>
              )}

              {sshResult ? (
                <div className={sshResult.ok ? "bg-primary-container/30 rounded-[1.5rem] p-4" : "bg-error-container/40 rounded-[1.5rem] p-4"}>
                  {sshResult.ok ? (
                    <div className="space-y-1">
                      <div className="font-bold text-foreground">Connected</div>
                      <div className="text-sm text-outline-variant">Host: {sshResult.hostname || "—"}</div>
                      <div className="text-sm text-outline-variant">OS: {sshResult.os || "—"}</div>
                      <div className="text-sm text-outline-variant">
                        Uptime: {typeof sshResult.uptimeSeconds === "number" ? `${Math.floor(sshResult.uptimeSeconds)}s` : "—"}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="font-bold text-foreground">Connection failed</div>
                      <div className="text-sm text-outline-variant">{sshResult.error}</div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className="flex justify-end gap-3 pt-8">
              <button
                disabled={sshLoading}
                onClick={() => setSshOpen(false)}
                className="px-6 py-3 rounded-full bg-surface-variant text-foreground font-medium hover:bg-outline-variant transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                disabled={
                  sshLoading ||
                  (sshAuthType === "password" ? sshPassword.trim().length === 0 : sshPrivateKey.trim().length === 0)
                }
                onClick={async () => {
                  setSshLoading(true)
                  setSshResult(null)
                  const payload: SshProbeInput =
                    sshAuthType === "password"
                      ? {
                          host: server.host,
                          port: server.port,
                          username: server.username,
                          auth: { type: "password", password: sshPassword },
                        }
                      : {
                          host: server.host,
                          port: server.port,
                          username: server.username,
                          auth: { type: "privateKey", privateKey: sshPrivateKey, passphrase: sshPassphrase || undefined },
                        }

                  const res = await sshProbe({ data: payload })
                  if (res.ok) {
                    setSshResult({ ok: true, os: res.os, hostname: res.hostname, uptimeSeconds: res.uptimeSeconds })
                    setSshAuth(payload.auth)
                    updateServer(server.id, {
                      status: "online",
                      os: res.os || server.os,
                      uptimeSeconds: typeof res.uptimeSeconds === "number" ? res.uptimeSeconds : server.uptimeSeconds,
                      lastCheckedAt: Date.now(),
                    })
                    setServer(getServerById(server.id))
                  } else {
                    setSshResult({ ok: false, error: res.error })
                    setSshAuth(null)
                    updateServer(server.id, { status: "offline", lastCheckedAt: Date.now() })
                    setServer(getServerById(server.id))
                  }
                  setSshLoading(false)
                }}
                className="px-8 py-3 rounded-full bg-primary text-primary-foreground font-bold hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {sshLoading ? "Connecting..." : "Connect"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
