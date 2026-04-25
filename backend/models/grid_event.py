from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid

class GridEvent(BaseModel):
    event_id: str = str(uuid.uuid4())
    timestamp: str
    ba_zone: str
    event_type: str
    severity: str
    affected_line: Optional[str] = None
    current_load_mw: float
    capacity_mw: float
    utilization_pct: float
    dc_contribution_mw: float
    dc_contribution_pct: float
    confidence: float
