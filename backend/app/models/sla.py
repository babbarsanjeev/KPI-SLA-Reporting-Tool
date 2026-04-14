"""
SLA Event and Breach Tracking Models
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import String, Integer, Float, Boolean, JSON, ForeignKey, Text, Index
from sqlalchemy.orm import Mapped, mapped_column
import enum

from .base import Base, TimestampMixin


class EventType(str, enum.Enum):
    """Types of SLA events."""
    INCIDENT = "incident"
    ORDER = "order"
    INVOICE = "invoice"
    REPORT = "report"
    CONFIGURATION = "configuration"
    ESCALATION = "escalation"
    RCA = "rca"
    MEETING = "meeting"


class EventStatus(str, enum.Enum):
    """Status of an SLA event."""
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    BREACHED = "breached"


class SLAEvent(Base, TimestampMixin):
    """
    Individual events that contribute to SLA calculations.
    These are the raw events from various systems.
    """
    
    __tablename__ = "sla_events"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_type: Mapped[EventType] = mapped_column(nullable=False)
    external_id: Mapped[str] = mapped_column(String(255), nullable=False)  # ID from source system
    source_system: Mapped[str] = mapped_column(String(100), nullable=False)  # jira, servicenow, billing_system
    
    # Event details
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[EventStatus] = mapped_column(default=EventStatus.OPEN)
    priority: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    
    # Timing
    created_at_source: Mapped[datetime] = mapped_column(nullable=False)
    sla_start_time: Mapped[datetime] = mapped_column(nullable=False)
    sla_due_time: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    completed_time: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    
    # SLA calculation
    sla_target_hours: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    actual_duration_hours: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    within_sla: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    
    # Related KPI
    kpi_id: Mapped[Optional[str]] = mapped_column(String(100), ForeignKey("kpi_definitions.id"), nullable=True)
    
    # Metadata
    raw_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # Full event data from source
    attributes: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # Extracted attributes
    
    __table_args__ = (
        Index("idx_sla_event_type", "event_type"),
        Index("idx_sla_event_external", "external_id", "source_system"),
        Index("idx_sla_event_status", "status"),
        Index("idx_sla_event_created", "created_at_source"),
        Index("idx_sla_event_kpi", "kpi_id"),
        Index("idx_sla_event_within", "within_sla"),
    )


class SLABreach(Base, TimestampMixin):
    """
    Record of SLA breaches for reporting and analysis.
    """
    
    __tablename__ = "sla_breaches"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    kpi_id: Mapped[str] = mapped_column(String(100), ForeignKey("kpi_definitions.id"), nullable=False)
    event_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("sla_events.id"), nullable=True)
    
    # Breach details
    breach_type: Mapped[str] = mapped_column(String(100), nullable=False)  # threshold, trend, target
    breached_at: Mapped[datetime] = mapped_column(nullable=False)
    
    # Values at breach
    actual_value: Mapped[float] = mapped_column(Float, nullable=False)
    threshold_value: Mapped[float] = mapped_column(Float, nullable=False)
    deviation_percentage: Mapped[float] = mapped_column(Float, nullable=False)
    
    # Impact assessment
    severity: Mapped[str] = mapped_column(String(50), nullable=False)  # minor, moderate, major, critical
    impact_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    affected_services: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    
    # Resolution
    is_resolved: Mapped[bool] = mapped_column(Boolean, default=False)
    resolved_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    resolution_time_hours: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    root_cause: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    corrective_action: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # SOX compliance
    incident_reference: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    
    __table_args__ = (
        Index("idx_sla_breach_kpi", "kpi_id"),
        Index("idx_sla_breach_at", "breached_at"),
        Index("idx_sla_breach_resolved", "is_resolved"),
        Index("idx_sla_breach_severity", "severity"),
    )

