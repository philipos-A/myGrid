"use client"

import { useEffect, useState } from "react"

interface HeartbeatLineProps {
  utilization: number
}

export function HeartbeatLine({ utilization }: HeartbeatLineProps) {
  const [position, setPosition] = useState(0)
  
  // Color based on utilization thresholds
  const getColor = () => {
    if (utilization >= 92) return '#ef4444' // red
    if (utilization >= 85) return '#eab308' // yellow
    return '#22c55e' // green
  }

  // Pulse rate based on utilization (faster when higher)
  const pulseRate = Math.max(200, 1000 - (utilization * 8))

  useEffect(() => {
    const interval = setInterval(() => {
      setPosition(prev => (prev + 1) % 100)
    }, pulseRate / 100)
    return () => clearInterval(interval)
  }, [pulseRate])

  return (
    <div className="w-full h-1 bg-zinc-300 overflow-hidden relative">
      <div
        className="absolute h-full w-8 transition-all duration-100"
        style={{
          left: `${position}%`,
          background: `linear-gradient(90deg, transparent, ${getColor()}, transparent)`,
        }}
      />
    </div>
  )
}
