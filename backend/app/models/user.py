"""
User and Role Models for RBAC
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Boolean, Integer, ForeignKey, Table, Column, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
import enum

from .base import Base, TimestampMixin


class Permission(str, enum.Enum):
    """System permissions for RBAC."""
    VIEW_DASHBOARD = "view_dashboard"
    VIEW_KPI = "view_kpi"
    EDIT_KPI = "edit_kpi"
    CREATE_KPI = "create_kpi"
    DELETE_KPI = "delete_kpi"
    VIEW_REPORTS = "view_reports"
    EXPORT_REPORTS = "export_reports"
    MANAGE_ALERTS = "manage_alerts"
    MANAGE_USERS = "manage_users"
    MANAGE_ROLES = "manage_roles"
    VIEW_AUDIT_LOGS = "view_audit_logs"
    ADMIN = "admin"


# Association table for Role-Permission many-to-many
role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column("role_id", Integer, ForeignKey("roles.id"), primary_key=True),
    Column("permission", String(100), primary_key=True),
)


class Role(Base, TimestampMixin):
    """User roles with associated permissions."""
    
    __tablename__ = "roles"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    permissions: Mapped[List[str]] = mapped_column(default=[])  # List of Permission values
    is_system: Mapped[bool] = mapped_column(Boolean, default=False)  # System roles can't be deleted
    
    # Relationships
    users: Mapped[List["User"]] = relationship("User", back_populates="role")
    
    __table_args__ = (
        Index("idx_role_name", "name"),
    )


class User(Base, TimestampMixin):
    """System users with authentication and role assignment."""
    
    __tablename__ = "users"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    username: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role_id: Mapped[int] = mapped_column(Integer, ForeignKey("roles.id"), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    last_login: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0)
    locked_until: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    
    # Preferences
    preferences: Mapped[Optional[dict]] = mapped_column(default={})
    notification_settings: Mapped[Optional[dict]] = mapped_column(default={
        "email_alerts": True,
        "teams_alerts": True,
        "dashboard_notifications": True,
    })
    
    # Relationships
    role: Mapped["Role"] = relationship("Role", back_populates="users")
    
    __table_args__ = (
        Index("idx_user_email", "email"),
        Index("idx_user_username", "username"),
        Index("idx_user_active", "is_active"),
    )

