"use client"

import { cn } from "@/lib/utils"

interface Alert {
  timestamp: string
  severity: 'low' | 'elevated' | 'critical'
  event_type: string
  utilization_pct: number
  affected_line: string
}

interface AlertFeedProps {
  alerts: Alert[]
  onAlertClick: (alert: Alert) => void
  selectedAlert?: Alert | null
}

export function AlertFeed({ alerts, onAlertClick, selectedAlert }: AlertFeedProps) {
  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'critical':
        return {
          border: 'border-l-4 border-l-red-500',
          badge: 'bg-red-500 text-white',
          pulse: true
        }
      case 'elevated':
        return {
          border: 'border-l-4 border-l-yellow-500',
          badge: 'bg-yellow-500 text-emerald-900',
          pulse: false
        }
      default:
        return {
          border: 'border-l-4 border-l-emerald-500',
          badge: 'bg-emerald-500 text-white',
          pulse: false
        }
    }
  }

  return (
    <div className="bg-zinc-200/80 border border-emerald-800/30 p-6 h-full flex flex-col">
      <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
        Alert Feed
      </h3>

      <div className="flex-1 overflow-y-auto space-y-3">
        {alerts.length === 0 ? (
          <div className="text-center py-8 text-emerald-800/50 font-mono text-sm">
            No active alerts
          </div>
        ) : (
          alerts.slice(0, 10).map((alert, index) => {
            const styles = getSeverityStyles(alert.severity)
            const isSelected = selectedAlert?.timestamp === alert.timestamp
            
            return (
              <button
                key={index}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onAlertClick(alert)}
                className={cn(
                  "w-full text-left bg-zinc-100 p-4 transition-all duration-200",
                  styles.border,
                  styles.pulse && "animate-pulse",
                  isSelected ? "ring-2 ring-emerald-600" : "hover:bg-zinc-50"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={cn("font-mono text-xs uppercase px-2 py-0.5", styles.badge)}>
                    {alert.severity}
                  </span>
                  <span className="font-mono text-xs text-emerald-800/50">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                
                <div className="font-mono text-sm text-emerald-900 uppercase mb-1">
                  {alert.event_type}
                </div>
                
                <div className="text-xs text-emerald-800/70 mb-2 truncate">
                  {alert.affected_line}
                </div>
                
                {/* Mini utilization bar */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-zinc-300">
                    <div 
                      className={cn(
                        "h-full",
                        alert.utilization_pct >= 92 ? "bg-red-500" :
                        alert.utilization_pct >= 85 ? "bg-yellow-500" : "bg-emerald-500"
                      )}
                      style={{ width: `${Math.min(alert.utilization_pct, 100)}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-emerald-800">
                    {alert.utilization_pct.toFixed(1)}%
                  </span>
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
