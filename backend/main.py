import asyncio
import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.websocket import router as ws_router, manager
from routes.grid import router as grid_router
from routes.actions import router as actions_router
from agents import orchestrator

VERSION = "1.0.0"
ZONES = ["DOMI", "APS", "ERCOT_NORTH", "CISO_PGAE"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Inject the real broadcast function from the WebSocket manager
    orchestrator.set_broadcast(manager.broadcast_all)

    grid_mode = os.getenv("GRID_MODE", "demo")
    tasks = []

    if grid_mode == "demo":
        from services.simulation_engine import run_simulation

        tasks.append(
            asyncio.create_task(
                run_simulation(orchestrator.process_reading, interval_seconds=8)
            )
        )
    else:
        # Live mode — toggle with GRID_MODE=live in .env
        # Polls EIA (hourly), ERCOT (5-min), and CAISO (sub-hourly) on a 60-second
        # unified loop. Stress injection is preserved for demo pipeline activation.
        from services.eia_poller import run_live_polling

        tasks.append(
            asyncio.create_task(
                run_live_polling(orchestrator.process_reading, poll_interval_seconds=60)
            )
        )

    async def forecast_loop():
        for zone in ZONES:
            try:
                await orchestrator.run_forecast(zone)
            except Exception as e:
                print(f"forecast_loop initial error for {zone}: {e}")
        while True:
            await asyncio.sleep(3600)
            for zone in ZONES:
                try:
                    await orchestrator.run_forecast(zone)
                except Exception as e:
                    print(f"forecast_loop error for {zone}: {e}")

    tasks.append(asyncio.create_task(forecast_loop()))

    print(f"myGrid {VERSION} started — mode={grid_mode}, zones={ZONES}")

    yield

    for task in tasks:
        task.cancel()
    await asyncio.gather(*tasks, return_exceptions=True)


app = FastAPI(title="myGrid", version=VERSION, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ws_router, prefix="/ws")
app.include_router(grid_router, prefix="/grid")
app.include_router(actions_router, prefix="/actions")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/")
def root():
    return {
        "app": "myGrid",
        "version": VERSION,
        "mode": os.getenv("GRID_MODE", "demo"),
        "active_zones": ZONES,
    }
