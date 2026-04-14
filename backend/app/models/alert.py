"""
Alert and Notification Models
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Integer, Boolean, JSON, ForeignKey, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
import enum

from .base import Base, TimestampMixin


class AlertSeverity(str, enum.Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"
    EMERGENCY = "emergency"


class AlertStatus(str, enum.Enum):
    ACTIVE = "active"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"
    SUPPRESSED = "suppressed"


class NotificationChannel(str, enum.Enum):
    EMAIL = "email"
    TEAMS = "teams"
    DASHBOARD = "dashboard"
    SMS = "sms"


class AlertRule(Base, TimestampMixin):
    """Rules for triggering alerts based on KPI thresholds."""
    
    __tablename__ = "alert_rules"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    kpi_id: Mapped[Optional[str]] = mapped_column(String(100), ForeignKey("kpi_definitions.id"), nullable=True)
    
    # Rule conditions
    condition_type: Mapped[str] = mapped_column(String(50), nullable=False)  # threshold, trend, anomaly
    condition_config: Mapped[dict] = mapped_column(JSON, nullable=False)
    """
    Example condition_config:
    {
        "type": "threshold",
        "operator": "less_than",  # greater_than, less_than, equals, not_equals
        "value": 95.0,
        "duration_minutes": 30,  # Must be breached for this duration
        "consecutive_breaches": 3  # Number of consecutive readings
    }
    """
    
    # Notification settings
    severity: Mapped[AlertSeverity] = mapped_column(default=AlertSeverity.WARNING)
    notification_channels: Mapped[List[str]] = mapped_column(JSON, default=["dashboard", "email"])
    notification_recipients: Mapped[List[str]] = mapped_column(JSON, default=[])  # User IDs or email addresses
    
    # Timing
    cooldown_minutes: Mapped[int] = mapped_column(Integer, default=30)  # Minimum time between alerts
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    
    # Relationships
    alerts: Mapped[List["Alert"]] = relationship("Alert", back_populates="rule")
    
    __table_args__ = (
        Index("idx_alert_rule_kpi", "kpi_id"),
        Index("idx_alert_rule_active", "is_active"),
    )


class Alert(Base, TimestampMixin):
    """Generated alerts when rules are triggered."""
    
    __tablename__ = "alerts"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    rule_id: Mapped[int] = mapped_column(Integer, ForeignKey("alert_rules.id"), nullable=False)
    kpi_id: Mapped[Optional[str]] = mapped_column(String(100), ForeignKey("kpi_definitions.id"), nullable=True)
    
    # Alert details
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[AlertSeverity] = mapped_column(nullable=False)
    status: Mapped[AlertStatus] = mapped_column(default=AlertStatus.ACTIVE)
    
    # Trigger information
    triggered_at: Mapped[datetime] = mapped_column(nullable=False)
    triggered_value: Mapped[Optional[float]] = mapped_column(nullable=True)
    threshold_value: Mapped[Optional[float]] = mapped_column(nullable=True)
    
    # Resolution
    acknowledged_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    acknowledged_by: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    resolved_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    resolved_by: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    resolution_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Notification tracking
    notifications_sent: Mapped[List[dict]] = mapped_column(JSON, default=[])
    """
    Example: [
        {"channel": "email", "sent_at": "2026-02-05T10:00:00Z", "recipients": ["user@example.com"]},
        {"channel": "teams", "sent_at": "2026-02-05T10:00:01Z", "success": true}
    ]
    """
    
    # Additional context
    context_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    
    # Relationships
    rule: Mapped["AlertRule"] = relationship("AlertRule", back_populates="alerts")
    
    __table_args__ = (
        Index("idx_alert_status", "status"),
        Index("idx_alert_severity", "severity"),
        Index("idx_alert_triggered", "triggered_at"),
        Index("idx_alert_kpi", "kpi_id"),
    )

