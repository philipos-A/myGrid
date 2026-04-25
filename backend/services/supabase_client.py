import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

url = os.getenv("SUPABASE_URL").strip()
service_key = os.getenv("SUPABASE_SERVICE_KEY").strip()

client: Client = create_client(url, service_key)

def get_client():
    return client
