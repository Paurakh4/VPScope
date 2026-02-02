import { Stats } from '../../lib/mock-data'
import { SavedServer } from '../../lib/servers'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Cpu, HardDrive, MemoryStick, Activity } from 'lucide-react'

interface ServerOverviewProps {
  server: SavedServer
  stats: Stats[]
}

export function ServerOverview({ server, stats }: ServerOverviewProps) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-surface-container-low p-6 rounded-[2rem] border-none shadow-sm flex items-center justify-between">
        <div>
          <div className="text-sm text-outline-variant font-medium">Host</div>
          <div className="text-lg font-bold text-foreground font-mono">{server.host}:{server.port}</div>
        </div>
        <div className="text-right">
          <div className="text-sm text-outline-variant font-medium">User</div>
          <div className="text-lg font-bold text-foreground font-mono">{server.username}</div>
        </div>
      </div>
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard 
          icon={Cpu} 
          label="CPU Usage" 
          value={`${stats[stats.length - 1]?.cpu}%`} 
          color="primary"
        />
        <MetricCard 
          icon={MemoryStick} 
          label="RAM Usage" 
          value={`${stats[stats.length - 1]?.ram}%`} 
          color="secondary"
        />
        <MetricCard 
          icon={HardDrive} 
          label="Disk Usage" 
          value={`${stats[stats.length - 1]?.disk}%`} 
          color="tertiary"
        />
        <MetricCard 
          icon={Activity} 
          label="Network In" 
          value={`${stats[stats.length - 1]?.networkIn} KB/s`} 
          color="error"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Chart */}
        <div className="bg-surface-container p-6 rounded-[2.5rem] border-none shadow-sm">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-primary" /> CPU History
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--outline-variant)" opacity={0.3} />
                <XAxis dataKey="timestamp" tickFormatter={(ts) => new Date(ts).toLocaleTimeString()} hide />
                <YAxis stroke="var(--outline)" fontSize={12} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--surface-container-high)', 
                    borderColor: 'var(--outline-variant)',
                    borderRadius: '12px',
                    color: 'var(--foreground)'
                  }} 
                />
                <Area type="monotone" dataKey="cpu" stroke="var(--primary)" fillOpacity={1} fill="url(#colorCpu)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RAM Chart */}
        <div className="bg-surface-container p-6 rounded-[2.5rem] border-none shadow-sm">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <MemoryStick className="w-5 h-5 text-secondary" /> RAM History
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats}>
                <defs>
                  <linearGradient id="colorRam" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--secondary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--secondary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--outline-variant)" opacity={0.3} />
                <XAxis dataKey="timestamp" hide />
                <YAxis stroke="var(--outline)" fontSize={12} />
                <Tooltip 
                   contentStyle={{ 
                    backgroundColor: 'var(--surface-container-high)', 
                    borderColor: 'var(--outline-variant)',
                    borderRadius: '12px',
                    color: 'var(--foreground)'
                  }} 
                />
                <Area type="monotone" dataKey="ram" stroke="var(--secondary)" fillOpacity={1} fill="url(#colorRam)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Network Chart */}
        <div className="bg-surface-container p-6 rounded-[2.5rem] border-none shadow-sm lg:col-span-2">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-tertiary" /> Network Traffic
          </h3>
          <div className="h-64">
             <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats}>
                <defs>
                  <linearGradient id="colorNetIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--tertiary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--tertiary)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorNetOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--error)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--error)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--outline-variant)" opacity={0.3} />
                <XAxis dataKey="timestamp" hide />
                <YAxis stroke="var(--outline)" fontSize={12} />
                <Tooltip 
                   contentStyle={{ 
                    backgroundColor: 'var(--surface-container-high)', 
                    borderColor: 'var(--outline-variant)',
                    borderRadius: '12px',
                    color: 'var(--foreground)'
                  }} 
                />
                <Area type="monotone" dataKey="networkIn" name="Inbound" stroke="var(--tertiary)" fillOpacity={1} fill="url(#colorNetIn)" />
                <Area type="monotone" dataKey="networkOut" name="Outbound" stroke="var(--error)" fillOpacity={1} fill="url(#colorNetOut)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

function MetricCard({ icon: Icon, label, value, color }: { icon: any, label: string, value: string, color: 'primary' | 'secondary' | 'tertiary' | 'error' }) {
    const colorClasses = {
        primary: 'text-primary bg-primary-container text-primary-container-foreground',
        secondary: 'text-secondary bg-secondary-container text-secondary-container-foreground',
        tertiary: 'text-tertiary bg-tertiary-container text-tertiary-container-foreground',
        error: 'text-error bg-error-container text-error-container-foreground'
    }

    return (
        <div className="bg-surface-container-low p-6 rounded-[2rem] border-none flex flex-col items-start gap-3 shadow-sm">
            <div className={`p-3 rounded-2xl ${colorClasses[color]} bg-opacity-100`}>
                <Icon className="w-6 h-6" />
            </div>
            <div>
                <p className="text-sm text-outline-variant font-medium">{label}</p>
                <p className="text-2xl font-bold text-foreground tracking-tight">{value}</p>
            </div>
        </div>
    )
}
