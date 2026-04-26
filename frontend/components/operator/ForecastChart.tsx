"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { SeverityIndicator } from '@/components/shared/SeverityIndicator'

interface ForecastData {
  ba_zone: string
  peak_load_mw: number
  peak_hour_utc: number
  risk_level: 'normal' | 'elevated' | 'critical'
  hourly_curve: { hour_utc: number; load_mw: number; dc_mw: number }[]
  confidence: number
}

interface ForecastChartProps {
  data: ForecastData | null
}

export function ForecastChart({ data }: ForecastChartProps) {
  if (!data) {
    return (
      <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
          24-Hour Forecast
        </h3>
        <div className="h-64 flex flex-col items-center justify-center gap-2">
          <div className="w-4 h-4 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin" />
          <p className="font-mono text-xs text-emerald-800/50 uppercase tracking-wider">Generating forecast...</p>
        </div>
      </div>
    )
  }

  const chartData = data.hourly_curve ?? []

  return (
    <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60">
          24-Hour Forecast
        </h3>
        <SeverityIndicator severity={data.risk_level} size="sm" />
      </div>

      {/* Peak Info */}
      <div className="flex items-baseline gap-4 mb-4">
        <div>
          <span className="font-mono text-xs text-emerald-800/60">PEAK LOAD</span>
          <div className="font-mono text-2xl font-bold text-emerald-900">
            {data.peak_load_mw.toLocaleString()} MW
          </div>
        </div>
        <div>
          <span className="font-mono text-xs text-emerald-800/60">PEAK HOUR</span>
          <div className="font-mono text-xl font-bold text-emerald-900">
            {data.peak_hour_utc}:00 UTC
          </div>
        </div>
        <div>
          <span className="font-mono text-xs text-emerald-800/60">CONFIDENCE</span>
          <div className="font-mono text-xl font-bold text-emerald-900">
            {(data.confidence * 100).toFixed(0)}%
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#a1a1aa" opacity={0.3} />
            <XAxis 
              dataKey="hour_utc" 
              tick={{ fill: '#3f3f46', fontSize: 10, fontFamily: 'monospace' }}
              tickFormatter={(value) => `${value}:00`}
            />
            <YAxis 
              tick={{ fill: '#3f3f46', fontSize: 10, fontFamily: 'monospace' }}
              tickFormatter={(value) => `${value}`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#e4e4e7', 
                border: '1px solid #064e3b',
                fontFamily: 'monospace',
                fontSize: 12
              }}
              formatter={(value: number) => [`${value.toLocaleString()} MW`]}
            />
            <Legend 
              wrapperStyle={{ fontFamily: 'monospace', fontSize: 11 }}
            />
            <Line 
              type="monotone" 
              dataKey="load_mw" 
              name="Total Load"
              stroke="#059669" 
              strokeWidth={2}
              dot={false}
            />
            <Line 
              type="monotone" 
              dataKey="dc_mw" 
              name="DC Load"
              stroke="#eab308" 
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
