from app.routers.auth import router as auth_router
from app.routers.leads import router as leads_router
from app.routers.notes import router as notes_router
from app.routers.users import router as users_router

__all__ = ["auth_router", "leads_router", "notes_router", "users_router"]
