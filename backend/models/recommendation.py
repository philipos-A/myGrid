from pydantic import BaseModel
from typing import List

class DispatchOption(BaseModel):
    option_id: int
    action_type: str
    target: str
    reduction_mw: float
    duration_hrs: float
    estimated_cost_usd: float
    feasibility: str
    tradeoffs: str

class Recommendation(BaseModel):
    event_id: str
    ba_zone: str
    options: List[DispatchOption]
    recommended_option_id: int
