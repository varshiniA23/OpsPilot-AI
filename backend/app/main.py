from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database.db import engine
from app.models.incident import Base
from app.routes import memory

Base.metadata.create_all(bind=engine)
from app.routes import incidents
from app.routes import recommendations
from app.routes import approval
from app.routes import analytics
from app.routes import history


app = FastAPI(
    title="OpsPilot AI Backend",
    description="Agentic Decision Intelligence Platform",
    version="1.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(
    incidents.router,
    prefix="/incident",
    tags=["Incidents"]
)

app.include_router(
    recommendations.router,
    prefix="/recommendations",
    tags=["AI Recommendations"]
)

app.include_router(
    approval.router,
    prefix="/approve",
    tags=["Human Approval"]
)

app.include_router(
    analytics.router,
    prefix="/analytics",
    tags=["Analytics"]
)

app.include_router(
    memory.router,
    prefix="/memory",
    tags=["Memory"]
)

app.include_router(
    history.router,
    prefix="/history",
    tags=["History"]
)

@app.get("/")
def home():
    return {
        "message": "OpsPilot AI Backend Running 🚀"
    }