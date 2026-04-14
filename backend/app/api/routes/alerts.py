"""
Alerts API Routes
Digital COE Gen AI Team - Amdocs
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...services.alert_service import AlertService
from ...schemas.alert import (
    AlertRuleCreate,
    AlertRuleUpdate,
    AlertRuleResponse,
    AlertResponse,
    AlertAcknowledge,
    AlertResolve,
    AlertSummary,
)
from ..dependencies import get_current_active_user

router = APIRouter()


# Alert Rules
@router.get("/rules", response_model=List[AlertRuleResponse])
async def get_alert_rules(
    kpi_id: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """Get all alert rules."""
    service = AlertService(db)
    return await service.get_all_rules(kpi_id=kpi_id, is_active=is_active)


@router.get("/rules/{rule_id}", response_model=AlertRuleResponse)
async def get_alert_rule(
    rule_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a single alert rule."""
    service = AlertService(db)
    rule = await service.get_rule_by_id(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return rule


@router.post("/rules", response_model=AlertRuleResponse, status_code=201)
async def create_alert_rule(
    data: AlertRuleCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new alert rule."""
    service = AlertService(db)
    return await service.create_rule(data)


@router.patch("/rules/{rule_id}", response_model=AlertRuleResponse)
async def update_alert_rule(
    rule_id: int,
    data: AlertRuleUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update an alert rule."""
    service = AlertService(db)
    rule = await service.update_rule(rule_id, data)
    if not rule:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return rule


@router.delete("/rules/{rule_id}", status_code=204)
async def delete_alert_rule(
    rule_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Delete an alert rule."""
    service = AlertService(db)
    success = await service.delete_rule(rule_id)
    if not success:
        raise HTTPException(status_code=404, detail="Alert rule not found")


# Alerts
@router.get("/", response_model=List[AlertResponse])
async def get_alerts(
    status: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    kpi_id: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db)
):
    """Get alerts with filtering."""
    service = AlertService(db)
    return await service.get_alerts(
        status=status,
        severity=severity,
        kpi_id=kpi_id,
        limit=limit,
        offset=offset
    )


@router.get("/summary", response_model=AlertSummary)
async def get_alert_summary(
    db: AsyncSession = Depends(get_db)
):
    """Get alert summary statistics."""
    service = AlertService(db)
    return await service.get_alert_summary()


@router.get("/{alert_id}", response_model=AlertResponse)
async def get_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a single alert."""
    service = AlertService(db)
    alert = await service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert


@router.post("/{alert_id}/acknowledge", response_model=AlertResponse)
async def acknowledge_alert(
    alert_id: int,
    data: AlertAcknowledge,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Acknowledge an alert."""
    service = AlertService(db)
    alert = await service.acknowledge_alert(alert_id, current_user.id, data.notes)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert


@router.post("/{alert_id}/resolve", response_model=AlertResponse)
async def resolve_alert(
    alert_id: int,
    data: AlertResolve,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Resolve an alert."""
    service = AlertService(db)
    alert = await service.resolve_alert(alert_id, current_user.id, data.resolution_notes)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert


# SLA Breach Detection
@router.post("/check-breaches")
async def check_sla_breaches(
    db: AsyncSession = Depends(get_db)
):
    """Manually trigger SLA breach check."""
    service = AlertService(db)
    alerts = await service.check_sla_breaches()
    return {
        "checked_at": "now",
        "alerts_triggered": len(alerts),
        "alert_ids": [a.id for a in alerts]
    }

