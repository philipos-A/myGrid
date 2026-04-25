import anthropic
import os
from dotenv import load_dotenv

load_dotenv()

_sync_client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
_async_client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

def get_client():
    return _sync_client

def get_async_client():
    return _async_client
