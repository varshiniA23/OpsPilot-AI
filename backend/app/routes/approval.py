from fastapi import APIRouter
from app.memory.store import save_memory
from app.database.db import SessionLocal
from app.models.incident import Approval, Incident
from app.schemas.approval_schema import ApprovalRequest


router = APIRouter()


@router.post("/")
def approve(
    request: ApprovalRequest
):

    db = SessionLocal()

    record = Approval(

        incident_id=request.incident_id,

        recommendation_id=request.recommendation_id,

        approved=request.approved,

        feedback=request.feedback
    )


    db.add(record)

    db.commit()

    db.refresh(record)


    if request.approved:

        # Update matching incident state in the database to RESOLVED
        incident = db.query(Incident).filter(Incident.id == request.incident_id).first()
        if incident:
            incident.status = "RESOLVED"
            db.commit()

        save_memory({

            "incident_id":
            request.incident_id,

            "recommendation":
            request.recommendation_id,

            "feedback":
            request.feedback,

            "result":
            "successful resolution"

        })


    return {

        "message":"Human approval recorded",

        "status":
        "APPROVED"
        if request.approved
        else
        "REJECTED"
    }