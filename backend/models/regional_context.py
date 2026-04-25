from pydantic import BaseModel
from typing import List, Dict

class Legislation(BaseModel):
    name: str
    status: str
    relevance: str

class DCCluster(BaseModel):
    name: str
    operator: str
    capacity_mw: float

class RegionalContext(BaseModel):
    ba_zone: str
    region_name: str
    generation_mix: Dict[str, float]
    key_legislation: List[Legislation]
    infrastructure_notes: str
    dc_clusters: List[DCCluster]
    policy_levers: List[str]
