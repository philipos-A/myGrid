from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, List

router = APIRouter()


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, ba_zone: str):
        await websocket.accept()
        if ba_zone not in self.active_connections:
            self.active_connections[ba_zone] = []
        self.active_connections[ba_zone].append(websocket)

    def disconnect(self, websocket: WebSocket, ba_zone: str):
        connections = self.active_connections.get(ba_zone, [])
        try:
            connections.remove(websocket)
        except ValueError:
            pass

    async def broadcast_to_zone(self, ba_zone: str, message: dict):
        connections = list(self.active_connections.get(ba_zone, []))
        dead = []
        for ws in connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws, ba_zone)

    async def broadcast_all(self, message: dict):
        for ba_zone in list(self.active_connections.keys()):
            await self.broadcast_to_zone(ba_zone, message)


manager = ConnectionManager()


@router.websocket("/{ba_zone}")
async def websocket_endpoint(websocket: WebSocket, ba_zone: str):
    await manager.connect(websocket, ba_zone)
    try:
        while True:
            # Keep the connection alive; handle any client-sent messages
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, ba_zone)
    except Exception:
        manager.disconnect(websocket, ba_zone)
