import os
from dotenv import load_dotenv
load_dotenv()

cid = os.getenv("GOOGLE_CLIENT_ID")
secret = os.getenv("GOOGLE_CLIENT_SECRET")
uri = os.getenv("GOOGLE_REDIRECT_URI")

print(f"ID: '{cid}'")
print(f"Secret: '{secret}'")
print(f"URI: '{uri}'")
