from fastapi import APIRouter
from app.memory.store import get_memory


router = APIRouter()


@router.get("/")
def history_memory():

    return get_memory()