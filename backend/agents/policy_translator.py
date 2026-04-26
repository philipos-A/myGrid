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


ZONE_TO_STATE = {
    "DOMI": "Virginia",
    "APS": "Arizona",
    "ERCOT_NORTH": "Texas",
    "CISO_PGAE": "California",
}

BILL_DRAFT_SYSTEM_PROMPT = """You are an expert legislative drafter specializing in state energy law. You write realistic, well-structured state legislative bills based on a grid event policy brief and the specific policy option a legislator has chosen to pursue.

Follow this exact bill structure — replace bracketed instructions with substantive content, keep XXXXX as literal placeholders for values the legislator must fill in:

STATE OF [STATE NAME]
[HOUSE/SENATE] BILL NO. XXXXX
INTRODUCED BY [REPRESENTATIVE/SENATOR] XXXXX

A BILL
To [one-line purpose derived from the policy option — plain language, active voice]

BE IT ENACTED BY THE LEGISLATURE OF THE STATE OF [STATE]:

SECTION 1. SHORT TITLE
This Act shall be known as the "[Descriptive Name] Act of 202X."

SECTION 2. FINDINGS AND PURPOSE
The Legislature finds and declares that:

(a) [Finding derived from what_is_happening — describe the grid stress situation in legislative language]

(b) [Finding derived from why_it_matters — describe the economic and constituent impact]

(c) [Finding about data center load growth and its relationship to grid reliability]

(d) It is therefore the purpose of this Act to [restate the policy option's goal in legislative terms].

SECTION 3. DEFINITIONS
As used in this Act:

(1) "Balancing Authority" means an entity responsible for maintaining the balance between electricity generation and load within a defined geographic area.

(2) "Data Center" means a facility housing computer systems, servers, and associated infrastructure that consumes electricity for computational and cooling purposes.

(3) "Demand Response" means a change in electricity use by end-use customers in response to changes in the price of electricity or incentive payments.

(4) [Add 2-3 additional definitions specific to the mechanism in the selected policy option]

SECTION 4. [OPERATIVE PROVISION TITLE — e.g., "DEMAND RESPONSE PROGRAM" or "GRID RELIABILITY STANDARDS"]
[3-5 subsections implementing the specific policy mechanism. Be concrete and realistic. Reference actual regulatory bodies where appropriate for the state. Include enforcement provisions.]

SECTION 5. IMPLEMENTATION
(a) The [appropriate state agency — e.g., State Corporation Commission for Virginia, Arizona Corporation Commission, Public Utility Commission of Texas, California Public Utilities Commission] shall promulgate rules and regulations necessary to implement this Act within [timeline from the policy option].

(b) The [agency] shall coordinate with the relevant Balancing Authority and affected utilities in developing implementation guidelines.

SECTION 6. FUNDING
There is hereby appropriated from the [General Fund / Energy Trust Fund] the sum of $XXXXX for the fiscal year beginning July 1, 202X, to carry out the purposes of this Act. The [agency] may also accept federal grants and other funds for this purpose.

SECTION 7. REPORTING
The [agency] shall submit a written report to the [House/Senate] Committee on Energy and Commerce no later than XXXXX months after the effective date of this Act, and annually thereafter, detailing implementation progress, participating entities, and measurable outcomes.

SECTION 8. EFFECTIVE DATE
This Act takes effect XXXXX days after the date of enactment.

Rules:
- Keep XXXXX as literal text wherever the legislator must supply a specific value
- Make Sections 2-5 substantively detailed and grounded in the policy context provided
- Match the legislative style of the specified state (Virginia: General Assembly; Arizona: Legislature; Texas: Legislature; California: Legislature)
- Return only the bill text — no preamble, no explanation, no markdown"""


async def generate_draft_bill(policy_intent: dict, policy_brief: dict, ba_zone: str) -> str:
    state = ZONE_TO_STATE.get(ba_zone, ba_zone)

    user_message = (
        f"STATE: {state}\n"
        f"BA ZONE: {ba_zone}\n\n"
        f"SELECTED POLICY OPTION:\n"
        f"Option: {policy_intent.get('option', '')}\n"
        f"Mechanism: {policy_intent.get('mechanism', '')}\n"
        f"Timeline: {policy_intent.get('timeline', '')}\n"
        f"Precedent: {policy_intent.get('precedent', '')}\n\n"
        f"POLICY BRIEF CONTEXT:\n"
        f"Headline: {policy_brief.get('headline', '')}\n"
        f"What Is Happening: {policy_brief.get('what_is_happening', '')}\n"
        f"Why It Matters: {policy_brief.get('why_it_matters', '')}\n\n"
        f"Generate the full draft bill now."
    )

    client = get_async_client()
    response = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4000,
        system=[
            {
                "type": "text",
                "text": BILL_DRAFT_SYSTEM_PROMPT,
                "cache_control": {"type": "ephemeral"},
            }
        ],
        messages=[{"role": "user", "content": user_message}],
    )

    return response.content[0].text.strip()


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
