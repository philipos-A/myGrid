# myGrid

**AI-powered grid intelligence for operators and policymakers — built for the era of data-center load growth.**

The electric grid was designed before hyperscale data centers existed. Today, a single campus can draw hundreds of megawatts of perfectly flat, non-interruptible load — invisibly reshaping the stress patterns that grid operators and state legislators must respond to. myGrid surfaces that complexity in real time, combining live telemetry, multi-agent AI analysis, and plain-language policy translation into a single dashboard.

---

## Core Features

| Feature | Description |
|---|---|
| **Real-Time Grid Monitoring** | Streams live or simulated telemetry across four Balancing Authority zones (DOMI, APS, ERCOT North, CAISO PG&E) with WebSocket delivery to the browser |
| **AI Dispatch Optimization** | When utilization exceeds 85 %, the Dispatch Optimizer agent generates three ranked intervention options — conservative, recommended, and aggressive — with cost estimates and feasibility windows |
| **24-Hour Demand Forecasting** | The Demand Forecast agent produces hourly load curves with explicit data-center contribution breakdowns, using NREL solar data for APS solar-ramp modeling |
| **Policy Brief Generation** | Every stress event is automatically translated into a plain-language legislative brief (10th-grade reading level, MW → homes conversion, strict political neutrality) for state legislators and staff |
| **Draft Bill Generation** | Legislators can select any policy option and receive a fully structured state bill draft with findings, operative provisions, and agency assignments pre-filled |

---

## Multi-Agent Architecture

```
                         ┌─────────────────────────────────┐
                         │         EIA / Simulation         │
                         │  (live telemetry or demo data)   │
                         └────────────────┬────────────────┘
                                          │ raw reading (every 8 s / 60 s)
                                          ▼
                         ┌─────────────────────────────────┐
                         │        Grid Monitor Agent        │
                         │  Claude Sonnet 4.6               │
                         │  • classifies event type         │
                         │  • assigns severity              │
                         │  • writes → Supabase + Redis     │
                         └──────────────┬──────────────────┘
                                        │ GridEvent (if util ≥ 85 %)
                          ┌─────────────┴──────────────┐
                          │                            │
                          ▼                            ▼
        ┌──────────────────────────┐   ┌──────────────────────────┐
        │  Dispatch Optimizer      │   │  Regional Context Agent  │
        │  Agent                   │   │                          │
        │  Claude Sonnet 4.6       │   │  Claude Sonnet 4.6       │
        │  • 3 ranked options      │   │  • loads zone JSON data  │
        │  • cost + feasibility    │   │  • historical patterns   │
        │  • writes → Supabase     │   │  • regulatory context    │
        │    + Redis               │   │  • writes → Redis        │
        └──────────────────────────┘   └─────────────┬────────────┘
                                                      │ context output
                                                      ▼
                                       ┌──────────────────────────┐
                                       │  Policy Translator Agent │
                                       │  Claude Sonnet 4.6       │
                                       │  • plain-language brief  │
                                       │  • urgency + options     │
                                       │  • writes → Supabase     │
                                       │    + Redis               │
                                       └──────────────────────────┘
                                                      │
                          ┌───────────────────────────┘
                          │  orchestrator broadcasts result dict
                          ▼
              ┌───────────────────────┐
              │  WebSocket Manager    │
              │  FastAPI /ws          │
              └──────────┬────────────┘
                         │ JSON push
                         ▼
          ┌──────────────────────────────┐
          │       Next.js Frontend       │
          │  ┌────────────┐  ┌────────┐  │
          │  │  Operator  │  │ Policy │  │
          │  │  Dashboard │  │  View  │  │
          │  └────────────┘  └────────┘  │
          └──────────────────────────────┘

Demand Forecast Agent runs independently on a 1-hour loop:
  Redis (latest telemetry) + Supabase (history) + NREL solar API
  → 24-hour hourly curve per zone → Redis cache → ForecastChart
```

**Flow summary:**
1. EIA poller (live) or simulation engine (demo) emits a reading every 8–60 seconds.
2. **Grid Monitor** classifies it; if utilization ≥ 85 % it emits a `GridEvent`.
3. **Dispatch Optimizer** and **Regional Context** run in parallel on that event.
4. **Policy Translator** consumes the regional context + event to produce a legislator brief.
5. The orchestrator broadcasts the full result bundle over WebSocket to all connected clients.
6. **Demand Forecast** runs every hour per zone, independently of the stress-event pipeline.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **AI / LLM** | Anthropic Claude Sonnet 4.6 (prompt caching on every agent) |
| **Backend framework** | FastAPI (Python) with async lifespan, Uvicorn |
| **Real-time transport** | WebSockets (FastAPI + `websockets` library) |
| **Data persistence** | Supabase (PostgreSQL) for durable event/forecast/brief storage |
| **Cache / pub-sub** | Upstash Redis (REST) for low-latency telemetry and agent output |
| **External data** | EIA Open Data API (live grid), NREL Solar Resource API (APS solar) |
| **Frontend framework** | Next.js 16 (App Router) + React 19 |
| **UI components** | shadcn/ui + Radix UI primitives |
| **Charts** | Recharts |
| **Styling** | Tailwind CSS v4 |
| **Language** | TypeScript (frontend) · Python 3.11+ (backend) |

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+ and npm (or pnpm)
- Git

### Environment Setup

Copy `.env.example` to `.env` at the project root and fill in your keys:

```bash
cp .env.example .env
```

| Variable | Where to get it |
|---|---|
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) |
| `SUPABASE_URL` | Supabase project → Settings → API |
| `SUPABASE_ANON_KEY` | Supabase project → Settings → API |
| `SUPABASE_SERVICE_KEY` | Supabase project → Settings → API |
| `UPSTASH_REDIS_REST_URL` | [console.upstash.com](https://console.upstash.com) → Redis → REST API |
| `UPSTASH_REDIS_REST_TOKEN` | same as above |
| `EIA_API_KEY` | [eia.gov/opendata](https://www.eia.gov/opendata/register.php) |
| `NREL_API_KEY` | [developer.nrel.gov](https://developer.nrel.gov/signup/) |
| `GRID_MODE` | `demo` (simulated data) or `live` (EIA polling) |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:8000/ws` (default for local dev) |

### Installation

```bash
# Clone the repository
git clone https://github.com/philipos-A/myGrid.git
cd myGrid

# Install backend dependencies
cd backend
pip install -r requirements.txt
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Run the Application

**Option 1 — single command (recommended):**

```bash
./start.sh
```

**Option 2 — manually in two terminals:**

```bash
# Terminal 1 — backend
cd backend
uvicorn main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

- **Operator Dashboard** → `/operator`
- **Policy View** → `/policy`

---

## Project Structure

```
myGrid/
├── .env                        # Local secrets (git-ignored)
├── .env.example                # Template — copy to .env and fill in keys
├── start.sh                    # One-command startup script
├── README.md
│
├── backend/
│   ├── main.py                 # FastAPI app, lifespan, CORS, route wiring
│   ├── requirements.txt        # Python dependencies
│   │
│   ├── agents/
│   │   ├── orchestrator.py     # Coordinates the agent pipeline
│   │   ├── grid_monitor.py     # Classifies telemetry → GridEvent
│   │   ├── demand_forecast.py  # 24-hour load curve per zone
│   │   ├── dispatch_optimizer.py # 3-option dispatch recommendations
│   │   ├── policy_translator.py  # Plain-language briefs + bill drafts
│   │   └── regional_context.py   # Zone-specific regulatory context
│   │
│   ├── models/
│   │   ├── grid_event.py       # Pydantic model for stress events
│   │   ├── forecast.py         # Pydantic model for demand forecasts
│   │   ├── recommendation.py   # Pydantic model for dispatch options
│   │   ├── policy_brief.py     # Pydantic model for legislative briefs
│   │   └── regional_context.py # Pydantic model for zone context
│   │
│   ├── routes/
│   │   ├── websocket.py        # /ws WebSocket endpoint + broadcast manager
│   │   ├── grid.py             # REST endpoints for grid state
│   │   └── actions.py          # Operator action endpoints
│   │
│   ├── services/
│   │   ├── anthropic_client.py # Anthropic SDK client factory
│   │   ├── supabase_client.py  # Supabase client factory
│   │   ├── redis_client.py     # Upstash Redis REST helpers
│   │   ├── eia_poller.py       # EIA API live polling
│   │   ├── nrel_client.py      # NREL solar resource fetches
│   │   ├── pjm_client.py       # PJM data client
│   │   └── simulation_engine.py # Demo-mode telemetry generator
│   │
│   └── data/
│       └── regional_context/
│           ├── DOMI.json        # Dominion Energy zone context
│           ├── APS.json         # Arizona Public Service context
│           ├── ERCOT_NORTH.json # ERCOT North zone context
│           └── CISO_PGAE.json   # CAISO PG&E zone context
│
└── frontend/
    ├── app/
    │   ├── layout.tsx           # Root layout, theme provider
    │   ├── page.tsx             # Landing / redirect
    │   ├── operator/
    │   │   └── page.tsx         # Operator dashboard page
    │   └── policy/
    │       └── page.tsx         # Policy view page
    │
    ├── components/
    │   ├── operator/
    │   │   ├── TelemetryPanel.tsx      # Live zone telemetry cards
    │   │   ├── AlertFeed.tsx           # Scrolling stress event feed
    │   │   ├── ForecastChart.tsx       # 24-hour load curve chart
    │   │   ├── RecommendationsPanel.tsx # Dispatch option cards
    │   │   └── ActionLog.tsx           # Operator action history
    │   ├── policy/
    │   │   ├── PolicyBriefHero.tsx     # Main brief display
    │   │   ├── PolicyOptions.tsx       # Policy option cards
    │   │   ├── RegionSelector.tsx      # Zone picker
    │   │   ├── RegionSidebar.tsx       # Zone context sidebar
    │   │   └── BillModal.tsx           # Draft bill modal
    │   ├── shared/
    │   │   ├── HeartbeatLine.tsx       # Animated live indicator
    │   │   ├── LiveIndicator.tsx       # Connection status badge
    │   │   ├── SeverityIndicator.tsx   # Color-coded severity pill
    │   │   └── ZoneBadge.tsx           # BA zone label badge
    │   └── ui/                         # shadcn/ui generated components
    │
    ├── hooks/
    │   ├── useGridSocket.ts     # WebSocket connection + message parsing
    │   ├── useRegion.ts         # Selected zone state
    │   ├── use-mobile.ts        # Responsive breakpoint hook
    │   └── use-toast.ts         # Toast notification hook
    │
    └── lib/
        ├── api.ts               # REST API client helpers
        ├── regional-data.ts     # Static zone metadata
        └── utils.ts             # Shared utility functions
```

---

## Audience & License

| | |
|---|---|
| **Target Audience** | Electric utility operators, grid reliability engineers, state energy policy staff, legislative offices, energy researchers |
| **License** | MIT |
