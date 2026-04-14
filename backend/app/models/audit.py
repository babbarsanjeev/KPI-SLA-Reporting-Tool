"""
Audit Log Model for SOX Compliance
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import String, Integer, JSON, Text, Index
from sqlalchemy.orm import Mapped, mapped_column
import enum

from .base import Base


class AuditAction(str, enum.Enum):
    """Types of auditable actions."""
    CREATE = "create"
    UPDATE = "update"
    DELETE = "delete"
    LOGIN = "login"
    LOGOUT = "logout"
    EXPORT = "export"
    THRESHOLD_CHANGE = "threshold_change"
    ALERT_ACKNOWLEDGE = "alert_acknowledge"
    ROLE_CHANGE = "role_change"
    PERMISSION_CHANGE = "permission_change"


class AuditLog(Base):
    """
    Immutable audit log for SOX compliance.
    This table is append-only - no updates or deletes are permitted.
    """
    
    __tablename__ = "audit_logs"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    timestamp: Mapped[datetime] = mapped_column(nullable=False, index=True)
    action: Mapped[AuditAction] = mapped_column(nullable=False)
    entity_type: Mapped[str] = mapped_column(String(100), nullable=False)  # kpi, threshold, user, role, etc.
    entity_id: Mapped[str] = mapped_column(String(255), nullable=False)
    user_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    user_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)  # IPv6 compatible
    user_agent: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    
    # Change tracking
    old_values: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    new_values: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    
    # SOX compliance fields
    change_reference: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # JIRA/SR/ICM reference
    change_justification: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Metadata
    additional_info: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    
    __table_args__ = (
        Index("idx_audit_timestamp", "timestamp"),
        Index("idx_audit_action", "action"),
        Index("idx_audit_entity", "entity_type", "entity_id"),
        Index("idx_audit_user", "user_id"),
        Index("idx_audit_change_ref", "change_reference"),
    )

