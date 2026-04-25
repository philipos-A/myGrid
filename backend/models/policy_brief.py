from pydantic import BaseModel
from typing import List

class PolicyOption(BaseModel):
    option: str
    mechanism: str
    timeline: str
    precedent: str

class PolicyBrief(BaseModel):
    event_id: str
    ba_zone: str
    headline: str
    constituent_impact: str
    what_is_happening: str
    why_it_matters: str
    policy_options: List[PolicyOption]
    urgency: str
