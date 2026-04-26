"use client"

interface PolicyOption {
  option: string
  mechanism: string
  timeline: string
  precedent: string
}

interface PolicyOptionsProps {
  options: PolicyOption[]
  eventId: string
  baZone: string
  onLogIntent: (option: PolicyOption) => void
}

export function PolicyOptions({ options, onLogIntent }: PolicyOptionsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {options.map((option, index) => (
        <div
          key={index}
          className="bg-zinc-200/80 border border-emerald-800/30 p-6 flex flex-col hover:border-emerald-700 transition-colors"
        >
          <h4 className="font-bold text-emerald-900 mb-3 text-lg">
            {option.option}
          </h4>
          
          <p className="text-sm text-emerald-800/70 mb-4 flex-1">
            {option.mechanism}
          </p>
          
          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs px-2 py-0.5 bg-emerald-800/10 text-emerald-800">
                {option.timeline}
              </span>
            </div>
            {option.precedent && (
              <p className="text-xs text-emerald-800/50 italic">
                {option.precedent}
              </p>
            )}
          </div>
          
          <button
            onClick={() => onLogIntent(option)}
            className="w-full font-mono text-xs uppercase tracking-wider py-2 bg-emerald-800 text-zinc-100 hover:bg-emerald-700 transition-colors"
          >
            Log Policy Intent
          </button>
        </div>
      ))}
    </div>
  )
}
