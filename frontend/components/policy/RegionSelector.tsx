"use client"

import { REGIONS, ZONE_COLORS } from "@/hooks/useRegion"

interface RegionSelectorProps {
  activeZone: string
  onZoneChange: (zone: string) => void
}

export function RegionSelector({ activeZone, onZoneChange }: RegionSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {REGIONS.map((region) => {
        const isActive = activeZone === region.ba_zone
        const color = ZONE_COLORS[region.ba_zone]
        
        return (
          <button
            key={region.ba_zone}
            type="button"
            aria-pressed={isActive}
            onClick={() => onZoneChange(region.ba_zone)}
            className={`
              flex items-center gap-2 px-4 py-2 font-sans text-sm
              border transition-all duration-200
              ${isActive 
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
            <span>{region.name}</span>
            <span className={`
              font-mono text-xs px-1.5 py-0.5
              ${isActive ? 'bg-emerald-800' : 'bg-zinc-300'}
            `}>
              {region.state}
            </span>
          </button>
        )
      })}
    </div>
  )
}
