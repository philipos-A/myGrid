"use client"

// Simplified state outline SVG paths for Virginia, Arizona, Texas, California
const STATE_PATHS: Record<string, { path: string; viewBox: string }> = {
  virginia: {
    viewBox: "0 0 200 120",
    path: "M10,60 L30,30 L60,25 L90,15 L120,10 L150,15 L180,25 L190,40 L185,55 L170,70 L140,80 L120,95 L90,100 L60,95 L40,85 L20,75 Z",
  },
  arizona: {
    viewBox: "0 0 160 200",
    path: "M10,10 L150,10 L150,40 L140,50 L150,60 L150,190 L10,190 L10,150 L30,130 L20,110 L10,90 Z",
  },
  texas: {
    viewBox: "0 0 200 200",
    path: "M60,10 L100,10 L120,5 L140,10 L160,15 L175,25 L190,50 L185,80 L175,100 L165,120 L150,140 L130,160 L110,175 L90,190 L70,185 L50,175 L35,160 L25,140 L15,120 L10,100 L15,80 L25,60 L40,40 L50,25 Z",
  },
  california: {
    viewBox: "0 0 140 220",
    path: "M50,10 L80,5 L100,10 L120,25 L130,50 L125,80 L115,110 L100,140 L80,170 L60,190 L40,200 L25,210 L15,195 L10,170 L15,140 L25,110 L35,80 L40,50 L45,30 Z",
  },
}

interface StateOutlineProps {
  state: "virginia" | "arizona" | "texas" | "california"
  children: React.ReactNode
  className?: string
}

export function StateOutline({ state, children, className = "" }: StateOutlineProps) {
  const stateData = STATE_PATHS[state]

  return (
    <div className={`relative ${className}`}>
      {/* State outline background */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox={stateData.viewBox}
        preserveAspectRatio="xMidYMid meet"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d={stateData.path}
          fill="rgba(6, 78, 59, 0.05)"
          stroke="rgba(6, 78, 59, 0.3)"
          strokeWidth="2"
        />
      </svg>
      {/* Content overlay */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center p-6 text-center">
        {children}
      </div>
    </div>
  )
}
