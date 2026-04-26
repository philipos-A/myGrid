"use client"

const STATE_META: Record<string, { abbr: string; grid: [number, number][] }> = {
  virginia: {
    abbr: "VA",
    grid: [[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[1,2],[2,2],[3,2]],
  },
  arizona: {
    abbr: "AZ",
    grid: [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[1,3]],
  },
  texas: {
    abbr: "TX",
    grid: [[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[1,3],[2,3]],
  },
  california: {
    abbr: "CA",
    grid: [[0,0],[1,0],[0,1],[1,1],[0,2],[1,2],[0,3],[0,4]],
  },
}

interface StateOutlineProps {
  state: "virginia" | "arizona" | "texas" | "california"
  children: React.ReactNode
  className?: string
}

export function StateOutline({ state, children, className = "" }: StateOutlineProps) {
  const meta = STATE_META[state]

  return (
    <div
      className={`relative border border-emerald-800/30 bg-zinc-200/80 overflow-hidden ${className}`}
    >
      {/* Dot grid background */}
      <svg
        className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={`dots-${state}`} x="0" y="0" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.5" fill="rgb(6,78,59)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#dots-${state})`} />
      </svg>

      {/* State abbreviation watermark */}
      <div className="absolute bottom-3 right-4 font-mono font-black text-emerald-900/8 text-6xl select-none pointer-events-none leading-none">
        {meta.abbr}
      </div>

      {/* Top accent bar */}
      <div className="absolute top-0 left-0 right-0 h-px bg-emerald-700/40" />

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center p-5 text-center gap-1">
        {children}
      </div>
    </div>
  )
}
