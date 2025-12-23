from fastapi import APIRouter, Depends, HTTPException
from app.db.mongodb import projects_collection
from app.core.security import get_current_user
from bson import ObjectId
from typing import List, Optional

router = APIRouter(prefix="/projects", tags=["Projects"])

def map_project(project):
    if project:
        project["id"] = str(project["_id"])
        del project["_id"]
    return project

@router.post("/")
def add_project(data: dict, user_id: str = Depends(get_current_user)):
    data["user_id"] = user_id
    data["deleted"] = False
    result = projects_collection.insert_one(data)
    return {"message": "Project added", "id": str(result.inserted_id)}

@router.get("/")
def list_projects(page: int = 1, limit: int = 6):
    skip = (page - 1) * limit
    # Sort by _id descending (newest first)
    cursor = projects_collection.find({"deleted": False}).sort("_id", -1).skip(skip).limit(limit)
    
    projects = [map_project(p) for p in cursor]
    total = projects_collection.count_documents({"deleted": False})
    
    return {
        "projects": projects,
        "totalProjects": total,
        "totalPages": -(-total // limit) if limit > 0 else 1, # Avoid div by zero
        "currentPage": page
    }

@router.get("/{project_id}")
def get_project(project_id: str):
    if not ObjectId.is_valid(project_id):
        raise HTTPException(status_code=400, detail="Invalid ID")
    
    project = projects_collection.find_one({"_id": ObjectId(project_id), "deleted": False})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    return map_project(project)

@router.put("/{project_id}")
def update_project(project_id: str, data: dict, user_id: str = Depends(get_current_user)):
    if not ObjectId.is_valid(project_id):
        raise HTTPException(status_code=400, detail="Invalid ID")
        
    # Remove immutable fields if present in data
    data.pop("_id", None)
    data.pop("user_id", None)
    
    result = projects_collection.update_one(
        {"_id": ObjectId(project_id)},
        {"$set": data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
        
    return {"message": "Project updated"}

@router.delete("/{project_id}")
def delete_project(project_id: str, user_id: str = Depends(get_current_user)):
    if not ObjectId.is_valid(project_id):
        raise HTTPException(status_code=400, detail="Invalid ID")
        
    result = projects_collection.delete_one({"_id": ObjectId(project_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
        
    return {"message": "Project deleted"}

@router.patch("/{project_id}/soft-delete")
def soft_delete_project(project_id: str, user_id: str = Depends(get_current_user)):
    if not ObjectId.is_valid(project_id):
        raise HTTPException(status_code=400, detail="Invalid ID")
        
    result = projects_collection.update_one(
        {"_id": ObjectId(project_id)},
        {"$set": {"deleted": True}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
        
    return {"message": "Project archived"}

@router.post("/bulk")
def bulk_upload(data: dict, user_id: str = Depends(get_current_user)):
    projects = data.get("projects", [])
    if not projects:
        return {"message": "No projects provided"}
        
    for p in projects:
        p["user_id"] = user_id
        p["deleted"] = False
        
    if projects:
        projects_collection.insert_many(projects)
        
    return {"message": f"{len(projects)} projects uploaded"}
