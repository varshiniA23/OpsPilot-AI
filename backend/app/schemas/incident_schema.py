from pydantic import BaseModel


class IncidentCreate(BaseModel):

    title:str
    service:str
    severity:str
    description:str
    logs:str



class IncidentResponse(BaseModel):

    id:str
    title:str
    service:str
    severity:str
    status:str


    class Config:
        from_attributes=True