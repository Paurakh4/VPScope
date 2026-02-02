import { Service } from '../../lib/mock-data'
import { CheckCircle, AlertTriangle, XCircle, RefreshCw } from 'lucide-react'

interface ServerServicesProps {
  services: Service[]
}

export function ServerServices({ services }: ServerServicesProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
      {services.map((service, index) => (
        <ServiceCard key={service.name} service={service} index={index} />
      ))}
    </div>
  )
}

function ServiceCard({ service, index }: { service: Service, index: number }) {
  const statusConfig = {
    running: {
      icon: CheckCircle,
      color: 'text-primary',
      bgColor: 'bg-primary-container',
      borderColor: 'border-primary/20',
      label: 'Running'
    },
    stopped: {
      icon: XCircle,
      color: 'text-outline',
      bgColor: 'bg-surface-variant',
      borderColor: 'border-outline/20',
      label: 'Stopped'
    },
    failed: {
      icon: AlertTriangle,
      color: 'text-error',
      bgColor: 'bg-error-container',
      borderColor: 'border-error/20',
      label: 'Failed'
    }
  }

  const config = statusConfig[service.status]
  const Icon = config.icon

  return (
    <div 
      className={`bg-surface-container-low p-6 rounded-[2rem] border-none hover:bg-surface-container transition-all duration-300 hover:shadow-lg group relative overflow-hidden`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className={`absolute top-0 right-0 p-4 rounded-bl-[2rem] ${config.bgColor} opacity-20 group-hover:opacity-100 transition-opacity duration-300`}>
         <Icon className={`w-8 h-8 ${config.color}`} />
      </div>

      <div className="flex justify-between items-start mb-6 relative z-10">
        <h3 className="font-bold text-xl text-foreground tracking-tight">{service.name}</h3>
      </div>

      <div className="flex items-center gap-2 mb-6">
        <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide ${config.bgColor} ${config.color}`}>
          <Icon className="w-3.5 h-3.5" />
          {config.label}
        </div>
      </div>

      <div className="flex items-center text-sm text-outline-variant gap-2 font-medium">
        <RefreshCw className="w-4 h-4" />
        <span>Restarts: {service.restarts}</span>
      </div>

      {/* Action buttons (Mock) */}
      <div className="mt-6 pt-5 border-t border-outline-variant/20 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0 duration-300">
        <button className="flex-1 py-2.5 px-4 rounded-full text-sm font-bold bg-primary text-primary-foreground hover:brightness-110 transition-all shadow-md active:scale-95">
          Restart
        </button>
        <button className="flex-1 py-2.5 px-4 rounded-full text-sm font-bold bg-surface-variant text-foreground hover:bg-outline-variant transition-all active:scale-95">
          Logs
        </button>
      </div>
    </div>
  )
}
