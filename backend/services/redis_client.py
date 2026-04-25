import os
import httpx
from dotenv import load_dotenv

load_dotenv()

UPSTASH_URL = os.getenv("UPSTASH_REDIS_REST_URL").strip()
UPSTASH_TOKEN = os.getenv("UPSTASH_REDIS_REST_TOKEN").strip()

HEADERS = {
    "Authorization": f"Bearer {UPSTASH_TOKEN}"
}

async def redis_set(key: str, value: str, ex: int = 300):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{UPSTASH_URL}/set/{key}",
            headers=HEADERS,
            json=[value, "EX", ex]
        )
        return response.json()

async def redis_get(key: str):
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{UPSTASH_URL}/get/{key}",
            headers=HEADERS
        )
        data = response.json()
        return data.get("result")

async def redis_lpush(key: str, value: str):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{UPSTASH_URL}/lpush/{key}",
            headers=HEADERS,
            json=[value]
        )
        return response.json()

async def redis_lrange(key: str, start: int = 0, stop: int = 9):
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{UPSTASH_URL}/lrange/{key}/{start}/{stop}",
            headers=HEADERS
        )
        data = response.json()
        return data.get("result", [])
