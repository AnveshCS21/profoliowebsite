import strawberry
from typing import List, Optional
from app.db.mongodb import projects_collection, contacts_collection

@strawberry.type
class ProjectSummary:
    id: str
    title: str
    views: int
    createdAt: str

@strawberry.type
class DashboardStats:
    totalProjects: int
    totalViews: int
    totalContacts: int
    recentProjects: List[ProjectSummary]

@strawberry.type
class Query:
    @strawberry.field
    def dashboardStats(self) -> DashboardStats:
        total_projects = projects_collection.count_documents({"deleted": False})
        total_contacts = contacts_collection.count_documents({})
        
        # Calculate total views
        pipeline = [
            {"$match": {"deleted": False}},
            {"$group": {"_id": None, "total": {"$sum": "$views"}}}
        ]
        views_result = list(projects_collection.aggregate(pipeline))
        total_views = views_result[0]["total"] if views_result else 0
        
        # Recent projects
        recent_cursor = projects_collection.find({"deleted": False}).sort("_id", -1).limit(5)
        recent_projects = []
        for p in recent_cursor:
            recent_projects.append(ProjectSummary(
                id=str(p["_id"]),
                title=p.get("title", "Untitled"),
                views=p.get("views", 0),
                createdAt=str(p.get("created_at", ""))
            ))

        return DashboardStats(
            totalProjects=total_projects,
            totalViews=total_views,
            totalContacts=total_contacts,
            recentProjects=recent_projects
        )

schema = strawberry.Schema(query=Query)
