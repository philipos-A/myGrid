import { useState } from 'react'

export const REGIONS = [
  { ba_zone: 'DOMI', name: 'Northern Virginia', state: 'VA' },
  { ba_zone: 'APS', name: 'Greater Phoenix', state: 'AZ' },
  { ba_zone: 'ERCOT_NORTH', name: 'Dallas–Fort Worth', state: 'TX' },
  { ba_zone: 'CISO_PGAE', name: 'Silicon Valley', state: 'CA' },
]

export const ZONE_COLORS: Record<string, string> = {
  DOMI: '#3b82f6',
  APS: '#f97316',
  ERCOT_NORTH: '#22c55e',
  CISO_PGAE: '#a855f7',
}

export function useRegion() {
  const [activeZone, setActiveZone] = useState('DOMI')
  const activeRegion = REGIONS.find(r => r.ba_zone === activeZone)!
  return { activeZone, setActiveZone, activeRegion, regions: REGIONS }
}
