import { cn } from "../../lib/utils"

interface StatusBadgeProps {
  status: "online" | "offline" | "unknown" | "running" | "stopped" | "failed"
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const styles = {
    online: "bg-primary-container text-primary-container-foreground border-primary/20",
    running: "bg-primary-container text-primary-container-foreground border-primary/20",
    unknown: "bg-surface-variant text-foreground border-outline-variant",
    offline: "bg-surface-variant text-foreground border-outline-variant",
    stopped: "bg-surface-variant text-foreground border-outline-variant",
    failed: "bg-error-container text-error-container-foreground border-error/20",
  }

  const labels = {
    online: "Online",
    offline: "Offline",
    unknown: "Unknown",
    running: "Running",
    stopped: "Stopped",
    failed: "Failed",
  }

  return (
    <span className={cn(
      "inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border-none",
      styles[status],
      className
    )}>
      <span className={cn(
        "w-1.5 h-1.5 rounded-full mr-1.5",
        status === 'online' || status === 'running' ? "bg-primary" :
        status === 'failed' ? "bg-error" : "bg-outline"
      )} />
      {labels[status]}
    </span>
  )
}
