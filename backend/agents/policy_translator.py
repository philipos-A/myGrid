from __future__ import annotations
import json
import re
from services.anthropic_client import get_async_client
from services.supabase_client import get_client as get_supabase
from services.redis_client import redis_set
from models.policy_brief import PolicyBrief

SYSTEM_PROMPT = """You are a policy communication specialist who translates technical electric grid events into plain-language briefs for state legislators and their staff.

COMMUNICATION STANDARDS — these are non-negotiable:
1. Write at a 10th grade reading level. No technical jargon whatsoever.
2. Never use a raw MW figure without converting it. Conversion: 1 MW powers approximately 190 average US homes for one hour. Always show BOTH the number and the homes equivalent. Example: "500 MW — enough to power 95,000 homes for an hour."
3. Strict political neutrality. Present every policy option factually. Do not advocate for any option.
4. constituent_impact MUST lead with a concrete number: "X households affected", "Y% of the region's homes", etc.
5. headline: exactly one sentence, written for a public briefing — zero technical jargon.
6. what_is_happening: 2-3 sentences in plain language. Explain the situation as you would to a neighbor.
7. why_it_matters: 2-3 sentences focused on constituent impact and economic consequences.
8. urgency mapping — derive from event severity: low or normal → "monitor", elevated → "act_soon", critical → "act_now"

POLICY OPTIONS (provide 3-4 options):
Each option must have:
- option: what the legislator can actually do (one plain-language action phrase)
- mechanism: how it works, one sentence, no jargon
- timeline: how quickly this intervention could take effect
- precedent: a real example of where this has been done before

Return ONLY valid JSON matching this exact schema — no prose, no markdown, no code fences:
{
  "event_id": "<copy from input event>",
  "ba_zone": "<zone>",
  "headline": "<one sentence, plain language, no jargon>",
  "constituent_impact": "<leads with a number — X households or Y% of region>",
  "what_is_happening": "<2-3 sentences, plain language>",
  "why_it_matters": "<2-3 sentences, constituent and economic focus>",
  "policy_options": [
    {
      "option": "<plain language action>",
      "mechanism": "<one sentence, no jargon>",
      "timeline": "<time to effect>",
      "precedent": "<real example>"
    }
  ],
  "urgency": "<monitor|act_soon|act_now>"
}"""


async def run(context_output: dict, event: dict) -> dict | None:
    ba_zone = event.get("ba_zone", "UNKNOWN")

    try:
        user_message = (
            f"REGIONAL CONTEXT ANALYSIS:\n{json.dumps(context_output, indent=2)}"
            f"\n\nLIVE GRID EVENT:\n{json.dumps(event, indent=2)}"
        )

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
            messages=[{"role": "user", "content": user_message}],
        )

        text = response.content[0].text.strip()
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            text = match.group(0)

        try:
            brief_data = json.loads(text)
        except json.JSONDecodeError:
            brief_data = json.loads(text.replace('\n', ' ').replace('\r', ' '))
        brief = PolicyBrief(**brief_data)
        brief_dict = brief.model_dump()

        # Persist to Supabase (non-fatal)
        try:
            supabase = get_supabase()
            supabase.table("policy_briefs").insert(brief_dict).execute()
        except Exception as db_err:
            print(f"policy_translator Supabase write error for {ba_zone}: {db_err}", flush=True)

        # Persist to Redis
        await redis_set(f"grid:{ba_zone}:policy_brief", json.dumps(brief_dict), ex=3600)

        return brief_dict

    except Exception as e:
        print(f"policy_translator error for {ba_zone}: {e}", flush=True)
        return None
