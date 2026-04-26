from __future__ import annotations
import json
import re
from datetime import datetime, timezone
from services.anthropic_client import get_async_client
from services.supabase_client import get_client as get_supabase
from services.redis_client import redis_set, redis_get
from services.nrel_client import fetch_solar_forecast
from models.forecast import Forecast

SYSTEM_PROMPT = """You are a power systems demand forecasting AI for electric utility operations.

Given recent grid telemetry and historical context, produce a 24-hour ahead load forecast for a Balancing Authority (BA) zone with explicit data center (DC) load contribution broken out at each hour.

Forecasting rules:
- Reason over load trends, time of day, and any available historical data to project the next 24 hours
- For APS (Arizona Public Service): explicitly model the evening solar dropoff. Solar generation drops sharply after 17:00 local Phoenix time (00:00-01:00 UTC in summer months). DC cooling load does NOT decrease when solar drops — the compound effect of falling generation and sustained DC demand creates a critical ramp stress window in hours 0-6 UTC. This must be reflected with elevated load_mw and dc_mw values in those hours
- risk_level: "normal" if projected peak utilization < 80% of capacity, "elevated" for 80-90%, "critical" for >90%
- confidence: base on data recency and completeness (0.0 = no data, 1.0 = full real-time feed)
- Express all load values in MW
- Return exactly 24 HourlyPoint entries in hourly_curve, one per UTC hour (0 through 23)

Return ONLY valid JSON matching this exact schema — no prose, no markdown, no code fences:
{
  "ba_zone": "<zone>",
  "forecast_horizon_hrs": 24,
  "peak_load_mw": <float>,
  "peak_hour_utc": <int 0-23>,
  "dc_peak_contribution_mw": <float>,
  "risk_level": "<normal|elevated|critical>",
  "hourly_curve": [
    {"hour_utc": 0, "load_mw": <float>, "dc_mw": <float>},
    {"hour_utc": 1, "load_mw": <float>, "dc_mw": <float>},
    ... (24 entries total, hour_utc 0 through 23)
  ],
  "confidence": <float 0.0-1.0>
}"""


async def run(ba_zone: str, trigger: str = "scheduled") -> dict | None:
    try:
        # Pull last 72 hours of forecasts from Supabase for trend context (best-effort)
        recent_forecasts = []
        try:
            supabase = get_supabase()
            history_resp = (
                supabase.table("forecasts")
                .select("*")
                .eq("ba_zone", ba_zone)
                .order("created_at", desc=True)
                .limit(72)
                .execute()
            )
            recent_forecasts = history_resp.data or []
        except Exception as db_err:
            print(f"demand_forecast Supabase history read error for {ba_zone}: {db_err}", flush=True)

        # Pull latest telemetry from Redis
        latest_raw = await redis_get(f"grid:{ba_zone}:latest")
        latest_telemetry = json.loads(latest_raw) if latest_raw else {}

        user_parts = [
            f"BA ZONE: {ba_zone}",
            f"TRIGGER: {trigger}",
            f"CURRENT UTC TIME: {datetime.now(timezone.utc).isoformat()}",
        ]

        if latest_telemetry:
            user_parts.append(
                f"\nLATEST TELEMETRY:\n{json.dumps(latest_telemetry, indent=2)}"
            )

        if recent_forecasts:
            # Send the 5 most recent for context without overwhelming the context window
            user_parts.append(
                f"\nRECENT FORECAST HISTORY ({len(recent_forecasts)} records available, showing last 5):\n"
                f"{json.dumps(recent_forecasts[:5], indent=2)}"
            )

        # APS-specific: include NREL solar resource data
        if ba_zone == "APS":
            solar_data = await fetch_solar_forecast()
            if solar_data:
                user_parts.append(
                    f"\nNREL SOLAR RESOURCE DATA FOR APS:\n{json.dumps(solar_data, indent=2)}"
                )
            user_parts.append(
                "\nAPS SOLAR RAMP NOTE: Solar drops sharply after 17:00 local Phoenix time "
                "(00:00-01:00 UTC in summer). DC cooling load stays elevated. "
                "Model elevated load_mw and dc_mw in hours 0-6 UTC to reflect this compound ramp."
            )

        user_message = "\n".join(user_parts)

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
            messages=[{"role": "user", "content": user_message}],
        )

        text = response.content[0].text.strip()
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            text = match.group(0)

        forecast_data = json.loads(text)
        forecast = Forecast(**forecast_data)
        forecast_dict = forecast.model_dump()

        # Persist to Supabase (best-effort — don't let DB errors kill the Redis write)
        try:
            supabase.table("forecasts").insert(forecast_dict).execute()
        except Exception as db_err:
            print(f"demand_forecast Supabase write error for {ba_zone}: {db_err}", flush=True)

        # Persist to Redis
        await redis_set(f"grid:{ba_zone}:forecast", json.dumps(forecast_dict), ex=3600)

        return forecast_dict

    except Exception as e:
        print(f"demand_forecast error for {ba_zone}: {e}", flush=True)
        return None
