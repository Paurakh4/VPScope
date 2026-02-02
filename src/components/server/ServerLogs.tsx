import { LogEntry } from '../../lib/mock-data'
import { useState, useMemo } from 'react'
import { Search, Filter, Download, Terminal } from 'lucide-react'
import { format } from 'date-fns'

interface ServerLogsProps {
  logs: LogEntry[]
}

export function ServerLogs({ logs }: ServerLogsProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [serviceFilter, setServiceFilter] = useState<string>('all')

  const uniqueServices = useMemo(() => {
    const services = new Set(logs.map(log => log.service))
    return ['all', ...Array.from(services)]
  }, [logs])

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.service.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesService = serviceFilter === 'all' || log.service === serviceFilter
    return matchesSearch && matchesService
  })

  return (
    <div className="bg-surface-container-low rounded-[2.5rem] overflow-hidden border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100 flex flex-col h-[600px]">
      {/* Toolbar */}
      <div className="bg-surface-container p-4 flex flex-col md:flex-row gap-4 items-center border-b border-outline-variant/20">
        <div className="flex items-center gap-3 text-outline mr-auto px-2">
            <Terminal className="w-5 h-5" />
            <span className="font-mono text-sm font-bold">System Logs</span>
        </div>

        <div className="flex gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
                <input 
                    type="text" 
                    placeholder="Search logs..." 
                    className="w-full bg-surface-variant/50 border-none rounded-full py-2.5 pl-10 pr-4 text-xs text-foreground placeholder-outline focus:ring-2 focus:ring-primary focus:outline-none font-mono transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="relative">
                <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
                <select 
                    className="bg-surface-variant/50 border-none rounded-full py-2.5 pl-10 pr-8 text-xs text-foreground focus:ring-2 focus:ring-primary focus:outline-none font-mono appearance-none cursor-pointer transition-all"
                    value={serviceFilter}
                    onChange={(e) => setServiceFilter(e.target.value)}
                >
                    {uniqueServices.map(service => (
                        <option key={service} value={service}>{service === 'all' ? 'All Services' : service}</option>
                    ))}
                </select>
            </div>
            
            <button className="bg-surface-variant/50 hover:bg-surface-variant text-foreground p-2.5 rounded-full transition-colors active:scale-95" title="Download Logs">
                <Download className="w-4 h-4" />
            </button>
        </div>
      </div>

      {/* Log View */}
      <div className="flex-1 overflow-y-auto p-6 font-mono text-xs space-y-1 custom-scrollbar bg-black/40">
        {filteredLogs.map((log, index) => (
          <div key={index} className="flex gap-4 hover:bg-surface-variant/30 p-1.5 rounded-lg px-3 transition-colors">
            <span className="text-primary min-w-[140px] opacity-80">
                {format(log.timestamp, 'yyyy-MM-dd HH:mm:ss')}
            </span>
            <span className={`min-w-[80px] font-bold ${
                log.service === 'nginx' ? 'text-tertiary' : 
                log.service === 'db' ? 'text-error' : 
                'text-secondary'
            }`}>
                [{log.service}]
            </span>
            <span className="text-foreground/90 break-all">
                {log.message}
            </span>
          </div>
        ))}
        {filteredLogs.length === 0 && (
            <div className="text-outline text-center mt-12">No logs found matching criteria.</div>
        )}
      </div>
      
      {/* Status Bar */}
      <div className="bg-surface-container px-6 py-2 border-t border-outline-variant/20 flex justify-between items-center text-[10px] text-outline font-mono uppercase tracking-wider">
        <span>{filteredLogs.length} lines</span>
        <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            Live Tail
        </span>
      </div>
    </div>
  )
}
