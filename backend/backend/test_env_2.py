import os
from dotenv import load_dotenv
load_dotenv()

cid = os.getenv("GOOGLE_CLIENT_ID", "")
secret = os.getenv("GOOGLE_CLIENT_SECRET", "")
uri = os.getenv("GOOGLE_REDIRECT_URI", "")

print(f"ID len: {len(cid)}")
print(f"Secret len: {len(secret)}")
print(f"URI len: {len(uri)}")
print(f"URI starts with: {uri[:10]}")
print(f"URI ends with: {uri[-10:]}")
