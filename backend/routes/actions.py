from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
from services.supabase_client import get_client as get_supabase
from agents.policy_translator import generate_draft_bill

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


class GenerateBillRequest(BaseModel):
    event_id: Optional[str] = None
    ba_zone: str
    policy_option: dict
    policy_brief: dict


@router.post("/generate-bill")
async def generate_bill(body: GenerateBillRequest):
    bill_text = await generate_draft_bill(
        policy_intent=body.policy_option,
        policy_brief=body.policy_brief,
        ba_zone=body.ba_zone,
    )

    record = {
        "event_id": body.event_id,
        "ba_zone": body.ba_zone,
        "action_taken": "bill_generated",
        "notes": f"Draft bill generated for: {body.policy_option.get('option', '')}",
        "actor_type": "legislator",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    try:
        get_supabase().table("action_log").insert(record).execute()
    except Exception as e:
        print(f"generate_bill Supabase log error: {e}", flush=True)

    return {
        "bill_text": bill_text,
        "ba_zone": body.ba_zone,
        "event_id": body.event_id,
    }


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
