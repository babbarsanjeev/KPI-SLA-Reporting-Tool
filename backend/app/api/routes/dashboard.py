"""
Dashboard API Routes
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...services.kpi_service import KPIService
from ...services.alert_service import AlertService
from ...schemas.kpi import (
    DashboardSummaryResponse,
    DashboardFullResponse,
    CategorySummary,
    KPIWithCurrentValue,
    KPIDefinitionResponse,
    KPICurrentValueResponse,
)

router = APIRouter()


@router.get("/summary", response_model=DashboardSummaryResponse)
async def get_dashboard_summary(
    db: AsyncSession = Depends(get_db)
):
    """Get dashboard summary statistics."""
    service = KPIService(db)
    return await service.get_dashboard_summary()


@router.get("/categories", response_model=List[CategorySummary])
async def get_category_summaries(
    db: AsyncSession = Depends(get_db)
):
    """Get summary statistics per category."""
    service = KPIService(db)
    return await service.get_category_summaries()


@router.get("/full", response_model=DashboardFullResponse)
async def get_full_dashboard(
    category: Optional[str] = Query(None, description="Filter by category"),
    db: AsyncSession = Depends(get_db)
):
    """Get complete dashboard data including all KPIs and current values."""
    kpi_service = KPIService(db)
    alert_service = AlertService(db)
    
    # Get summary
    summary = await kpi_service.get_dashboard_summary()
    
    # Get categories
    categories = await kpi_service.get_category_summaries()
    
    # Get all KPIs with current values
    definitions = await kpi_service.get_all_definitions(category=category)
    current_values = await kpi_service.get_current_values_bulk([k.id for k in definitions], trend_points=7)
    kpis = []
    
    for kpi_def in definitions:
        current = current_values.get(kpi_def.id)
        if current:
            kpis.append(KPIWithCurrentValue(
                definition=KPIDefinitionResponse.model_validate(kpi_def),
                current=current
            ))
    
    # Get alert count
    alert_summary = await alert_service.get_alert_summary()
    
    return DashboardFullResponse(
        summary=summary,
        categories=categories,
        kpis=kpis,
        alerts_count=alert_summary.active,
        last_updated=datetime.utcnow()
    )


@router.get("/kpis", response_model=List[KPIWithCurrentValue])
async def get_kpis_with_values(
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """Get all KPIs with their current values."""
    service = KPIService(db)
    definitions = await service.get_all_definitions(category=category)
    current_values = await service.get_current_values_bulk([k.id for k in definitions], trend_points=7)
    
    result = []
    for kpi_def in definitions:
        current = current_values.get(kpi_def.id)
        if current:
            # Filter by status if specified
            if status and current.status.value != status:
                continue
            
            result.append(KPIWithCurrentValue(
                definition=KPIDefinitionResponse.model_validate(kpi_def),
                current=current
            ))
    
    return result


@router.get("/attention", response_model=List[KPIWithCurrentValue])
async def get_attention_kpis(
    db: AsyncSession = Depends(get_db)
):
    """Get KPIs that need attention (warning or critical status)."""
    service = KPIService(db)
    definitions = await service.get_all_definitions()
    current_values = await service.get_current_values_bulk([k.id for k in definitions], trend_points=7)
    
    attention_kpis = []
    for kpi_def in definitions:
        current = current_values.get(kpi_def.id)
        if current and current.status.value in ['warning', 'critical']:
            attention_kpis.append(KPIWithCurrentValue(
                definition=KPIDefinitionResponse.model_validate(kpi_def),
                current=current
            ))
    
    return attention_kpis


@router.get("/trends")
async def get_trending_kpis(
    direction: str = Query("down", description="Trend direction: up, down, stable"),
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db)
):
    """Get KPIs by trend direction."""
    service = KPIService(db)
    definitions = await service.get_all_definitions()
    current_values = await service.get_current_values_bulk([k.id for k in definitions], trend_points=7)
    
    trending = []
    for kpi_def in definitions:
        current = current_values.get(kpi_def.id)
        if current and current.trend.value == direction:
            trending.append({
                "kpi_id": kpi_def.id,
                "name": kpi_def.short_name,
                "trend_percentage": current.trend_percentage,
                "current_value": current.current_value,
                "status": current.status.value
            })
    
    # Sort by trend percentage (absolute value)
    trending.sort(key=lambda x: abs(x["trend_percentage"]), reverse=True)
    
    return trending[:limit]

