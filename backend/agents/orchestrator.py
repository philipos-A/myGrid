from __future__ import annotations
import asyncio
from agents import grid_monitor, demand_forecast, dispatch_optimizer
from agents import regional_context as regional_context_agent
from agents import policy_translator

# No-op until set_broadcast() is called by the WebSocket manager at startup
broadcast = lambda x: None  # noqa: E731


def set_broadcast(fn):
    global broadcast
    broadcast = fn


async def process_reading(reading: dict) -> dict:
    zone = reading.get("ba_zone", "?")
    util = reading.get("utilization_pct", 0)
    try:
        event = await grid_monitor.run(reading)

        if event is not None:
            print(f"[ORCH] grid_monitor.run() zone={zone} util={util} → EVENT id={event.get('event_id','?')}", flush=True)
        elif util >= 85:
            print(f"[ORCH] grid_monitor.run() zone={zone} util={util} → None (error — expected event at this utilization)", flush=True)

        if event is None:
            return {}

        # Fire dispatch_optimizer and regional_context in parallel
        rec, ctx = await asyncio.gather(
            dispatch_optimizer.run(event),
            regional_context_agent.run(event),
            return_exceptions=True,
        )

        # Treat exceptions from gather as None results
        if isinstance(rec, BaseException):
            print(f"[ORCH] dispatch_optimizer gather error: {rec}", flush=True)
            rec = None
        if isinstance(ctx, BaseException):
            print(f"[ORCH] regional_context gather error: {ctx}", flush=True)
            ctx = None

        # TEMP DEBUG
        print(f"[ORCH] after gather zone={zone}: rec={'OK' if rec else 'None'} ctx={'OK' if ctx else 'None'}", flush=True)

        # Policy translator runs after regional_context completes
        brief = await policy_translator.run(ctx or {}, event)

        # TEMP DEBUG
        print(f"[ORCH] policy_translator zone={zone}: brief={'OK' if brief else 'None'}", flush=True)

        result = {
            "event": event,
            "recommendations": rec,
            "context": ctx,
            "brief": brief,
        }

        # Broadcast to all connected WebSocket clients
        try:
            broadcast_result = broadcast(result)
            if asyncio.iscoroutine(broadcast_result):
                await broadcast_result
        except Exception as e:
            print(f"broadcast error: {e}", flush=True)

        return result

    except Exception as e:
        print(f"[ORCH] process_reading EXCEPTION zone={zone} util={util}: {e}", flush=True)
        return {}


async def run_forecast(ba_zone: str) -> dict | None:
    return await demand_forecast.run(ba_zone, trigger="scheduled")
