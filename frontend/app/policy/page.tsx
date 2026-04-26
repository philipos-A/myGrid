"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { useRegion } from "@/hooks/useRegion"
import { fetchPolicyBrief, fetchAlerts, logPolicyIntent } from "@/lib/api"
import { LiveIndicator } from "@/components/shared/LiveIndicator"
import { PolicyBriefHero } from "@/components/policy/PolicyBriefHero"
import { PolicyOptions } from "@/components/policy/PolicyOptions"
import { RegionSidebar } from "@/components/policy/RegionSidebar"
import { RegionSelector } from "@/components/policy/RegionSelector"

export default function PolicyDashboard() {
  const { activeZone, setActiveZone } = useRegion()
  const [connected, setConnected] = useState(false)
  const [policyBrief, setPolicyBrief] = useState<any>(null)
  const [utilization, setUtilization] = useState(0)
  const [dcContributionMw, setDcContributionMw] = useState(0)

  // Fetch policy brief
  const fetchBrief = useCallback(async () => {
    try {
      const data = await fetchPolicyBrief(activeZone)
      setPolicyBrief(data)
      setConnected(true)
    } catch {
      setConnected(false)
    }
  }, [activeZone])

  // Fetch latest alert for utilization
  const fetchLatestAlert = useCallback(async () => {
    try {
      const data = await fetchAlerts(activeZone)
      if (Array.isArray(data) && data.length > 0) {
        setUtilization(data[0].utilization_pct ?? 0)
        setDcContributionMw(data[0].dc_contribution_mw ?? 450)
      }
    } catch {}
  }, [activeZone])

  // Handle logging policy intent
  const handleLogIntent = async (option: any) => {
    if (!policyBrief) return
    
    try {
      await logPolicyIntent({
        event_id: policyBrief.event_id,
        ba_zone: activeZone,
        action_taken: option.option,
        notes: option.mechanism
      })
      alert('Policy intent logged successfully')
    } catch {
      alert('Failed to log policy intent')
    }
  }

  // Initial fetch and polling
  useEffect(() => {
    fetchBrief()
    fetchLatestAlert()

    const briefInterval = setInterval(fetchBrief, 15000)
    const alertInterval = setInterval(fetchLatestAlert, 10000)

    return () => {
      clearInterval(briefInterval)
      clearInterval(alertInterval)
    }
  }, [fetchBrief, fetchLatestAlert])

  // Reset when zone changes
  useEffect(() => {
    setPolicyBrief(null)
    setUtilization(0)
  }, [activeZone])

  return (
    <div className="min-h-screen bg-zinc-300 grid-backdrop">
      {/* Top Bar */}
      <header className="border-b border-emerald-800/30 bg-zinc-200/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[1800px] mx-auto px-6 py-4 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-mono text-lg font-bold tracking-tight text-emerald-900">
              myGrid
            </Link>
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 border-l border-emerald-800/30 pl-6">
              Policy View
            </span>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <RegionSelector 
              activeZone={activeZone} 
              onZoneChange={setActiveZone} 
            />
            <div className="border-l border-emerald-800/30 pl-4">
              <LiveIndicator connected={connected} />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1800px] mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content - 2 columns */}
          <div className="lg:col-span-2 space-y-8">
            {/* Hero Brief */}
            <PolicyBriefHero brief={policyBrief} />

            {/* Policy Options */}
            {policyBrief?.policy_options && (
              <div>
                <h2 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
                  Policy Options
                </h2>
                <PolicyOptions 
                  options={policyBrief.policy_options}
                  eventId={policyBrief.event_id}
                  baZone={activeZone}
                  onLogIntent={handleLogIntent}
                />
              </div>
            )}
          </div>

          {/* Sidebar - 1 column */}
          <div className="lg:col-span-1">
            <RegionSidebar 
              zone={activeZone}
              utilization={utilization}
              dcContributionMw={dcContributionMw}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
