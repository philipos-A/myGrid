"use client"

import { ZONE_COLORS } from "@/hooks/useRegion"

interface ZoneBadgeProps {
  zone: string
  active?: boolean
  onClick?: () => void
}

export function ZoneBadge({ zone, active = false, onClick }: ZoneBadgeProps) {
  const color = ZONE_COLORS[zone] || '#6b7280'
  
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`
        flex items-center gap-2 px-3 py-1.5 font-mono text-xs uppercase tracking-wider
        border transition-all duration-200
        ${active 
          ? 'bg-emerald-900 text-zinc-100 border-emerald-700' 
          : 'bg-zinc-200 text-emerald-900 border-emerald-800/30 hover:border-emerald-700 hover:bg-zinc-100'
        }
      `}
    >
      <div 
        aria-hidden="true"
        className="w-2 h-2 rounded-full" 
        style={{ backgroundColor: color }}
      />
      {zone}
    </button>
  )
}
