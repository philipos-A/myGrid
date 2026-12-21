"use client"

import { cn } from "@/lib/utils"

interface Option {
  option_id: number
  action_type: string
  target: string
  reduction_mw: number
  duration_hrs: number
  estimated_cost_usd: number
  feasibility: 'immediate' | '15min' | '1hr'
  tradeoffs: string
}

interface RecommendationsData {
  event_id: string
  ba_zone: string
  options: Option[]
  recommended_option_id: number
}

interface RecommendationsPanelProps {
  data: RecommendationsData | null
  onApprove: (option: Option, eventId: string) => void
}

export function RecommendationsPanel({ data, onApprove }: RecommendationsPanelProps) {
  const getFeasibilityStyles = (feasibility: string) => {
    switch (feasibility) {
      case 'immediate':
        return 'bg-emerald-500 text-white'
      case '15min':
        return 'bg-yellow-500 text-emerald-900'
      default:
        return 'bg-zinc-400 text-white'
    }
  }

  return (
    <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
      <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
        AI Recommendations
      </h3>

      {!data ? (
        <div className="text-center py-8 text-emerald-800/50 font-mono text-sm">
          Select an alert to view recommendations
        </div>
      ) : (
        <div className="space-y-4">
          {data.options.map((option) => {
            const isRecommended = option.option_id === data.recommended_option_id
            
            return (
              <div
                key={option.option_id}
                className={cn(
                  "bg-zinc-100 p-4 border-2 transition-all",
                  isRecommended 
                    ? "border-emerald-600 shadow-lg shadow-emerald-900/10" 
                    : "border-transparent"
                )}
              >
                {isRecommended && (
                  <div className="font-mono text-xs text-emerald-600 uppercase mb-2">
                    Recommended
                  </div>
                )}
                
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono text-xs uppercase px-2 py-0.5 bg-emerald-800 text-zinc-100">
                    {option.action_type.replace('_', ' ')}
                  </span>
                  <span className={cn("font-mono text-xs uppercase px-2 py-0.5", getFeasibilityStyles(option.feasibility))}>
                    {option.feasibility}
                  </span>
                </div>
                
                <div className="text-sm text-emerald-900 mb-3 line-clamp-2">
                  {option.target}
                </div>
                
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div>
                    <div className="font-mono text-xs text-emerald-800/60">REDUCTION</div>
                    <div className="font-mono text-lg font-bold text-emerald-900">
                      {option.reduction_mw} MW
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-xs text-emerald-800/60">DURATION</div>
                    <div className="font-mono text-lg font-bold text-emerald-900">
                      {option.duration_hrs}h
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-xs text-emerald-800/60">COST</div>
                    <div className="font-mono text-lg font-bold text-emerald-900">
                      ${option.estimated_cost_usd.toLocaleString()}
                    </div>
                  </div>
                </div>
                
                <div className="text-xs text-emerald-800/70 mb-4">
                  {option.tradeoffs}
                </div>
                
                <button
                  type="button"
                  aria-label={`Approve ${option.action_type.replace('_', ' ')}: ${option.target}`}
                  onClick={() => onApprove(option, data.event_id)}
                  className="w-full font-mono text-xs uppercase tracking-wider py-2 bg-emerald-800 text-zinc-100 hover:bg-emerald-700 transition-colors"
                >
                  Approve
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
