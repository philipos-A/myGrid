from __future__ import annotations
import httpx
import os
from dotenv import load_dotenv

load_dotenv()

NREL_API_KEY = os.getenv("NREL_API_KEY").strip()
NREL_BASE_URL = "https://developer.nrel.gov/api/solar"

APS_LAT = 33.4152
APS_LON = -111.8315

async def fetch_solar_forecast() -> dict | None:
    params = {
        "api_key": NREL_API_KEY,
        "lat": APS_LAT,
        "lon": APS_LON,
        "attributes": "ghi",
        "names": "tmy",
        "leap_day": "false",
        "interval": "60",
        "utc": "true"
    }

    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{NREL_BASE_URL}/solar_resource/v1.json",
                params=params,
                timeout=15
            )
            data = response.json()
            ghi = data.get("outputs", {}).get("avg_ghi", {}).get("annual", None)
            return {
                "ba_zone": "APS",
                "avg_solar_ghi": ghi,
                "source": "NREL-NSRDB",
                "note": "Annual average GHI for Mesa AZ — used to calibrate evening ramp severity"
            }
        except Exception as e:
            print(f"NREL fetch error: {e}")
            return None
