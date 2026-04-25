from __future__ import annotations
import httpx
import os
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

EIA_API_KEY = os.getenv("EIA_API_KEY").strip()
EIA_BASE_URL = "https://api.eia.gov/v2/electricity/rto/region-data/data/"

BA_ZONE_MAP = {
    "DOMI": "DOM",
    "APS": "AZPS",
    "ERCOT_NORTH": "ERCO",
    "CISO_PGAE": "CISO"
}

async def fetch_zone_load(ba_zone: str) -> dict | None:
    respondent = BA_ZONE_MAP.get(ba_zone)
    if not respondent:
        return None

    params = {
        "api_key": EIA_API_KEY,
        "frequency": "hourly",
        "data[0]": "value",
        "facets[respondent][]": respondent,
        "facets[type][]": "D",
        "sort[0][column]": "period",
        "sort[0][direction]": "desc",
        "length": 1
    }

    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(EIA_BASE_URL, params=params, timeout=10)
            data = response.json()
            rows = data.get("response", {}).get("data", [])
            if not rows:
                return None
            row = rows[0]
            return {
                "ba_zone": ba_zone,
                "period": row.get("period"),
                "load_mw": float(row.get("value", 0)),
                "source": "EIA-930"
            }
        except Exception as e:
            print(f"EIA fetch error for {ba_zone}: {e}")
            return None

async def fetch_all_zones() -> list:
    results = []
    for zone in BA_ZONE_MAP.keys():
        reading = await fetch_zone_load(zone)
        if reading:
            results.append(reading)
    return results
