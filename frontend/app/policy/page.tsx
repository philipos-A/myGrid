"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useRegion } from "@/hooks/useRegion"
import { fetchPolicyBrief, fetchAlerts, logPolicyIntent, generateBill } from "@/lib/api"
import { LiveIndicator } from "@/components/shared/LiveIndicator"
import { PolicyBriefHero } from "@/components/policy/PolicyBriefHero"
import { PolicyOptions } from "@/components/policy/PolicyOptions"
import { RegionSidebar } from "@/components/policy/RegionSidebar"
import { RegionSelector } from "@/components/policy/RegionSelector"
import { BillModal } from "@/components/policy/BillModal"

export default function PolicyDashboard() {
  const { activeZone, setActiveZone } = useRegion()
  const [connected, setConnected] = useState(false)
  const [policyBrief, setPolicyBrief] = useState<any>(undefined)
  const [loggedIntent, setLoggedIntent] = useState<any>(null)
  const [isDraftingBill, setIsDraftingBill] = useState(false)
  const [billData, setBillData] = useState<{ bill_text: string; ba_zone: string } | null>(null)
  const [billModalOpen, setBillModalOpen] = useState(false)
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

  // Handle logging policy intent + generating draft bill
  const handleLogIntent = async (option: any) => {
    if (!policyBrief || isDraftingBill) return

    setLoggedIntent(option)
    toast.success(`Intent logged: ${option.option}`)
    logPolicyIntent({
      event_id: policyBrief.event_id,
      ba_zone: activeZone,
      action_taken: option.option,
      notes: option.mechanism
    }).catch(() => {})

    setIsDraftingBill(true)
    try {
      const result = await generateBill({
        event_id: policyBrief.event_id,
        ba_zone: activeZone,
        policy_option: option,
        policy_brief: {
          headline: policyBrief.headline,
          what_is_happening: policyBrief.what_is_happening,
          why_it_matters: policyBrief.why_it_matters,
        },
      })
      setBillData(result)
      setBillModalOpen(true)
    } catch {
      toast.error('Failed to generate draft bill')
    } finally {
      setIsDraftingBill(false)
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
    setPolicyBrief(undefined)
    setLoggedIntent(null)
    setIsDraftingBill(false)
    setBillData(null)
    setBillModalOpen(false)
    setUtilization(0)
  }, [activeZone])

  return (
    <div className="min-h-screen bg-zinc-300 grid-backdrop">
      {billModalOpen && billData && (
        <BillModal
          billText={billData.bill_text}
          baZone={billData.ba_zone}
          onClose={() => setBillModalOpen(false)}
        />
      )}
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
                  loggedIntent={loggedIntent}
                  isDraftingBill={isDraftingBill}
                  billReady={!!billData}
                  onViewBill={() => setBillModalOpen(true)}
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
