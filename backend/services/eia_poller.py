"""
Live telemetry poller for all four BA zones.

Priority per zone:
  DOMI       — EIA only  (no credentialed PJM/Dominion public feed)
  APS        — EIA only  (no credentialed APS public feed)
  ERCOT_NORTH — ERCOT public API first, EIA fallback
  CISO_PGAE  — CAISO OASIS first, EIA fallback

Output shape matches simulation_engine.py exactly so the rest of the pipeline
(grid_monitor, orchestrator, Redis writes) receives identical inputs.
"""
from __future__ import annotations

import asyncio
import io
import json
import os
import random
import uuid
import zipfile
from datetime import datetime, timedelta, timezone
from typing import Callable

import httpx
from dotenv import load_dotenv

load_dotenv()

EIA_API_KEY: str = os.getenv("EIA_API_KEY", "").strip()
EIA_BASE_URL = "https://api.eia.gov/v2/electricity/rto/region-data/data/"

ZONES = ["DOMI", "APS", "ERCOT_NORTH", "CISO_PGAE"]

# EIA-930 respondent codes — DOMI maps to "DOM" (the correct EIA code)
EIA_BA_MAP = {
    "DOMI": "DOM",
    "APS": "AZPS",
    "ERCOT_NORTH": "ERCO",
    "CISO_PGAE": "CISO",
}

# Capacity values sized to match what each API actually reports.
# DOMI/APS: EIA respondent codes DOM and AZPS each cover a single utility BA,
#   so zone-level capacity is the right denominator.
# ERCOT/CAISO: the ERCOT public API and CAISO OASIS return total-interconnection
#   demand (~40-80 GW and ~25-50 GW respectively), so capacity must be at the
#   same scale — otherwise utilization_pct overflows 100 %.
CAPACITY_MW = {
    "DOMI": 22000,
    "APS": 9500,
    "ERCOT_NORTH": 85000,   # full ERCOT BA reliable capacity
    "CISO_PGAE": 65000,     # full CAISO BA resource mix
}

# DC baseline scaled to maintain ~10-12 % contribution at typical spring demand.
# Full-BA DC load is higher than the simulation's North-Zone fiction.
DC_BASE_MW = {
    "DOMI": 4200,   # NoVA data-center corridor
    "APS": 1800,    # Phoenix / Goodyear campuses
    "ERCOT_NORTH": 6000,   # DFW + Austin hyperscaler hubs
    "CISO_PGAE": 4000,     # Silicon Valley + Sacramento corridor
}

# Stress scenarios preserved from simulation_engine.py for demo pipeline activation
STRESS_SCENARIOS = [
    {
        "zone": "DOMI",
        "event_type": "overload",
        "affected_line": "Loudoun-Manassas 500kV",
        "utilization_spike": 0.94,
        "dc_spike_mw": 800,
        "severity": "critical",
    },
    {
        "zone": "APS",
        "event_type": "ramp_stress",
        "affected_line": "Palo Verde-Phoenix 345kV",
        "utilization_spike": 0.89,
        "dc_spike_mw": 400,
        "severity": "elevated",
    },
    {
        "zone": "ERCOT_NORTH",
        "event_type": "frequency_deviation",
        "affected_line": "DFW North Interconnect",
        "utilization_spike": 0.91,
        "dc_spike_mw": 600,
        "severity": "critical",
    },
    {
        "zone": "CISO_PGAE",
        "event_type": "voltage_sag",
        "affected_line": "Santa Clara-San Jose 230kV",
        "utilization_spike": 0.87,
        "dc_spike_mw": 350,
        "severity": "elevated",
    },
]

# One stress event per this many full-loop iterations (2 × 60 s = 120 s cadence)
STRESS_INTERVAL_TICKS = 2

# Per-zone last-known-good reading cache — used when all live sources fail
_last_readings: dict[str, dict] = {}


# ---------------------------------------------------------------------------
# Reading builder
# ---------------------------------------------------------------------------

def _build_reading(ba_zone: str, load_mw: float, confidence: float = 0.90) -> dict:
    capacity = CAPACITY_MW[ba_zone]
    dc_mw = DC_BASE_MW[ba_zone] * random.uniform(0.90, 1.05)
    utilization = load_mw / capacity if capacity > 0 else 0

    return {
        "event_id": str(uuid.uuid4()),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ba_zone": ba_zone,
        "event_type": "normal",
        "severity": "low",
        "affected_line": None,
        "current_load_mw": round(load_mw, 1),
        "capacity_mw": capacity,
        "utilization_pct": round(utilization * 100, 2),
        "dc_contribution_mw": round(dc_mw, 1),
        "dc_contribution_pct": round((dc_mw / load_mw) * 100, 2) if load_mw > 0 else 0.0,
        "confidence": confidence,
    }


def _inject_stress(base_reading: dict, scenario: dict) -> dict:
    """Overlay a stress scenario onto a real-load base reading."""
    capacity = base_reading["capacity_mw"]
    noise = random.uniform(-0.02, 0.02)
    utilization = scenario["utilization_spike"] + noise
    load_mw = capacity * utilization
    dc_mw = DC_BASE_MW[base_reading["ba_zone"]] + scenario["dc_spike_mw"]

    return {
        **base_reading,
        "event_id": str(uuid.uuid4()),
        "event_type": scenario["event_type"],
        "severity": scenario["severity"],
        "affected_line": scenario["affected_line"],
        "current_load_mw": round(load_mw, 1),
        "utilization_pct": round(utilization * 100, 2),
        "dc_contribution_mw": round(dc_mw, 1),
        "dc_contribution_pct": round((dc_mw / load_mw) * 100, 2) if load_mw > 0 else 0.0,
    }


# ---------------------------------------------------------------------------
# Per-source fetchers — each returns load_mw (float) or None on failure
# ---------------------------------------------------------------------------

async def _fetch_eia(ba_zone: str) -> float | None:
    """Fetch latest hourly demand from EIA-930. Lags ~1 hour — expected."""
    respondent = EIA_BA_MAP.get(ba_zone)
    if not respondent or not EIA_API_KEY:
        return None

    params = {
        "api_key": EIA_API_KEY,
        "frequency": "hourly",
        "data[0]": "value",
        "facets[respondent][]": respondent,
        "facets[type][]": "D",
        "sort[0][column]": "period",
        "sort[0][direction]": "desc",
        "length": 1,
    }

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(EIA_BASE_URL, params=params, timeout=10)
            rows = resp.json().get("response", {}).get("data", [])
            if not rows:
                return None
            val = rows[0].get("value")
            return float(val) if val is not None else None
    except Exception as e:
        print(f"[LIVE] EIA fetch error for {ba_zone}: {e}", flush=True)
        return None


async def _fetch_ercot() -> float | None:
    """
    Fetch real-time total system load from ERCOT public reports API.
    Updates every ~5 minutes. No API key required.
    """
    url = "https://api.ercot.com/api/public-reports/np6-86-cd/act_sys_load_by_fueltype"
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(url, timeout=10)
            rows = resp.json().get("data", [])
            if not rows:
                return None
            # Most recent entry is first; try multiple possible field names
            row = rows[0]
            for field in ("systemLoad", "TOTAL", "total", "load", "LOAD"):
                if row.get(field) is not None:
                    return float(row[field])
            return None
    except Exception as e:
        print(f"[LIVE] ERCOT fetch error: {e}", flush=True)
        return None


async def _fetch_caiso() -> float | None:
    """
    Fetch real-time system load from CAISO OASIS (SLD_FCST query).
    Returns a ZIP containing JSON; updates sub-hourly. No API key required.
    """
    now = datetime.now(timezone.utc)
    start = now - timedelta(hours=1)

    def _fmt(dt: datetime) -> str:
        return dt.strftime("%Y%m%dT%H%M%S-0000")

    params = {
        "queryname": "SLD_FCST",
        "startdatetime": _fmt(start),
        "enddatetime": _fmt(now),
        "resultformat": "6",
    }

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "http://oasis.caiso.com/oasisapi/SingleZip",
                params=params,
                timeout=20,
            )

        # CAISO always returns a ZIP file
        with zipfile.ZipFile(io.BytesIO(resp.content)) as z:
            inner = z.read(z.namelist()[0])

        data = json.loads(inner)

        # Response structure varies by query; check common envelope keys
        records = (
            data.get("AppendixB")
            or data.get("data")
            or data.get("FORECAST")
            or data.get("SLD_FCST")
            or []
        )
        if not records:
            return None

        # Most recent interval is the last entry
        latest = records[-1]
        for field in ("MW", "mw", "LOAD_MW", "load_mw", "VALUE"):
            if latest.get(field) is not None:
                return float(latest[field])
        return None

    except Exception as e:
        print(f"[LIVE] CAISO fetch error: {e}", flush=True)
        return None


# ---------------------------------------------------------------------------
# Zone-level fetch with priority order and cache fallback
# ---------------------------------------------------------------------------

async def fetch_zone_reading(ba_zone: str) -> dict:
    """
    Return a full pipeline-compatible reading for one zone.

    Priority:
      ERCOT_NORTH — ERCOT API → EIA
      CISO_PGAE   — CAISO OASIS → EIA
      DOMI / APS  — EIA only

    On total failure: return last cached reading (refreshed timestamp,
    decayed confidence), or a low-confidence baseline estimate.
    """
    load_mw: float | None = None
    confidence = 0.90

    if ba_zone == "ERCOT_NORTH":
        load_mw = await _fetch_ercot()
        if load_mw is not None:
            confidence = 0.97
            print(f"[LIVE] {ba_zone} load={load_mw:.0f}MW source=ERCOT", flush=True)
        else:
            load_mw = await _fetch_eia(ba_zone)
            if load_mw is not None:
                print(f"[LIVE] {ba_zone} load={load_mw:.0f}MW source=EIA (ERCOT fallback)", flush=True)

    elif ba_zone == "CISO_PGAE":
        load_mw = await _fetch_caiso()
        if load_mw is not None:
            confidence = 0.95
            print(f"[LIVE] {ba_zone} load={load_mw:.0f}MW source=CAISO", flush=True)
        else:
            load_mw = await _fetch_eia(ba_zone)
            if load_mw is not None:
                print(f"[LIVE] {ba_zone} load={load_mw:.0f}MW source=EIA (CAISO fallback)", flush=True)

    else:
        load_mw = await _fetch_eia(ba_zone)
        if load_mw is not None:
            print(f"[LIVE] {ba_zone} load={load_mw:.0f}MW source=EIA", flush=True)

    if load_mw is not None and load_mw > 0:
        reading = _build_reading(ba_zone, load_mw, confidence=confidence)
        _last_readings[ba_zone] = reading
        return reading

    # All sources failed — use last cached reading with refreshed timestamp
    if ba_zone in _last_readings:
        cached = dict(_last_readings[ba_zone])
        cached["event_id"] = str(uuid.uuid4())
        cached["timestamp"] = datetime.now(timezone.utc).isoformat()
        # Decay confidence each time we serve stale data
        cached["confidence"] = round(max(0.10, cached["confidence"] * 0.90), 2)
        print(f"[LIVE] {ba_zone} all sources failed — serving cached reading (confidence={cached['confidence']})", flush=True)
        return cached

    # No cache yet — emit a low-confidence baseline so the loop keeps running
    print(f"[LIVE] {ba_zone} no data and no cache — using baseline estimate", flush=True)
    base_load = CAPACITY_MW[ba_zone] * random.uniform(0.65, 0.75)
    reading = _build_reading(ba_zone, base_load, confidence=0.30)
    _last_readings[ba_zone] = reading
    return reading


# ---------------------------------------------------------------------------
# Main polling loop
# ---------------------------------------------------------------------------

async def run_live_polling(callback: Callable, poll_interval_seconds: int = 60) -> None:
    """
    Single unified loop. Fetches all four zones concurrently once per interval,
    applies stress injection every STRESS_INTERVAL_TICKS iterations, then
    calls callback (orchestrator.process_reading) with each reading.

    Stress injection mirrors simulation_engine.py's cadence so the agent
    pipeline activates visibly during demos even when real utilization is low.
    """
    stress_tick = 0
    scenario_index = 0

    print(
        f"[LIVE] run_live_polling started interval={poll_interval_seconds}s zones={ZONES}",
        flush=True,
    )

    while True:
        # Fetch all zones concurrently; capture exceptions per-zone
        results = await asyncio.gather(
            *[fetch_zone_reading(zone) for zone in ZONES],
            return_exceptions=True,
        )

        for zone, result in zip(ZONES, results):
            if isinstance(result, BaseException):
                print(f"[LIVE] Unhandled error for {zone}: {result}", flush=True)
                continue

            reading: dict = result

            # Stress injection — same per-zone rotation logic as simulation_engine
            stressed = (
                stress_tick % STRESS_INTERVAL_TICKS == 0
                and STRESS_SCENARIOS[scenario_index % len(STRESS_SCENARIOS)]["zone"] == zone
            )
            if stressed:
                reading = _inject_stress(
                    reading,
                    STRESS_SCENARIOS[scenario_index % len(STRESS_SCENARIOS)],
                )
                print(
                    f"[LIVE] tick={stress_tick} STRESSED: zone={zone} "
                    f"utilization_pct={reading['utilization_pct']} "
                    f"severity={reading['severity']}",
                    flush=True,
                )

            await callback(reading)

        # Advance scenario after each stressed tick (matches simulation behaviour)
        if stress_tick % STRESS_INTERVAL_TICKS == 0 and stress_tick > 0:
            scenario_index += 1

        stress_tick += 1
        await asyncio.sleep(poll_interval_seconds)


# ---------------------------------------------------------------------------
# Legacy shim — keeps any external callers of fetch_all_zones() working
# ---------------------------------------------------------------------------

async def fetch_all_zones() -> list[dict]:
    return [await fetch_zone_reading(zone) for zone in ZONES]
