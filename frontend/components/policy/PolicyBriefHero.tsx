"use client"

import { cn } from "@/lib/utils"

interface PolicyBrief {
  event_id: string
  ba_zone: string
  headline: string
  constituent_impact: string
  what_is_happening: string
  why_it_matters: string
  policy_options: {
    option: string
    mechanism: string
    timeline: string
    precedent: string
  }[]
  urgency: 'monitor' | 'act_soon' | 'act_now'
}

interface PolicyBriefHeroProps {
  brief: PolicyBrief | null | undefined
}

export function PolicyBriefHero({ brief }: PolicyBriefHeroProps) {
  const getUrgencyStyles = (urgency: string) => {
    switch (urgency) {
      case 'act_now':
        return {
          badge: 'bg-red-500 text-white animate-pulse',
          label: 'ACT NOW'
        }
      case 'act_soon':
        return {
          badge: 'bg-amber-500 text-emerald-900',
          label: 'ACT SOON'
        }
      default:
        return {
          badge: 'bg-blue-500 text-white',
          label: 'MONITOR'
        }
    }
  }

  if (brief === undefined) {
    return (
      <div className="bg-zinc-200/80 border border-emerald-800/30 p-8 text-center">
        <div className="flex items-center justify-center gap-2">
          <div className="w-3 h-3 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin" />
          <p className="text-emerald-800/50 font-mono text-sm">Loading policy brief...</p>
        </div>
      </div>
    )
  }

  if (brief === null) {
    return (
      <div className="bg-zinc-200/80 border border-emerald-800/30 p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-wider text-emerald-800/40 mb-2">No Active Events</p>
        <p className="text-emerald-800/50 font-mono text-sm">
          Policy briefs are generated when grid stress events are detected. Monitoring all zones...
        </p>
      </div>
    )
  }

  const urgencyStyles = getUrgencyStyles(brief.urgency)

  return (
    <div className="bg-zinc-200/80 border border-emerald-800/30 p-8">
      {/* Urgency Badge */}
      <div className="flex items-center gap-4 mb-6">
        <span className={cn("font-mono text-xs uppercase px-3 py-1", urgencyStyles.badge)}>
          {urgencyStyles.label}
        </span>
        <span className="font-mono text-xs text-emerald-800/60 uppercase">
          {brief.ba_zone}
        </span>
      </div>

      {/* Headline */}
      <h1 className="text-3xl lg:text-4xl font-bold text-emerald-900 mb-6 leading-tight">
        {brief.headline}
      </h1>

      {/* Constituent Impact */}
      <p className="text-xl text-emerald-800 mb-8 leading-relaxed">
        {brief.constituent_impact}
      </p>

      {/* What/Why Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-3">
            What is Happening
          </h3>
          <p className="text-emerald-800/80 leading-relaxed">
            {brief.what_is_happening}
          </p>
        </div>
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-3">
            Why It Matters
          </h3>
          <p className="text-emerald-800/80 leading-relaxed">
            {brief.why_it_matters}
          </p>
        </div>
      </div>
    </div>
  )
}
