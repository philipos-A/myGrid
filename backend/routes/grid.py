import json
from fastapi import APIRouter
from services.redis_client import redis_get, redis_lrange
from services.supabase_client import get_client as get_supabase

router = APIRouter()

ZONES = {
    "DOMI": "Northern Virginia / PJM Dominion",
    "APS": "Greater Phoenix / Arizona Public Service",
    "ERCOT_NORTH": "Dallas-Fort Worth / ERCOT North Zone",
    "CISO_PGAE": "Silicon Valley / CAISO PG&E Zone",
}


async def _redis_or_supabase(redis_key: str, table: str, zone: str):
    """Read from Redis; fall back to latest Supabase record if Redis returns nothing."""
    raw = await redis_get(redis_key)
    if raw:
        try:
            parsed = json.loads(raw)
            if isinstance(parsed, list):
                return json.loads(parsed[0])
            return parsed
        except Exception:
            pass

    supabase = get_supabase()
    resp = (
        supabase.table(table)
        .select("*")
        .eq("ba_zone", zone)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    return resp.data[0] if resp.data else None


@router.get("/zones")
async def get_zones():
    return [{"ba_zone": zone, "region_name": name} for zone, name in ZONES.items()]


@router.get("/{ba_zone}/status")
async def get_status(ba_zone: str):
    return await _redis_or_supabase(
        f"grid:{ba_zone}:latest", "grid_events", ba_zone
    )


@router.get("/{ba_zone}/alerts")
async def get_alerts(ba_zone: str):
    raw_list = await redis_lrange(f"grid:{ba_zone}:alerts", 0, 9)
    alerts = []
    for item in raw_list:
        try:
            parsed = json.loads(item)
            if isinstance(parsed, list):
                alerts.append(json.loads(parsed[0]))
            else:
                alerts.append(parsed)
        except Exception:
            alerts.append(item)

    if not alerts:
        supabase = get_supabase()
        resp = (
            supabase.table("grid_events")
            .select("*")
            .eq("ba_zone", ba_zone)
            .order("created_at", desc=True)
            .limit(10)
            .execute()
        )
        alerts = resp.data or []

    return alerts


@router.get("/{ba_zone}/forecast")
async def get_forecast(ba_zone: str):
    return await _redis_or_supabase(
        f"grid:{ba_zone}:forecast", "forecasts", ba_zone
    )


@router.get("/{ba_zone}/recommendations")
async def get_recommendations(ba_zone: str):
    return await _redis_or_supabase(
        f"grid:{ba_zone}:recommendations", "recommendations", ba_zone
    )


@router.get("/{ba_zone}/policy-brief")
async def get_policy_brief(ba_zone: str):
    return await _redis_or_supabase(
        f"grid:{ba_zone}:policy_brief", "policy_briefs", ba_zone
    )
