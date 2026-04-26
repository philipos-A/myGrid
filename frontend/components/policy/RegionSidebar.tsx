"use client"

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { REGIONAL_DATA } from '@/lib/regional-data'

interface RegionSidebarProps {
  zone: string
  utilization: number
  dcContributionMw: number
}

export function RegionSidebar({ zone, utilization, dcContributionMw }: RegionSidebarProps) {
  const regionalData = REGIONAL_DATA[zone]
  const homesEquivalent = Math.round(dcContributionMw * 190)

  return (
    <div className="space-y-6">
      {/* Utilization Plain English */}
      <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
          Grid Status
        </h3>
        <p className="text-2xl font-bold text-emerald-900 mb-2">
          Grid is operating at <span className={
            utilization >= 92 ? 'text-red-600' :
            utilization >= 85 ? 'text-yellow-600' : 'text-emerald-600'
          }>{utilization.toFixed(1)}%</span> of capacity
        </p>
        <p className="text-emerald-800/70">
          Data centers are consuming the equivalent of <span className="font-bold text-emerald-900">{homesEquivalent.toLocaleString()}</span> homes
        </p>
      </div>

      {/* Generation Mix */}
      <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
          Generation Mix
        </h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={regionalData?.generationMix ?? []}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
                dataKey="value"
              >
                {regionalData?.generationMix.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#e4e4e7', 
                  border: '1px solid #064e3b',
                  fontFamily: 'monospace',
                  fontSize: 12
                }}
                formatter={(value: number) => [`${value}%`]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-4">
          {regionalData?.generationMix.map((item) => (
            <div key={item.name} className="flex items-center gap-2">
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: item.color }}
              />
              <span className="text-xs text-emerald-800">
                {item.name} ({item.value}%)
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Active Legislation */}
      <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
          Active Legislation
        </h3>
        <ul className="space-y-2">
          {regionalData?.legislation.map((item, index) => (
            <li key={index} className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
              <span className="text-sm text-emerald-800/80">
                {item}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* DC Clusters */}
      <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
        <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
          Data Center Clusters
        </h3>
        <ul className="space-y-2">
          {regionalData?.dcClusters.map((item, index) => (
            <li key={index} className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
              <span className="text-sm text-emerald-800/80">
                {item}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
