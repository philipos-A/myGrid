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
  loggedIntent?: PolicyOption | null
  isDraftingBill?: boolean
  billReady?: boolean
  onViewBill?: () => void
}

export function PolicyOptions({
  options,
  onLogIntent,
  loggedIntent,
  isDraftingBill,
  billReady,
  onViewBill,
}: PolicyOptionsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {options.map((option, index) => {
        const isLogged = loggedIntent?.option === option.option
        const isOther = loggedIntent !== null && loggedIntent !== undefined && !isLogged

        let buttonLabel: string
        let buttonClass: string
        let buttonDisabled: boolean
        let buttonAction: () => void

        if (isLogged && isDraftingBill) {
          buttonLabel = "Drafting Bill..."
          buttonClass = "bg-emerald-700/60 text-emerald-200 cursor-wait"
          buttonDisabled = true
          buttonAction = () => {}
        } else if (isLogged && billReady) {
          buttonLabel = "View Draft Bill"
          buttonClass = "bg-white text-emerald-900 hover:bg-zinc-100 cursor-pointer"
          buttonDisabled = false
          buttonAction = onViewBill ?? (() => {})
        } else if (isLogged) {
          buttonLabel = "Intent Logged"
          buttonClass = "bg-emerald-600/40 text-emerald-200 cursor-default"
          buttonDisabled = true
          buttonAction = () => {}
        } else if (loggedIntent) {
          buttonLabel = "Log Policy Intent"
          buttonClass = "bg-zinc-400/40 text-zinc-500 cursor-not-allowed"
          buttonDisabled = true
          buttonAction = () => {}
        } else {
          buttonLabel = "Log Policy Intent"
          buttonClass = "bg-emerald-800 text-zinc-100 hover:bg-emerald-700 cursor-pointer"
          buttonDisabled = false
          buttonAction = () => onLogIntent(option)
        }

        return (
          <div
            key={index}
            className={[
              "border p-6 flex flex-col transition-all",
              isLogged
                ? "bg-emerald-900 border-emerald-600"
                : isOther
                ? "bg-zinc-200/40 border-emerald-800/15 opacity-50"
                : "bg-zinc-200/80 border-emerald-800/30 hover:border-emerald-700",
            ].join(" ")}
          >
            {isLogged && (
              <div className="flex items-center gap-2 mb-3">
                {isDraftingBill ? (
                  <>
                    <div className="w-3 h-3 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                    <span className="font-mono text-xs uppercase tracking-wider text-emerald-400">
                      Generating Draft Bill...
                    </span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-emerald-400 rounded-full" />
                    <span className="font-mono text-xs uppercase tracking-wider text-emerald-400">
                      {billReady ? "Draft Bill Ready" : "Intent Logged"}
                    </span>
                  </>
                )}
              </div>
            )}

            <h4 className={`font-bold mb-3 text-lg ${isLogged ? "text-zinc-100" : "text-emerald-900"}`}>
              {option.option}
            </h4>

            <p className={`text-sm mb-4 flex-1 ${isLogged ? "text-emerald-200/80" : "text-emerald-800/70"}`}>
              {option.mechanism}
            </p>

            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2">
                <span className={`font-mono text-xs px-2 py-0.5 ${isLogged ? "bg-emerald-700/50 text-emerald-200" : "bg-emerald-800/10 text-emerald-800"}`}>
                  {option.timeline}
                </span>
              </div>
              {option.precedent && (
                <p className={`text-xs italic ${isLogged ? "text-emerald-300/60" : "text-emerald-800/50"}`}>
                  {option.precedent}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={buttonAction}
              disabled={buttonDisabled}
              className={`w-full font-mono text-xs uppercase tracking-wider py-2 transition-colors ${buttonClass}`}
            >
              {buttonLabel}
            </button>
          </div>
        )
      })}
    </div>
  )
}
