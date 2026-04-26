const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export async function fetchZoneStatus(baZone: string) {
  const res = await fetch(`${BASE}/grid/${baZone}/status`)
  return res.json()
}

export async function fetchAlerts(baZone: string) {
  const res = await fetch(`${BASE}/grid/${baZone}/alerts`)
  return res.json()
}

export async function fetchForecast(baZone: string) {
  const res = await fetch(`${BASE}/grid/${baZone}/forecast`)
  return res.json()
}

export async function fetchRecommendations(baZone: string) {
  const res = await fetch(`${BASE}/grid/${baZone}/recommendations`)
  return res.json()
}

export async function fetchPolicyBrief(baZone: string) {
  const res = await fetch(`${BASE}/grid/${baZone}/policy-brief`)
  return res.json()
}

export async function logOperatorDecision(payload: {
  event_id: string
  ba_zone: string
  action_taken: string
  notes: string
}) {
  await fetch(`${BASE}/actions/operator-decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
}

export async function logPolicyIntent(payload: {
  event_id: string
  ba_zone: string
  action_taken: string
  notes: string
}) {
  await fetch(`${BASE}/actions/policy-intent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
}

export async function generateBill(payload: {
  event_id?: string
  ba_zone: string
  policy_option: object
  policy_brief: object
}) {
  const res = await fetch(`${BASE}/actions/generate-bill`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<{ bill_text: string; ba_zone: string; event_id: string }>
}
