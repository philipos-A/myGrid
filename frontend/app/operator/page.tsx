"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { useRegion } from "@/hooks/useRegion"
import { fetchAlerts, fetchForecast, fetchRecommendations, fetchZoneStatus, logOperatorDecision } from "@/lib/api"
import { ZoneBadge } from "@/components/shared/ZoneBadge"
import { LiveIndicator } from "@/components/shared/LiveIndicator"
import { TelemetryPanel } from "@/components/operator/TelemetryPanel"
import { ForecastChart } from "@/components/operator/ForecastChart"
import { AlertFeed } from "@/components/operator/AlertFeed"
import { RecommendationsPanel } from "@/components/operator/RecommendationsPanel"
import { ActionLog } from "@/components/operator/ActionLog"

export default function OperatorDashboard() {
  const { activeZone, setActiveZone, regions } = useRegion()
  const [connected, setConnected] = useState(false)
  const [telemetry, setTelemetry] = useState<any>(null)
  const [forecast, setForecast] = useState<any>(null)
  const [alerts, setAlerts] = useState<any[]>([])
  const [recommendations, setRecommendations] = useState<any>(null)
  const [selectedAlert, setSelectedAlert] = useState<any>(null)
  const [actions, setActions] = useState<any[]>([])
  const [pendingAction, setPendingAction] = useState<any>(null)

  // Fetch telemetry data
  const fetchTelemetry = useCallback(async () => {
    try {
      const data = await fetchZoneStatus(activeZone)
      setTelemetry(data)
      setConnected(true)
    } catch {
      setConnected(false)
    }
  }, [activeZone])

  // Fetch forecast data
  const fetchForecastData = useCallback(async () => {
    try {
      const data = await fetchForecast(activeZone)
      setForecast(data)
    } catch {}
  }, [activeZone])

  // Fetch alerts
  const fetchAlertsData = useCallback(async () => {
    try {
      const data = await fetchAlerts(activeZone)
      setAlerts(Array.isArray(data) ? data : [])
    } catch {}
  }, [activeZone])

  // Handle alert click
  const handleAlertClick = async (alert: any) => {
    setSelectedAlert(alert)
    try {
      const data = await fetchRecommendations(activeZone)
      setRecommendations(data)
    } catch {}
  }

  // Handle approve action
  const handleApprove = (option: any, eventId: string) => {
    setActions(prev => [{
      timestamp: new Date().toISOString(),
      action_type: option.action_type,
      target: option.target,
      zone: activeZone
    }, ...prev])
    setRecommendations(null)
    setSelectedAlert(null)

    // Simulate the reduction effect on live telemetry
    if (option.reduction_mw) {
      setTelemetry((prev: any) => {
        if (!prev) return prev
        const newLoad = Math.max(0, prev.current_load_mw - option.reduction_mw)
        const newUtil = prev.capacity_mw > 0 ? (newLoad / prev.capacity_mw) * 100 : 0
        return {
          ...prev,
          current_load_mw: Math.round(newLoad * 10) / 10,
          utilization_pct: Math.round(newUtil * 100) / 100,
        }
      })
    }

    // Show implementing banner for 30 seconds
    setPendingAction(option)
    setTimeout(() => setPendingAction(null), 30000)

    logOperatorDecision({
      event_id: eventId,
      ba_zone: activeZone,
      action_taken: option.action_type,
      notes: `Approved ${option.target} for ${option.reduction_mw}MW reduction`
    }).catch(() => {})
  }

  // Initial fetch and polling
  useEffect(() => {
    fetchTelemetry()
    fetchForecastData()
    fetchAlertsData()

    const telemetryInterval = setInterval(fetchTelemetry, 8000)
    const forecastInterval = setInterval(fetchForecastData, 30000)
    const alertsInterval = setInterval(fetchAlertsData, 10000)

    return () => {
      clearInterval(telemetryInterval)
      clearInterval(forecastInterval)
      clearInterval(alertsInterval)
    }
  }, [fetchTelemetry, fetchForecastData, fetchAlertsData])

  // Reset data when zone changes
  useEffect(() => {
    setTelemetry(null)
    setForecast(null)
    setAlerts([])
    setRecommendations(null)
    setSelectedAlert(null)
    setPendingAction(null)
  }, [activeZone])

  return (
    <div className="min-h-screen bg-zinc-300 grid-backdrop">
      {/* Top Bar */}
      <header className="border-b border-emerald-800/30 bg-zinc-200/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[1800px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-y-3 gap-x-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-mono text-lg font-bold tracking-tight text-emerald-900">
              myGrid
            </Link>
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 border-l border-emerald-800/30 pl-6">
              Operator View
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {regions.map((region) => (
                <ZoneBadge
                  key={region.ba_zone}
                  zone={region.ba_zone}
                  active={activeZone === region.ba_zone}
                  onClick={() => setActiveZone(region.ba_zone)}
                />
              ))}
            </div>
            <div className="border-l border-emerald-800/30 pl-4">
              <LiveIndicator connected={connected} />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1800px] mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column */}
          <div className="space-y-6">
            <TelemetryPanel data={telemetry} pendingAction={pendingAction} />
            <ForecastChart data={forecast} />
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <div className="h-[400px]">
              <AlertFeed 
                alerts={alerts} 
                onAlertClick={handleAlertClick}
                selectedAlert={selectedAlert}
              />
            </div>
            <RecommendationsPanel 
              data={recommendations} 
              onApprove={handleApprove}
            />
          </div>
        </div>

        {/* Action Log */}
        <div className="mt-6">
          <ActionLog actions={actions} />
        </div>
      </main>
    </div>
  )
}
