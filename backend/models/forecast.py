from pydantic import BaseModel
from typing import List

class HourlyPoint(BaseModel):
    hour_utc: int
    load_mw: float
    dc_mw: float

class Forecast(BaseModel):
    ba_zone: str
    forecast_horizon_hrs: int = 24
    peak_load_mw: float
    peak_hour_utc: int
    dc_peak_contribution_mw: float
    risk_level: str
    hourly_curve: List[HourlyPoint]
    confidence: float
