from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.models.incident import Incident

router = APIRouter()


@router.get("/")
def get_analytics(
    db: Session = Depends(get_db)
):
    all_incidents = db.query(Incident).all()
    
    total = len(all_incidents)
    active = len([i for i in all_incidents if i.status == "ACTIVE"])
    resolved = len([i for i in all_incidents if i.status == "RESOLVED"])
    critical = len([i for i in all_incidents if i.status == "ACTIVE" and i.severity == "CRITICAL"])
    
    return {
        "total_incidents": total,
        "active_incidents": active,
        "resolved_incidents": resolved,
        "critical_incidents": critical,
        "average_mttr": "12.8 mins",
        "system_health": "Degraded" if critical > 0 else "Warning" if active > 0 else "Healthy"
    }