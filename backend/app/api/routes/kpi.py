"""
KPI API Routes
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...services.kpi_service import KPIService
from ...schemas.kpi import (
    KPIDefinitionCreate,
    KPIDefinitionUpdate,
    KPIDefinitionResponse,
    KPIValueCreate,
    KPIValueResponse,
    KPICurrentValueResponse,
    KPIThresholdCreate,
    KPIThresholdResponse,
    BulkValueImport,
)

router = APIRouter()


# KPI Definitions
@router.get("/definitions", response_model=List[KPIDefinitionResponse])
async def get_all_definitions(
    category: Optional[str] = Query(None, description="Filter by category"),
    is_active: bool = Query(True, description="Filter by active status"),
    db: AsyncSession = Depends(get_db)
):
    """Get all KPI definitions."""
    service = KPIService(db)
    return await service.get_all_definitions(category=category, is_active=is_active)


@router.get("/definitions/{kpi_id}", response_model=KPIDefinitionResponse)
async def get_definition(
    kpi_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a single KPI definition by ID."""
    service = KPIService(db)
    kpi = await service.get_definition_by_id(kpi_id)
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    return kpi


@router.post("/definitions", response_model=KPIDefinitionResponse, status_code=201)
async def create_definition(
    data: KPIDefinitionCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new KPI definition."""
    service = KPIService(db)
    
    # Check if ID already exists
    existing = await service.get_definition_by_id(data.id)
    if existing:
        raise HTTPException(status_code=409, detail="KPI with this ID already exists")
    
    return await service.create_definition(data)


@router.patch("/definitions/{kpi_id}", response_model=KPIDefinitionResponse)
async def update_definition(
    kpi_id: str,
    data: KPIDefinitionUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update a KPI definition."""
    service = KPIService(db)
    kpi = await service.update_definition(kpi_id, data)
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    return kpi


# KPI Values
@router.get("/values/{kpi_id}", response_model=List[KPIValueResponse])
async def get_values(
    kpi_id: str,
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db)
):
    """Get historical values for a KPI."""
    service = KPIService(db)
    return await service.get_values(kpi_id, start_date, end_date, limit)


@router.get("/values/{kpi_id}/current", response_model=KPICurrentValueResponse)
async def get_current_value(
    kpi_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get the current value with trend analysis for a KPI."""
    service = KPIService(db)
    current = await service.get_current_value(kpi_id)
    if not current:
        raise HTTPException(status_code=404, detail="No values found for KPI")
    return current


@router.post("/values", response_model=KPIValueResponse, status_code=201)
async def record_value(
    data: KPIValueCreate,
    db: AsyncSession = Depends(get_db)
):
    """Record a new KPI value."""
    service = KPIService(db)
    
    # Verify KPI exists
    kpi = await service.get_definition_by_id(data.kpi_id)
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    
    return await service.record_value(data)


@router.post("/values/bulk", status_code=201)
async def bulk_import_values(
    data: BulkValueImport,
    db: AsyncSession = Depends(get_db)
):
    """Bulk import KPI values."""
    service = KPIService(db)
    return await service.record_values_bulk(data.values)


# Thresholds
@router.post("/definitions/{kpi_id}/thresholds", response_model=KPIThresholdResponse, status_code=201)
async def add_threshold(
    kpi_id: str,
    data: KPIThresholdCreate,
    db: AsyncSession = Depends(get_db)
):
    """Add a new threshold configuration for a KPI."""
    service = KPIService(db)
    
    # Verify KPI exists
    kpi = await service.get_definition_by_id(kpi_id)
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    
    # This would need additional implementation in the service
    raise HTTPException(status_code=501, detail="Threshold management not yet implemented")

