import asyncio
import json
import random
from datetime import datetime, timezone
from typing import Callable
import uuid

ZONES = ["DOMI", "APS", "ERCOT_NORTH", "CISO_PGAE"]

BASE_LOADS = {
    "DOMI": {"base_mw": 18500, "capacity_mw": 22000, "dc_mw": 4200},
    "APS": {"base_mw": 7200, "capacity_mw": 9500, "dc_mw": 1800},
    "ERCOT_NORTH": {"base_mw": 21000, "capacity_mw": 26000, "dc_mw": 2200},
    "CISO_PGAE": {"base_mw": 16000, "capacity_mw": 20000, "dc_mw": 2000},
}

STRESS_SCENARIOS = [
    {
        "zone": "DOMI",
        "event_type": "overload",
        "affected_line": "Loudoun-Manassas 500kV",
        "utilization_spike": 0.94,
        "dc_spike_mw": 800,
        "severity": "critical",
        "description": "Hyperscaler training cluster ramp causing transmission congestion"
    },
    {
        "zone": "APS",
        "event_type": "ramp_stress",
        "affected_line": "Palo Verde-Phoenix 345kV",
        "utilization_spike": 0.89,
        "dc_spike_mw": 400,
        "severity": "elevated",
        "description": "Evening solar dropoff coinciding with DC cooling peak"
    },
    {
        "zone": "ERCOT_NORTH",
        "event_type": "frequency_deviation",
        "affected_line": "DFW North Interconnect",
        "utilization_spike": 0.91,
        "dc_spike_mw": 600,
        "severity": "critical",
        "description": "Wind generation drop with sustained DC load"
    },
    {
        "zone": "CISO_PGAE",
        "event_type": "voltage_sag",
        "affected_line": "Santa Clara-San Jose 230kV",
        "utilization_spike": 0.87,
        "dc_spike_mw": 350,
        "severity": "elevated",
        "description": "Duck curve ramp with collocated DC demand"
    },
]

def generate_reading(zone: str, stressed: bool = False, scenario: dict = None):
    base = BASE_LOADS[zone]
    noise = random.uniform(-0.02, 0.02)

    if stressed and scenario:
        current_load = base["base_mw"] * (scenario["utilization_spike"] + noise)
        dc_mw = base["dc_mw"] + scenario["dc_spike_mw"]
        utilization = scenario["utilization_spike"] + noise
        severity = scenario["severity"]
        event_type = scenario["event_type"]
        affected_line = scenario["affected_line"]
    else:
        utilization = random.uniform(0.65, 0.78) + noise
        current_load = base["capacity_mw"] * utilization
        dc_mw = base["dc_mw"] * random.uniform(0.85, 1.05)
        severity = "low"
        event_type = "normal"
        affected_line = None

    return {
        "event_id": str(uuid.uuid4()),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ba_zone": zone,
        "event_type": event_type,
        "severity": severity,
        "affected_line": affected_line,
        "current_load_mw": round(current_load, 1),
        "capacity_mw": base["capacity_mw"],
        "utilization_pct": round(utilization * 100, 2),
        "dc_contribution_mw": round(dc_mw, 1),
        "dc_contribution_pct": round((dc_mw / current_load) * 100, 2),
        "confidence": round(random.uniform(0.82, 0.97), 2)
    }

async def run_simulation(callback: Callable, interval_seconds: int = 8):
    scenario_index = 0
    tick = 0

    print(f"[SIM] run_simulation started interval={interval_seconds}s zones={ZONES}", flush=True)

    while True:
        for zone in ZONES:
            stressed = (tick % 12 == 0) and (STRESS_SCENARIOS[scenario_index % len(STRESS_SCENARIOS)]["zone"] == zone)
            scenario = STRESS_SCENARIOS[scenario_index % len(STRESS_SCENARIOS)] if stressed else None
            reading = generate_reading(zone, stressed=stressed, scenario=scenario)

            # TEMP DEBUG
            if stressed:
                print(f"[SIM] tick={tick} STRESSED: zone={zone} utilization_pct={reading['utilization_pct']} severity={reading['severity']} event_type={reading['event_type']}", flush=True)

            await callback(reading)

        if tick % 12 == 0 and tick > 0:
            scenario_index += 1

        tick += 1
        await asyncio.sleep(interval_seconds)
