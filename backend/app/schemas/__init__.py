"""
Pydantic Schemas for API Request/Response
Digital COE Gen AI Team - Amdocs
"""

from .kpi import (
    KPIDefinitionBase,
    KPIDefinitionCreate,
    KPIDefinitionUpdate,
    KPIDefinitionResponse,
    KPIValueCreate,
    KPIValueResponse,
    KPICurrentValueResponse,
    KPIThresholdCreate,
    KPIThresholdResponse,
    DashboardSummaryResponse,
)
from .user import (
    UserCreate,
    UserUpdate,
    UserResponse,
    UserLogin,
    Token,
    TokenPayload,
    RoleCreate,
    RoleResponse,
)
from .alert import (
    AlertRuleCreate,
    AlertRuleResponse,
    AlertResponse,
    AlertAcknowledge,
)
from .common import (
    PaginationParams,
    PaginatedResponse,
    DateRangeParams,
    FilterParams,
)

__all__ = [
    # KPI
    "KPIDefinitionBase",
    "KPIDefinitionCreate",
    "KPIDefinitionUpdate",
    "KPIDefinitionResponse",
    "KPIValueCreate",
    "KPIValueResponse",
    "KPICurrentValueResponse",
    "KPIThresholdCreate",
    "KPIThresholdResponse",
    "DashboardSummaryResponse",
    # User
    "UserCreate",
    "UserUpdate",
    "UserResponse",
    "UserLogin",
    "Token",
    "TokenPayload",
    "RoleCreate",
    "RoleResponse",
    # Alert
    "AlertRuleCreate",
    "AlertRuleResponse",
    "AlertResponse",
    "AlertAcknowledge",
    # Common
    "PaginationParams",
    "PaginatedResponse",
    "DateRangeParams",
    "FilterParams",
]

