from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from app.db.mongodb import profiles_collection
from app.core.security import get_current_user
from app.utils.resume import extract_text_from_pdf, parse_resume_text
import aiofiles
import os
from pathlib import Path

router = APIRouter(prefix="/profile", tags=["Profile"])

# Ensure upload directories exist
UPLOAD_DIR = Path("app/static/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/")
def save_profile(data: dict, user_id: str = Depends(get_current_user)):
    data["user_id"] = user_id
    profiles_collection.update_one(
        {"user_id": user_id},
        {"$set": data},
        upsert=True
    )
    return {"message": "Profile saved", "data": data}

@router.get("/")
def get_profile(user_id: str = Depends(get_current_user)):
    return profiles_collection.find_one({"user_id": user_id}, {"_id": 0}) or {}

@router.get("/public")
def get_public_profile():
    owner_email = os.getenv("PORTFOLIO_OWNER_EMAIL")
    if owner_email:
        # First try to find by email if specified
        profile = profiles_collection.find_one({"email": owner_email}, {"_id": 0})
        if profile:
            return profile
            
    # Fallback to the first profile found
    return profiles_collection.find_one({}, {"_id": 0}) or {}


@router.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...), user_id: str = Depends(get_current_user)):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    # Save the PDF file
    file_path = UPLOAD_DIR / f"{user_id}_resume.pdf"
    async with aiofiles.open(file_path, 'wb') as out_file:
        content = await file.read()
        await out_file.write(content)
    
    # Parse the resume
    text = extract_text_from_pdf(content)
    parsed_data = parse_resume_text(text)
    parsed_data["resumePath"] = str(file_path)
    
    # Auto-save extracted data to profile
    profiles_collection.update_one(
        {"user_id": user_id},
        {"$set": parsed_data},
        upsert=True
    )
    
    return {"message": "Resume parsed and profile updated", "data": parsed_data}

import base64

@router.post("/upload-photo")
async def upload_photo(file: UploadFile = File(...), user_id: str = Depends(get_current_user)):
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="Only image files are supported")
    
    # Read the file content
    content = await file.read()
    
    # Encode to Base64
    base64_data = base64.b64encode(content).decode('utf-8')
    data_uri = f"data:{file.content_type};base64,{base64_data}"
    
    # Update profile in MongoDB with the Base64 data URI
    profiles_collection.update_one(
        {"user_id": user_id},
        {"$set": {"photoUrl": data_uri}},
        upsert=True
    )
    
    return {"message": "Photo uploaded and stored in MongoDB successfully", "photoUrl": data_uri}

@router.get("/download-cv")
async def download_cv(user_id: str = Depends(get_current_user)):
    profile = profiles_collection.find_one({"user_id": user_id})
    if not profile or "resumePath" not in profile:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    resume_path = Path(profile["resumePath"])
    if not resume_path.exists():
        raise HTTPException(status_code=404, detail="Resume file not found")
    
    return FileResponse(
        path=resume_path,
        media_type='application/pdf',
        filename=f"{profile.get('name', 'resume')}_CV.pdf"
    )

@router.get("/download-cv-public")
async def download_cv_public():
    owner_email = os.getenv("PORTFOLIO_OWNER_EMAIL")
    profile = None
    if owner_email:
        profile = profiles_collection.find_one({"email": owner_email})
    
    if not profile:
        profile = profiles_collection.find_one({})
        
    if not profile or "resumePath" not in profile:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    resume_path = Path(profile["resumePath"])
    if not resume_path.exists():
        raise HTTPException(status_code=404, detail="Resume file not found")
    
    return FileResponse(
        path=resume_path,
        media_type='application/pdf',
        filename=f"{profile.get('name', 'resume')}_CV.pdf"
    )

