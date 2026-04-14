"""
API Routes
Digital COE Gen AI Team - Amdocs
"""

from fastapi import APIRouter
from .routes import kpi, auth, alerts, dashboard, export

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(kpi.router, prefix="/kpi", tags=["KPIs"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
api_router.include_router(export.router, prefix="/export", tags=["Export"])

