from __future__ import annotations
import httpx
from datetime import datetime, timezone

PJM_BASE_URL = "https://api.pjm.com/api/v1"

async def fetch_instantaneous_load() -> dict | None:
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{PJM_BASE_URL}/inst_load",
                headers={"Ocp-Apim-Subscription-Key": ""},
                timeout=10
            )
            data = response.json()
            if not data:
                return None
            latest = data[0] if isinstance(data, list) else data
            return {
                "ba_zone": "DOMI",
                "period": datetime.now(timezone.utc).isoformat(),
                "load_mw": float(latest.get("instantaneous_load", 0)),
                "source": "PJM-DataMiner2"
            }
        except Exception as e:
            print(f"PJM fetch error: {e}")
            return None
