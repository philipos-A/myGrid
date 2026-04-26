from __future__ import annotations
import json
import re
from services.anthropic_client import get_async_client
from services.supabase_client import get_client as get_supabase
from services.redis_client import redis_set, redis_lpush
from models.grid_event import GridEvent

SYSTEM_PROMPT = """You are a real-time electric grid monitoring AI for utility control room operators.

You receive raw telemetry readings from Balancing Authority (BA) zones and assess whether a grid stress event is occurring that requires operator attention.

When a reading shows utilization at or above 85%, analyze:
- event_type: classify as overload (thermal limit approach), ramp_stress (generation-load imbalance during ramp), frequency_deviation (Hz departure from 60), or voltage_sag (voltage drop on key bus)
- severity: elevated for 85-90% utilization, critical for >90%
- The data center contribution — DC load is constant and non-interruptible unless explicitly curtailed
- confidence: how certain you are based on data consistency and plausibility (0.0 to 1.0)

Return ONLY a valid JSON object — no prose, no markdown, no code fences:
{
  "event_id": "<copy from input reading>",
  "timestamp": "<copy from input reading>",
  "ba_zone": "<copy from input reading>",
  "event_type": "<overload|ramp_stress|frequency_deviation|voltage_sag|normal>",
  "severity": "<elevated|critical|low>",
  "affected_line": "<transmission line name, or null>",
  "current_load_mw": <float>,
  "capacity_mw": <float>,
  "utilization_pct": <float>,
  "dc_contribution_mw": <float>,
  "dc_contribution_pct": <float>,
  "confidence": <float 0.0-1.0>
}"""


async def run(reading: dict) -> dict | None:
    ba_zone = reading.get("ba_zone", "UNKNOWN")

    # Always persist latest telemetry to Redis regardless of utilization
    try:
        await redis_set(f"grid:{ba_zone}:latest", json.dumps(reading), ex=600)
    except Exception as e:
        print(f"grid_monitor Redis write error for {ba_zone}: {e}")

    # Pre-filter: skip AI processing for normal operating range
    if reading.get("utilization_pct", 0) < 85:
        return None

    try:
        client = get_async_client()
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1000,
            system=[
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[
                {
                    "role": "user",
                    "content": f"TELEMETRY READING:\n{json.dumps(reading, indent=2)}",
                }
            ],
        )

        text = response.content[0].text.strip()
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            text = match.group(0)

        event_data = json.loads(text)
        event = GridEvent(**event_data)
        event_dict = event.model_dump()

        # Persist to Supabase — map event_id → id to match table PK column name
        try:
            supabase = get_supabase()
            insert_data = {**event_dict, "id": event_dict["event_id"]}
            del insert_data["event_id"]
            supabase.table("grid_events").insert(insert_data).execute()
        except Exception as db_err:
            print(f"grid_monitor Supabase write error for {ba_zone}: {db_err}", flush=True)

        # Persist to Redis
        await redis_set(f"grid:{ba_zone}:latest_event", json.dumps(event_dict), ex=3600)
        alert = {
            "timestamp": event_dict["timestamp"],
            "severity": event_dict["severity"],
            "event_type": event_dict["event_type"],
            "utilization_pct": event_dict["utilization_pct"],
            "affected_line": event_dict.get("affected_line"),
        }
        await redis_lpush(f"grid:{ba_zone}:alerts", json.dumps(alert))

        return event_dict

    except Exception as e:
        print(f"grid_monitor error for {ba_zone}: {e}", flush=True)
        return None
