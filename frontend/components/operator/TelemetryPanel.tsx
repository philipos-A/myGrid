"use client"

import { HeartbeatLine } from "@/components/shared/HeartbeatLine"

interface TelemetryData {
  current_load_mw: number
  capacity_mw: number
  utilization_pct: number
  dc_contribution_mw: number
  dc_contribution_pct: number
  confidence: number
  last_updated: string
}

interface PendingAction {
  action_type: string
  target: string
  reduction_mw: number
}

interface TelemetryPanelProps {
  data: TelemetryData | null
  pendingAction?: PendingAction | null
}

export function TelemetryPanel({ data, pendingAction }: TelemetryPanelProps) {
  const utilization = data?.utilization_pct ?? 0
  
  const getProgressColor = () => {
    if (utilization >= 92) return 'bg-red-500'
    if (utilization >= 85) return 'bg-yellow-500'
    return 'bg-emerald-500'
  }

  const getUtilizationTextColor = () => {
    if (utilization >= 92) return 'text-red-600'
    if (utilization >= 85) return 'text-yellow-600'
    return 'text-emerald-700'
  }

  return (
    <div className="bg-zinc-200/80 border border-emerald-800/30 overflow-hidden">
      {pendingAction && (
        <div className="bg-emerald-800 text-zinc-100 px-6 py-2 flex items-center gap-3">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse flex-shrink-0" />
          <span className="font-mono text-xs uppercase tracking-wider">
            Implementing: {pendingAction.action_type.replace(/_/g, ' ')} — {pendingAction.reduction_mw}MW reduction in progress
          </span>
        </div>
      )}
      <div className="p-6">
      <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
        Grid Telemetry
      </h3>

      {/* Main Utilization Display */}
      <div className="mb-6">
        <div className="flex items-baseline justify-between mb-2">
          <span className="font-mono text-5xl font-bold text-emerald-900">
            {utilization.toFixed(1)}
            <span className="text-2xl text-emerald-800/60">%</span>
          </span>
          <span className={`font-mono text-sm uppercase ${getUtilizationTextColor()}`}>
            {utilization >= 92 ? 'CRITICAL' : utilization >= 85 ? 'ELEVATED' : 'NORMAL'}
          </span>
        </div>
        
        {/* Progress Bar */}
        <div className="w-full h-4 bg-zinc-300 overflow-hidden">
          <div 
            className={`h-full transition-all duration-500 ${getProgressColor()}`}
            style={{ width: `${Math.min(utilization, 100)}%` }}
          />
        </div>
        
        {/* Heartbeat Line */}
        <div className="mt-2">
          <HeartbeatLine utilization={utilization} />
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-1">
            Current Load
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-900">
            {(data?.current_load_mw ?? 0).toLocaleString()}
            <span className="text-sm text-emerald-800/60 ml-1">MW</span>
          </div>
        </div>
        <div>
          <div className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-1">
            Capacity
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-900">
            {(data?.capacity_mw ?? 0).toLocaleString()}
            <span className="text-sm text-emerald-800/60 ml-1">MW</span>
          </div>
        </div>
        <div>
          <div className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-1">
            DC Contribution
          </div>
          <div className="font-mono text-xl font-bold text-emerald-900">
            {(data?.dc_contribution_mw ?? 0).toLocaleString()}
            <span className="text-sm text-emerald-800/60 ml-1">MW</span>
            <span className="text-sm text-emerald-700 ml-2">
              ({(data?.dc_contribution_pct ?? 0).toFixed(1)}%)
            </span>
          </div>
        </div>
        <div>
          <div className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-1">
            Confidence
          </div>
          <div className="font-mono text-xl font-bold text-emerald-900">
            {((data?.confidence ?? 0) * 100).toFixed(0)}%
          </div>
        </div>
      </div>

      {/* Last Updated */}
      <div className="mt-4 pt-4 border-t border-emerald-800/20">
        <span className="font-mono text-xs text-emerald-800/50">
          Last updated: {data?.last_updated ? new Date(data.last_updated).toLocaleTimeString() : '--:--:--'}
        </span>
      </div>
      </div>
    </div>
  )
}
