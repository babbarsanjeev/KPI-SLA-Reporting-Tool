"""
KPI and SLA Data Models
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Float, Integer, Boolean, JSON, ForeignKey, Enum, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
import enum

from .base import Base, TimestampMixin


class KPICategory(str, enum.Enum):
    INFRASTRUCTURE = "infrastructure"
    INCIDENT = "incident"
    BILLING = "billing"
    DELIVERY = "delivery"
    OPERATIONS = "operations"
    GOVERNANCE = "governance"


class MetricType(str, enum.Enum):
    PERCENTAGE = "percentage"
    TIME_HOURS = "time_hours"
    TIME_DAYS = "time_days"
    COUNT = "count"
    COMPOSITE = "composite"


class KPIStatus(str, enum.Enum):
    EXCELLENT = "excellent"
    GOOD = "good"
    WARNING = "warning"
    CRITICAL = "critical"
    NA = "na"


class KPIDefinition(Base, TimestampMixin):
    """Definition of a KPI metric with thresholds and metadata."""
    
    __tablename__ = "kpi_definitions"
    
    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    short_name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[KPICategory] = mapped_column(Enum(KPICategory), nullable=False)
    metric_type: Mapped[MetricType] = mapped_column(Enum(MetricType), nullable=False)
    unit: Mapped[str] = mapped_column(String(50), nullable=False)
    sla_target: Mapped[float] = mapped_column(Float, nullable=False)
    weight: Mapped[int] = mapped_column(Integer, default=10)
    color: Mapped[str] = mapped_column(String(20), default="#8b5cf6")
    icon: Mapped[str] = mapped_column(String(50), default="BarChart3")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    change_reference: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # JIRA/SR reference for SOX compliance
    
    # Relationships
    thresholds: Mapped[List["KPIThreshold"]] = relationship(
        "KPIThreshold", 
        back_populates="kpi_definition",
        cascade="all, delete-orphan"
    )
    values: Mapped[List["KPIValue"]] = relationship(
        "KPIValue",
        back_populates="kpi_definition",
        cascade="all, delete-orphan"
    )
    
    __table_args__ = (
        Index("idx_kpi_category", "category"),
        Index("idx_kpi_active", "is_active"),
    )


class KPIThreshold(Base, TimestampMixin):
    """Threshold configuration for a KPI."""
    
    __tablename__ = "kpi_thresholds"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    kpi_id: Mapped[str] = mapped_column(String(100), ForeignKey("kpi_definitions.id"), nullable=False)
    excellent: Mapped[float] = mapped_column(Float, nullable=False)
    good: Mapped[float] = mapped_column(Float, nullable=False)
    warning: Mapped[float] = mapped_column(Float, nullable=False)
    critical: Mapped[float] = mapped_column(Float, nullable=False)
    invert_comparison: Mapped[bool] = mapped_column(Boolean, default=False)  # True if lower is better
    effective_from: Mapped[datetime] = mapped_column(nullable=False)
    effective_to: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    change_reference: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    
    # Relationships
    kpi_definition: Mapped["KPIDefinition"] = relationship(
        "KPIDefinition",
        back_populates="thresholds"
    )
    
    __table_args__ = (
        Index("idx_threshold_kpi_id", "kpi_id"),
        Index("idx_threshold_effective", "effective_from", "effective_to"),
    )


class KPIValue(Base, TimestampMixin):
    """Recorded KPI values with timestamps."""
    
    __tablename__ = "kpi_values"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    kpi_id: Mapped[str] = mapped_column(String(100), ForeignKey("kpi_definitions.id"), nullable=False)
    value: Mapped[float] = mapped_column(Float, nullable=False)
    target: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[KPIStatus] = mapped_column(Enum(KPIStatus), nullable=False)
    recorded_date: Mapped[datetime] = mapped_column(nullable=False)
    period_start: Mapped[datetime] = mapped_column(nullable=False)
    period_end: Mapped[datetime] = mapped_column(nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    source: Mapped[str] = mapped_column(String(50), default="manual")  # manual, jira, servicenow, api
    source_reference: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    raw_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # Store raw metrics for drill-down
    
    # Relationships
    kpi_definition: Mapped["KPIDefinition"] = relationship(
        "KPIDefinition",
        back_populates="values"
    )
    
    __table_args__ = (
        Index("idx_value_kpi_id", "kpi_id"),
        Index("idx_value_recorded_date", "recorded_date"),
        Index("idx_value_period", "period_start", "period_end"),
        Index("idx_value_status", "status"),
    )

