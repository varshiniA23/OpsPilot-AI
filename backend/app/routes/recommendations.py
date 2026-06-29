from fastapi import APIRouter
from app.services.planner import analyze_incident
from app.database.db import SessionLocal
from app.models.incident import Incident


router = APIRouter()



@router.post("/{incident_id}")
def generate_recommendation(
    incident_id:str
):

    db=SessionLocal()


    incident = (
        db.query(Incident)
        .filter(
            Incident.id==incident_id
        )
        .first()
    )


    if not incident:
        return {
            "error":"Incident not found"
        }


    result = analyze_incident(
        incident
    )


    return result