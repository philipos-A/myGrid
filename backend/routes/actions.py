from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
from services.supabase_client import get_client as get_supabase

router = APIRouter()


class OperatorDecision(BaseModel):
    event_id: str
    ba_zone: str
    action_taken: str
    notes: Optional[str] = None


class PolicyIntent(BaseModel):
    event_id: str
    ba_zone: str
    action_taken: str
    notes: Optional[str] = None
    actor_type: str = "legislator"


@router.post("/operator-decision")
async def log_operator_decision(body: OperatorDecision):
    record = {
        "event_id": body.event_id,
        "ba_zone": body.ba_zone,
        "action_taken": body.action_taken,
        "notes": body.notes,
        "actor_type": "operator",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    get_supabase().table("action_log").insert(record).execute()
    return {"status": "logged", "record": record}


@router.post("/policy-intent")
async def log_policy_intent(body: PolicyIntent):
    record = {
        "event_id": body.event_id,
        "ba_zone": body.ba_zone,
        "action_taken": body.action_taken,
        "notes": body.notes,
        "actor_type": body.actor_type,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    get_supabase().table("action_log").insert(record).execute()
    return {"status": "logged", "record": record}
