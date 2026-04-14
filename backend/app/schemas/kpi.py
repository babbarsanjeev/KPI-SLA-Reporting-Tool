"""
KPI-related Pydantic Schemas
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class KPICategoryEnum(str, Enum):
    INFRASTRUCTURE = "infrastructure"
    INCIDENT = "incident"
    BILLING = "billing"
    DELIVERY = "delivery"
    OPERATIONS = "operations"
    GOVERNANCE = "governance"


class MetricTypeEnum(str, Enum):
    PERCENTAGE = "percentage"
    TIME_HOURS = "time_hours"
    TIME_DAYS = "time_days"
    COUNT = "count"
    COMPOSITE = "composite"


class KPIStatusEnum(str, Enum):
    EXCELLENT = "excellent"
    GOOD = "good"
    WARNING = "warning"
    CRITICAL = "critical"
    NA = "na"


class TrendDirection(str, Enum):
    UP = "up"
    DOWN = "down"
    STABLE = "stable"


# Threshold schemas
class KPIThresholdBase(BaseModel):
    excellent: float
    good: float
    warning: float
    critical: float
    invert_comparison: bool = False


class KPIThresholdCreate(KPIThresholdBase):
    effective_from: datetime
    change_reference: Optional[str] = None


class KPIThresholdResponse(KPIThresholdBase):
    id: int
    kpi_id: str
    effective_from: datetime
    effective_to: Optional[datetime] = None
    change_reference: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# KPI Definition schemas
class KPIDefinitionBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    short_name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    category: KPICategoryEnum
    metric_type: MetricTypeEnum
    unit: str = Field(..., max_length=50)
    sla_target: float
    weight: int = Field(default=10, ge=1, le=100)
    color: str = Field(default="#8b5cf6", pattern="^#[0-9a-fA-F]{6}$")
    icon: str = Field(default="BarChart3", max_length=50)


class KPIDefinitionCreate(KPIDefinitionBase):
    id: str = Field(..., min_length=1, max_length=100, pattern="^[a-z0-9-]+$")
    threshold: KPIThresholdCreate
    change_reference: Optional[str] = None  # Required for production changes


class KPIDefinitionUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    short_name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    sla_target: Optional[float] = None
    weight: Optional[int] = Field(None, ge=1, le=100)
    color: Optional[str] = Field(None, pattern="^#[0-9a-fA-F]{6}$")
    icon: Optional[str] = Field(None, max_length=50)
    is_active: Optional[bool] = None
    change_reference: Optional[str] = None


class KPIDefinitionResponse(KPIDefinitionBase):
    id: str
    is_active: bool
    version: int
    change_reference: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    thresholds: List[KPIThresholdResponse] = []

    class Config:
        from_attributes = True


# KPI Value schemas
class KPIValueCreate(BaseModel):
    kpi_id: str
    value: float
    target: float
    recorded_date: datetime
    period_start: datetime
    period_end: datetime
    notes: Optional[str] = None
    source: str = "manual"
    source_reference: Optional[str] = None
    raw_data: Optional[Dict[str, Any]] = None


class KPIValueResponse(BaseModel):
    id: int
    kpi_id: str
    value: float
    target: float
    status: KPIStatusEnum
    recorded_date: datetime
    period_start: datetime
    period_end: datetime
    notes: Optional[str] = None
    source: str
    source_reference: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class KPIDataPoint(BaseModel):
    """Single data point for trend charts."""
    date: str
    value: float
    target: float
    notes: Optional[str] = None


class KPICurrentValueResponse(BaseModel):
    """Current KPI value with trend analysis."""
    kpi_id: str
    current_value: float
    previous_value: float
    target: float
    status: KPIStatusEnum
    trend: TrendDirection
    trend_percentage: float
    last_updated: datetime
    data_points: List[KPIDataPoint]


class KPIWithCurrentValue(BaseModel):
    """KPI definition with its current value."""
    definition: KPIDefinitionResponse
    current: KPICurrentValueResponse


# Dashboard schemas
class DashboardSummaryResponse(BaseModel):
    """Dashboard summary statistics."""
    total_kpis: int
    excellent: int
    good: int
    warning: int
    critical: int
    na: int
    overall_score: float
    overall_status: KPIStatusEnum
    trend_improving: int
    trend_declining: int
    trend_stable: int


class CategorySummary(BaseModel):
    """Summary for a single category."""
    category: KPICategoryEnum
    name: str
    color: str
    icon: str
    total: int
    excellent: int
    good: int
    warning: int
    critical: int
    average_score: float


class DashboardFullResponse(BaseModel):
    """Complete dashboard response."""
    summary: DashboardSummaryResponse
    categories: List[CategorySummary]
    kpis: List[KPIWithCurrentValue]
    alerts_count: int
    last_updated: datetime


# Export schemas
class ExportRequest(BaseModel):
    """Request for data export."""
    format: str = Field(..., pattern="^(pdf|excel|csv)$")
    kpi_ids: Optional[List[str]] = None
    category: Optional[KPICategoryEnum] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    include_trends: bool = True
    include_raw_data: bool = False


class BulkValueImport(BaseModel):
    """Bulk import of KPI values."""
    values: List[KPIValueCreate]
    source: str = "bulk_import"
    source_reference: Optional[str] = None

