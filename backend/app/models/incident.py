from sqlalchemy import Column, String, Text
from app.database.db import Base


class Incident(Base):

    __tablename__ = "incidents"


    id = Column(
        String,
        primary_key=True
    )

    title = Column(String)

    service = Column(String)

    severity = Column(String)

    status = Column(String)

    description = Column(Text)

    logs = Column(Text)

from sqlalchemy import Integer, Boolean


class Approval(Base):

    __tablename__ = "approvals"


    id = Column(
        Integer,
        primary_key=True,
        index=True
    )


    incident_id = Column(String)

    recommendation_id = Column(String)

    approved = Column(Boolean)

    feedback = Column(Text)