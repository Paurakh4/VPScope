import { Process } from '../../lib/mock-data'
import { useState } from 'react'
import { ArrowUpDown, Search } from 'lucide-react'

interface ServerProcessesProps {
  processes: Process[]
}

export function ServerProcesses({ processes }: ServerProcessesProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [sortConfig, setSortConfig] = useState<{ key: keyof Process; direction: 'asc' | 'desc' } | null>(null)

  const filteredProcesses = processes.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.user.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const sortedProcesses = [...filteredProcesses].sort((a, b) => {
    if (!sortConfig) return 0
    const { key, direction } = sortConfig
    if (a[key] < b[key]) return direction === 'asc' ? -1 : 1
    if (a[key] > b[key]) return direction === 'asc' ? 1 : -1
    return 0
  })

  const requestSort = (key: keyof Process) => {
    let direction: 'asc' | 'desc' = 'asc'
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'
    }
    setSortConfig({ key, direction })
  }

  return (
    <div className="bg-surface-container-low rounded-[2.5rem] overflow-hidden border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
      <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center gap-4">
        <h3 className="font-bold text-xl px-2">Active Processes</h3>
        <div className="relative max-w-xs w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
            <input 
                type="text" 
                placeholder="Search processes..." 
                className="w-full bg-surface-variant/50 border-none rounded-full py-3 pl-11 pr-5 text-sm focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-variant/20 text-outline-variant text-sm uppercase tracking-wider font-bold">
              <th className="p-6 cursor-pointer hover:text-primary transition-colors" onClick={() => requestSort('pid')}>
                <div className="flex items-center gap-2">PID <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="p-6 cursor-pointer hover:text-primary transition-colors" onClick={() => requestSort('name')}>
                <div className="flex items-center gap-2">Name <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="p-6 cursor-pointer hover:text-primary transition-colors" onClick={() => requestSort('user')}>
                <div className="flex items-center gap-2">User <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="p-6 cursor-pointer hover:text-primary transition-colors" onClick={() => requestSort('cpu')}>
                <div className="flex items-center gap-2">CPU % <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="p-6 cursor-pointer hover:text-primary transition-colors" onClick={() => requestSort('ram')}>
                <div className="flex items-center gap-2">RAM % <ArrowUpDown className="w-3 h-3" /></div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/10">
            {sortedProcesses.map((process) => (
              <tr key={process.pid} className="hover:bg-surface-container transition-colors group">
                <td className="p-6 font-mono text-sm text-outline-variant group-hover:text-foreground">{process.pid}</td>
                <td className="p-6 font-bold text-foreground">{process.name}</td>
                <td className="p-6 text-sm text-outline-variant">{process.user}</td>
                <td className="p-6 font-mono text-sm font-medium">{process.cpu.toFixed(1)}%</td>
                <td className="p-6 font-mono text-sm font-medium">{process.ram.toFixed(1)}%</td>
              </tr>
            ))}
            {sortedProcesses.length === 0 && (
                <tr>
                    <td colSpan={5} className="p-12 text-center text-outline-variant">No processes found matching "{searchTerm}"</td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
