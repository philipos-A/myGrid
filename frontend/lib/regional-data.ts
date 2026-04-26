export const REGIONAL_DATA: Record<string, {
  generationMix: { name: string; value: number; color: string }[]
  legislation: string[]
  dcClusters: string[]
}> = {
  DOMI: {
    generationMix: [
      { name: 'Nuclear', value: 31, color: '#4ade80' },
      { name: 'Gas', value: 47, color: '#facc15' },
      { name: 'Solar', value: 4, color: '#fb923c' },
      { name: 'Wind', value: 2, color: '#60a5fa' },
      { name: 'Coal', value: 12, color: '#6b7280' },
      { name: 'Hydro', value: 4, color: '#38bdf8' },
    ],
    legislation: ['Virginia Clean Economy Act', 'HB 1526 Data Center Disclosure', 'SB 1416 Grid Modernization (pending)'],
    dcClusters: ['Loudoun County Corridor (4200 MW)', 'Prince William County (800 MW)', 'Manassas Tech Park (400 MW)'],
  },
  APS: {
    generationMix: [
      { name: 'Nuclear', value: 28, color: '#4ade80' },
      { name: 'Gas', value: 38, color: '#facc15' },
      { name: 'Solar', value: 22, color: '#fb923c' },
      { name: 'Wind', value: 8, color: '#60a5fa' },
      { name: 'Coal', value: 2, color: '#6b7280' },
      { name: 'Hydro', value: 2, color: '#38bdf8' },
    ],
    legislation: ['Arizona Renewable Energy Standard', 'SB 1175 Data Center Tax Incentive', 'HB 2745 Grid Resilience Act (pending)'],
    dcClusters: ['Elliot Road Technology Corridor (1800 MW)', 'Mesa Campus (600 MW)', 'Chandler Tech Park (450 MW)'],
  },
  ERCOT_NORTH: {
    generationMix: [
      { name: 'Wind', value: 38, color: '#60a5fa' },
      { name: 'Gas', value: 40, color: '#facc15' },
      { name: 'Nuclear', value: 11, color: '#4ade80' },
      { name: 'Solar', value: 8, color: '#fb923c' },
      { name: 'Coal', value: 3, color: '#6b7280' },
    ],
    legislation: ['SB 2012 Grid Reliability Act', 'HB 1500 Dispatchable Generation', 'SB 6 Energy Security (pending)'],
    dcClusters: ['DFW Metroplex Corridor (1200 MW)', 'Allen Campus (400 MW)', 'Fort Worth Tech Park (600 MW)'],
  },
  CISO_PGAE: {
    generationMix: [
      { name: 'Solar', value: 28, color: '#fb923c' },
      { name: 'Gas', value: 34, color: '#facc15' },
      { name: 'Wind', value: 14, color: '#60a5fa' },
      { name: 'Hydro', value: 15, color: '#38bdf8' },
      { name: 'Nuclear', value: 9, color: '#4ade80' },
    ],
    legislation: ['SB 100 Clean Energy Act', 'AB 205 Grid Reliability', 'Title 24 DC Efficiency Standards', 'AB 1228 Large Load Demand Response (pending)'],
    dcClusters: ['Silicon Valley Cluster (900 MW)', 'Santa Clara Campus (500 MW)', 'San Jose Data Center Row (600 MW)'],
  },
}
