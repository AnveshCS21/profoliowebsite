from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from app.db.postgres import get_db
from app.models.user import User
from app.core.security import create_access_token
import requests
from jose import jwt
import os
from urllib.parse import quote

router = APIRouter(prefix="/auth", tags=["Auth"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

@router.get("/debug-config")
def debug_config():
    return {
        "client_id": GOOGLE_CLIENT_ID[:10] + "..." if GOOGLE_CLIENT_ID else None,
        "redirect_uri": GOOGLE_REDIRECT_URI,
        "has_secret": bool(GOOGLE_CLIENT_SECRET)
    }

def hash_password(p: str) -> str:
    return pwd_context.hash(p)

def verify_password(p: str, h: str) -> bool:
    return pwd_context.verify(p, h)

@router.post("/register")
def register(data: dict, db: Session = Depends(get_db)):
    # Check if user exists in PostgreSQL
    user_exists = db.query(User).filter(User.email == data["email"]).first()
    if user_exists:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    new_user = User(
        name=data["name"],
        email=data["email"],
        password=hash_password(data["password"])
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    user_id = str(new_user.id)
    token = create_access_token({"user_id": user_id})
    
    return {
        "message": "Registered successfully",
        "token": token,
        "user": {
            "id": user_id,
            "name": new_user.name,
            "email": new_user.email
        }
    }

@router.post("/login")
def login(data: dict, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data["email"]).first()
    if not user or not verify_password(data["password"], user.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_id = str(user.id)
    token = create_access_token({"user_id": user_id})
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": user.name,
            "email": user.email
        }
    }

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI")

from fastapi.responses import RedirectResponse

@router.get("/google")
def google_login():
    if not GOOGLE_CLIENT_ID or not GOOGLE_REDIRECT_URI:
        raise HTTPException(status_code=500, detail="Google OAuth not configured in .env")
    
    encoded_redirect = quote(GOOGLE_REDIRECT_URI, safe='')
    auth_url = (
        f"https://accounts.google.com/o/oauth2/v2/auth?"
        f"response_type=code&"
        f"client_id={GOOGLE_CLIENT_ID}&"
        f"redirect_uri={encoded_redirect}&"
        f"scope=openid%20email%20profile"
    )
    print(f"DEBUG: Redirecting to Google Auth URL: {auth_url}")
    return RedirectResponse(auth_url)

@router.get("/google/callback")
def google_callback(code: str, db: Session = Depends(get_db)):
    if not code:
        raise HTTPException(status_code=400, detail="Missing code")

    # Exchange code for token
    token_res_raw = requests.post(
        "https://oauth2.googleapis.com/token",
        data={
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": GOOGLE_REDIRECT_URI,
        },
    )
    token_res = token_res_raw.json()
    print(f"DEBUG: Token response status: {token_res_raw.status_code}", flush=True)
    print(f"DEBUG: Token response body: {token_res}", flush=True)

    id_token = token_res.get("id_token")
    if not id_token:
        print(f"DEBUG: Failed to get id_token. Response: {token_res}", flush=True)
        raise HTTPException(status_code=400, detail=f"Google authentication failed: {token_res.get('error_description', token_res.get('error', 'Unknown error'))}")

    # Decode user info (Google signed)
    # We use verify_signature=False because we trust the token from Google's secure token endpoint
    user_info = jwt.decode(id_token, "", options={"verify_signature": False})

    email = user_info.get("email")
    name = user_info.get("name", "Google User")

    if not email:
        raise HTTPException(status_code=400, detail="Email not found")

    # Create or get user in PostgreSQL
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            name=name,
            email=email,
            password=hash_password("google_oauth")
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    
    user_id = str(user.id)
    token = create_access_token({"user_id": user_id})

    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": name,
            "email": email,
        }
    }
