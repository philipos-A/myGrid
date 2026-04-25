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
    try:
        event = await grid_monitor.run(reading)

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
            print(f"dispatch_optimizer gather error: {rec}")
            rec = None
        if isinstance(ctx, BaseException):
            print(f"regional_context gather error: {ctx}")
            ctx = None

        # Policy translator runs after regional_context completes
        brief = await policy_translator.run(ctx or {}, event)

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
            print(f"broadcast error: {e}")

        return result

    except Exception as e:
        print(f"orchestrator.process_reading error: {e}")
        return {}


async def run_forecast(ba_zone: str) -> dict | None:
    return await demand_forecast.run(ba_zone, trigger="scheduled")
