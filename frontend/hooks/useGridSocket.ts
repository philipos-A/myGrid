import { useEffect, useRef, useState } from 'react'

export function useGridSocket(baZone: string) {
  const [lastEvent, setLastEvent] = useState<any>(null)
  const [connected, setConnected] = useState(false)
  const ws = useRef<WebSocket | null>(null)

  useEffect(() => {
    const url = `${process.env.NEXT_PUBLIC_WS_URL}/${baZone}`
    ws.current = new WebSocket(url)
    ws.current.onopen = () => setConnected(true)
    ws.current.onclose = () => setConnected(false)
    ws.current.onmessage = (e) => {
      try { setLastEvent(JSON.parse(e.data)) } catch {}
    }
    return () => ws.current?.close()
  }, [baZone])

  return { lastEvent, connected }
}
