import { createFileRoute, redirect } from '@tanstack/react-router'
import { ServerCard } from '../components/dashboard/ServerCard'
import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { SavedServer, loadServers, upsertServer } from '../lib/servers'

export const Route = createFileRoute('/')({
  component: Dashboard,
  // Require authentication
  beforeLoad: async ({ context }) => {
    if (!context.session) {
      throw redirect({ to: '/login' })
    }
  },
})

function Dashboard() {
  const [servers, setServers] = useState<SavedServer[]>([])
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    setServers(loadServers())
  }, [])

  const hasServers = useMemo(() => servers.length > 0, [servers.length])

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2">Dashboard</h1>
          <p className="text-outline text-lg">Overview of your infrastructure</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center justify-center gap-2 bg-primary-container text-primary-container-foreground px-6 py-3 rounded-full font-bold hover:brightness-110 active:scale-95 transition-all shadow-none"
        >
          <Plus className="w-5 h-5" />
          <span>Add Server</span>
        </button>
      </div>

      {hasServers ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {servers.map((server) => (
            <ServerCard key={server.id} server={server} />
          ))}
        </div>
      ) : (
        <div className="bg-surface p-10 rounded-[2rem] border-none text-center">
          <h2 className="text-2xl font-bold text-foreground mb-2">No servers yet</h2>
          <p className="text-outline-variant mb-6">Add your first server to start monitoring and connecting via SSH.</p>
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-full font-bold hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20"
          >
            <Plus className="w-5 h-5" />
            <span>Add Server</span>
          </button>
        </div>
      )}

      {addOpen ? (
        <AddServerModal
          onClose={() => setAddOpen(false)}
          onSave={(server) => {
            const next = upsertServer(server)
            setServers(next)
            setAddOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function AddServerModal({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (server: SavedServer) => void
}) {
  const [name, setName] = useState("")
  const [host, setHost] = useState("")
  const [port, setPort] = useState("22")
  const [username, setUsername] = useState("root")

  const canSave = name.trim().length > 0 && host.trim().length > 0 && Number.isFinite(Number(port)) && Number(port) > 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-surface rounded-[2rem] p-8 shadow-xl">
        <div className="flex items-start justify-between gap-6 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Add Server</h2>
            <p className="text-outline-variant text-sm mt-1">Credentials are entered when you connect.</p>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-surface-variant text-foreground font-medium hover:bg-outline-variant transition-all"
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-bold text-outline-variant ml-4">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="prod-api-01"
              className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-bold text-outline-variant ml-4">Host</label>
            <input
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="203.0.113.10"
              className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-outline-variant ml-4">Port</label>
            <input
              value={port}
              inputMode="numeric"
              onChange={(e) => setPort(e.target.value)}
              placeholder="22"
              className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-outline-variant ml-4">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="root"
              className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-8">
          <button
            onClick={onClose}
            className="px-6 py-3 rounded-full bg-surface-variant text-foreground font-medium hover:bg-outline-variant transition-all"
          >
            Cancel
          </button>
          <button
            disabled={!canSave}
            onClick={() => {
              const now = Date.now()
              onSave({
                id: createId(),
                name: name.trim(),
                host: host.trim(),
                port: Number(port),
                username: username.trim() || "root",
                status: "unknown",
                lastCheckedAt: now,
              })
            }}
            className="px-8 py-3 rounded-full bg-primary text-primary-foreground font-bold hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
