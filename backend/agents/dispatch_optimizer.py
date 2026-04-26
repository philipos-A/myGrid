from __future__ import annotations
import json
import re
from services.anthropic_client import get_async_client
from services.supabase_client import get_client as get_supabase
from services.redis_client import redis_set
from models.recommendation import Recommendation

SYSTEM_PROMPT = """You are a grid dispatch optimization AI for electric utility control room operators.

Given a confirmed grid stress event, produce exactly 3 ranked intervention options for the operator. Options are always structured as:
- Option 1 (conservative): Monitor and wait — observe the situation, no intervention yet, prepare to escalate
- Option 2 (recommended middle path): Targeted, proportional intervention that balances grid relief against operational and economic impact
- Option 3 (aggressive): Maximum relief — all available mechanisms deployed for rapid load reduction

Dispatch rules:
- Use correct power systems terminology throughout
- feasibility must be exactly one of: "immediate", "15min", or "1hr"
- action_type must be exactly one of: "dc_curtailment", "load_shift", "storage_dispatch", or "demand_response"
- Cost estimates: base $50-$150/MWh scaled by urgency × reduction_mw × duration_hrs. Critical events carry a 2× urgency multiplier
- recommended_option_id: always 2, EXCEPT when event severity is "critical" — then must be 3
- tradeoffs: one concise sentence describing the key operational tradeoff for each option
- target: name the specific asset, cluster, or program (e.g., "Loudoun County hyperscaler cluster", "ERCOT DR Portfolio A")

Return ONLY valid JSON matching this exact schema — no prose, no markdown, no code fences:
{
  "event_id": "<copy from input event>",
  "ba_zone": "<copy from input event>",
  "options": [
    {
      "option_id": 1,
      "action_type": "<dc_curtailment|load_shift|storage_dispatch|demand_response>",
      "target": "<specific asset or program name>",
      "reduction_mw": <float>,
      "duration_hrs": <float>,
      "estimated_cost_usd": <float>,
      "feasibility": "<immediate|15min|1hr>",
      "tradeoffs": "<one sentence>"
    },
    {
      "option_id": 2,
      "action_type": "<...>",
      "target": "<...>",
      "reduction_mw": <float>,
      "duration_hrs": <float>,
      "estimated_cost_usd": <float>,
      "feasibility": "<immediate|15min|1hr>",
      "tradeoffs": "<one sentence>"
    },
    {
      "option_id": 3,
      "action_type": "<...>",
      "target": "<...>",
      "reduction_mw": <float>,
      "duration_hrs": <float>,
      "estimated_cost_usd": <float>,
      "feasibility": "<immediate|15min|1hr>",
      "tradeoffs": "<one sentence>"
    }
  ],
  "recommended_option_id": <2 or 3>
}"""


async def run(event: dict) -> dict | None:
    ba_zone = event.get("ba_zone", "UNKNOWN")

    try:
        client = get_async_client()
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1000,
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
                    "content": f"GRID STRESS EVENT:\n{json.dumps(event, indent=2)}",
                }
            ],
        )

        text = response.content[0].text.strip()
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            text = match.group(0)

        rec_data = json.loads(text)
        recommendation = Recommendation(**rec_data)
        rec_dict = recommendation.model_dump()

        # Persist to Supabase (non-fatal)
        try:
            supabase = get_supabase()
            supabase.table("recommendations").insert(rec_dict).execute()
        except Exception as db_err:
            print(f"dispatch_optimizer Supabase write error for {ba_zone}: {db_err}", flush=True)

        # Persist to Redis
        await redis_set(f"grid:{ba_zone}:recommendations", json.dumps(rec_dict), ex=3600)

        return rec_dict

    except Exception as e:
        print(f"dispatch_optimizer error for {ba_zone}: {e}", flush=True)
        return None
