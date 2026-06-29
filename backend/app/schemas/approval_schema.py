from pydantic import BaseModel


class ApprovalRequest(BaseModel):

    incident_id:str

    recommendation_id:str

    approved:bool

    feedback:str | None = None