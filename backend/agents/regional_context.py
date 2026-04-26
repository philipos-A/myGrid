from __future__ import annotations
import json
import re
import pathlib
from services.anthropic_client import get_async_client
from services.supabase_client import get_client as get_supabase
from services.redis_client import redis_set

SYSTEM_PROMPT = """You are a grid policy context analyzer that bridges live grid events with regional regulatory and infrastructure knowledge.

Given a live grid stress event and the static regional context data for that zone, produce a structured context object for the policy translator.

Your analysis must:
- Select which pieces of regional context are most relevant to this specific event type and severity
- Identify which policy levers are most actionable given this event (demand response programs, curtailment agreements, storage dispatch rights)
- Name the specific DC clusters most directly implicated by the event location and type
- Frame infrastructure notes specifically as constraints or opportunities this event creates — not generic descriptions
- Return structured JSON only — no prose outside the JSON

Return ONLY valid JSON with this structure — no prose, no markdown, no code fences:
{
  "ba_zone": "<zone>",
  "event_summary": "<one sentence describing what is happening>",
  "relevant_legislation": [
    {"name": "<act name>", "status": "<active|pending>", "relevance": "<one sentence why this matters now>"}
  ],
  "implicated_dc_clusters": [
    {"name": "<cluster name>", "operator": "<operator>", "capacity_mw": <float>, "role_in_event": "<one sentence>"}
  ],
  "actionable_policy_levers": ["<lever 1>", "<lever 2>", "<lever 3>"],
  "infrastructure_constraints": "<2-3 sentences on what infrastructure limits response options>",
  "infrastructure_opportunities": "<2-3 sentences on what infrastructure enables relief>",
  "generation_mix_context": "<1-2 sentences on how the current generation mix affects this event>",
  "risk_amplifiers": ["<factor 1>", "<factor 2>"],
  "recommended_policy_framing": "<one sentence on the best angle for communicating this to legislators>"
}"""

_DATA_DIR = pathlib.Path(__file__).parent.parent / "data" / "regional_context"


async def run(event: dict) -> dict | None:
    ba_zone = event.get("ba_zone", "UNKNOWN")

    try:
        supabase = get_supabase()

        # Fetch regional context from Supabase
        ctx_resp = (
            supabase.table("regional_context")
            .select("*")
            .eq("ba_zone", ba_zone)
            .limit(1)
            .execute()
        )
        regional_record = ctx_resp.data[0] if ctx_resp.data else {}

        # Fallback to local JSON if Supabase returned nothing
        if not regional_record:
            fallback_path = _DATA_DIR / f"{ba_zone}.json"
            if fallback_path.exists():
                with open(fallback_path) as f:
                    regional_record = json.load(f)

        client = get_async_client()
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=4000,
            system=[
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": f"REGIONAL CONTEXT DATA:\n{json.dumps(regional_record, indent=2)}",
                            "cache_control": {"type": "ephemeral"},
                        },
                        {
                            "type": "text",
                            "text": f"LIVE EVENT:\n{json.dumps(event, indent=2)}",
                        },
                    ],
                }
            ],
        )

        text = response.content[0].text.strip()
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            text = match.group(0)

        try:
            context_output = json.loads(text)
        except json.JSONDecodeError:
            cleaned = text.replace('\n', ' ').replace('\r', ' ')
            try:
                context_output = json.loads(cleaned)
            except json.JSONDecodeError as je:
                print(f"[ORCH] regional_context parse fail len={len(cleaned)} pos={je.pos} tail={cleaned[max(0,je.pos-80):je.pos+20]!r}", flush=True)
                raise

        # Persist to Supabase (non-fatal)
        try:
            supabase.table("regional_context_outputs").insert(context_output).execute()
        except Exception as db_err:
            print(f"regional_context Supabase write error for {ba_zone}: {db_err}", flush=True)

        # Persist to Redis
        await redis_set(f"grid:{ba_zone}:context_output", json.dumps(context_output), ex=3600)

        return context_output

    except Exception as e:
        print(f"regional_context error for {ba_zone}: {e}", flush=True)
        return None
