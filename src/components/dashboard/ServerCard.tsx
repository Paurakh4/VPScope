import { Link } from '@tanstack/react-router'
import { SavedServer } from '../../lib/servers'
import { StatusBadge } from '../ui/StatusBadge'
import { Cpu, HardDrive, MemoryStick } from 'lucide-react'

interface ServerCardProps {
  server: SavedServer
}

export function ServerCard({ server }: ServerCardProps) {
  // Mock usage data for the card
  const cpuUsage = Math.floor(Math.random() * 80) + 10
  const ramUsage = Math.floor(Math.random() * 70) + 20
  const diskUsage = Math.floor(Math.random() * 60) + 30

  return (
    <Link 
      to="/server/$id"
      params={{ id: server.id }}
      className="group block"
    >
      <div className="h-full p-8 rounded-[2rem] bg-surface hover:bg-surface-container transition-all duration-300 border-none hover:shadow-xl hover:-translate-y-1 relative overflow-hidden group-hover:ring-2 group-hover:ring-primary/20">
        
        <div className="flex justify-between items-start mb-8 relative">
          <div>
            <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors tracking-tight">
              {server.name}
            </h3>
            <p className="text-sm text-outline-variant font-mono mt-1">{server.host}</p>
          </div>
          <StatusBadge status={server.status ?? "unknown"} />
        </div>

        <div className="grid grid-cols-3 gap-4 relative">
          <div className="flex flex-col gap-1">
            <div className="flex items-center text-xs text-outline mb-1">
              <Cpu className="w-3 h-3 mr-1" /> CPU
            </div>
            <div className="h-1.5 w-full bg-surface-variant rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary rounded-full transition-all duration-1000" 
                style={{ width: `${cpuUsage}%` }} 
              />
            </div>
            <span className="text-xs font-medium text-foreground mt-1">{cpuUsage}%</span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center text-xs text-outline mb-1">
              <MemoryStick className="w-3 h-3 mr-1" /> RAM
            </div>
            <div className="h-1.5 w-full bg-surface-variant rounded-full overflow-hidden">
              <div 
                className="h-full bg-secondary rounded-full transition-all duration-1000" 
                style={{ width: `${ramUsage}%` }} 
              />
            </div>
            <span className="text-xs font-medium text-foreground mt-1">{ramUsage}%</span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center text-xs text-outline mb-1">
              <HardDrive className="w-3 h-3 mr-1" /> Disk
            </div>
            <div className="h-1.5 w-full bg-surface-variant rounded-full overflow-hidden">
              <div 
                className="h-full bg-tertiary rounded-full transition-all duration-1000" 
                style={{ width: `${diskUsage}%` }} 
              />
            </div>
            <span className="text-xs font-medium text-foreground mt-1">{diskUsage}%</span>
          </div>
        </div>
        
        <div className="mt-6 pt-4 border-t border-outline-variant/30 flex justify-between items-center text-xs text-outline">
            <span>{server.os ?? "Unknown OS"}</span>
            <span>{typeof server.uptimeSeconds === "number" ? `Up: ${Math.floor(server.uptimeSeconds / 86400)}d` : "Up: —"}</span>
        </div>
      </div>
    </Link>
  )
}
