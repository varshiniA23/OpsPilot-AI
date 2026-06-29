from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import uuid


from app.database.db import get_db
from app.models.incident import Incident
from app.schemas.incident_schema import IncidentCreate


router = APIRouter()


@router.post("/")
def create_incident(
    incident: IncidentCreate,
    db: Session = Depends(get_db)
):

    new_incident = Incident(

        id="INC-" + str(uuid.uuid4())[:8],

        title=incident.title,

        service=incident.service,

        severity=incident.severity,

        description=incident.description,

        logs=incident.logs,

        status="ACTIVE"
    )


    db.add(new_incident)
    db.commit()
    db.refresh(new_incident)


    return new_incident



@router.get("/")
def get_incidents(
    db: Session = Depends(get_db)
):

    return db.query(Incident).all()



@router.get("/{incident_id}")
def get_incident(
    incident_id:str,
    db:Session=Depends(get_db)
):

    return (
        db.query(Incident)
        .filter(
            Incident.id==incident_id
        )
        .first()
    )