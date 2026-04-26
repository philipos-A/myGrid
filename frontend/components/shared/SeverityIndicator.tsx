"use client"

import { cn } from "@/lib/utils"

interface SeverityIndicatorProps {
  severity: "low" | "elevated" | "critical" | "normal"
  showLabel?: boolean
  size?: "sm" | "md" | "lg"
}

export function SeverityIndicator({ severity, showLabel = true, size = "md" }: SeverityIndicatorProps) {
  const colors = {
    low: "bg-emerald-500",
    normal: "bg-emerald-500",
    elevated: "bg-yellow-500",
    critical: "bg-red-500",
  }

  const sizes = {
    sm: "w-2 h-2",
    md: "w-3 h-3",
    lg: "w-4 h-4",
  }

  const labelColors = {
    low: "text-emerald-700",
    normal: "text-emerald-700",
    elevated: "text-yellow-700",
    critical: "text-red-700",
  }

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          sizes[size],
          colors[severity],
          "rounded-full",
          severity === "critical" && "animate-pulse"
        )}
      />
      {showLabel && (
        <span className={cn("font-mono text-xs uppercase tracking-wider", labelColors[severity])}>
          {severity}
        </span>
      )}
    </div>
  )
}
