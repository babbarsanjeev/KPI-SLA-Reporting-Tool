"""
Alert and Notification Schemas
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class AlertSeverityEnum(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"
    EMERGENCY = "emergency"


class AlertStatusEnum(str, Enum):
    ACTIVE = "active"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"
    SUPPRESSED = "suppressed"


class NotificationChannelEnum(str, Enum):
    EMAIL = "email"
    TEAMS = "teams"
    DASHBOARD = "dashboard"
    SMS = "sms"


# Alert Rule schemas
class AlertConditionConfig(BaseModel):
    type: str = Field(..., description="threshold, trend, anomaly")
    operator: str = Field(..., description="greater_than, less_than, equals, not_equals")
    value: float
    duration_minutes: int = 0
    consecutive_breaches: int = 1


class AlertRuleCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    kpi_id: Optional[str] = None
    condition_type: str = "threshold"
    condition_config: AlertConditionConfig
    severity: AlertSeverityEnum = AlertSeverityEnum.WARNING
    notification_channels: List[NotificationChannelEnum] = [NotificationChannelEnum.DASHBOARD, NotificationChannelEnum.EMAIL]
    notification_recipients: List[str] = []
    cooldown_minutes: int = Field(default=30, ge=5, le=1440)


class AlertRuleUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    condition_config: Optional[AlertConditionConfig] = None
    severity: Optional[AlertSeverityEnum] = None
    notification_channels: Optional[List[NotificationChannelEnum]] = None
    notification_recipients: Optional[List[str]] = None
    cooldown_minutes: Optional[int] = Field(None, ge=5, le=1440)
    is_active: Optional[bool] = None


class AlertRuleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    kpi_id: Optional[str] = None
    condition_type: str
    condition_config: Dict[str, Any]
    severity: AlertSeverityEnum
    notification_channels: List[str]
    notification_recipients: List[str]
    cooldown_minutes: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# Alert schemas
class AlertResponse(BaseModel):
    id: int
    rule_id: int
    kpi_id: Optional[str] = None
    title: str
    message: str
    severity: AlertSeverityEnum
    status: AlertStatusEnum
    triggered_at: datetime
    triggered_value: Optional[float] = None
    threshold_value: Optional[float] = None
    acknowledged_at: Optional[datetime] = None
    acknowledged_by: Optional[int] = None
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[int] = None
    resolution_notes: Optional[str] = None
    notifications_sent: List[Dict[str, Any]]
    context_data: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AlertAcknowledge(BaseModel):
    notes: Optional[str] = None


class AlertResolve(BaseModel):
    resolution_notes: str = Field(..., min_length=1, max_length=2000)


class AlertSummary(BaseModel):
    total: int
    active: int
    acknowledged: int
    resolved: int
    by_severity: Dict[str, int]
    recent_alerts: List[AlertResponse]


# Notification schemas
class NotificationPreview(BaseModel):
    channel: NotificationChannelEnum
    subject: str
    body: str
    recipients: List[str]


class NotificationSend(BaseModel):
    alert_id: int
    channels: List[NotificationChannelEnum]
    additional_recipients: Optional[List[str]] = None
    custom_message: Optional[str] = None

