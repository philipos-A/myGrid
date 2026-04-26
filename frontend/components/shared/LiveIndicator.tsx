"use client"

interface LiveIndicatorProps {
  connected: boolean
}

export function LiveIndicator({ connected }: LiveIndicatorProps) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-2 h-2 rounded-full ${
          connected 
            ? 'bg-emerald-500 animate-pulse' 
            : 'bg-zinc-400'
        }`}
      />
      <span className={`font-mono text-xs uppercase tracking-wider ${
        connected ? 'text-emerald-700' : 'text-zinc-500'
      }`}>
        {connected ? 'LIVE' : 'OFFLINE'}
      </span>
    </div>
  )
}
