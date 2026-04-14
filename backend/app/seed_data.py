"""
Seed Data for KPI/SLA Reporting Tool
Digital COE Gen AI Team - Amdocs
"""

import asyncio
from datetime import datetime, timedelta
import random
from sqlalchemy.ext.asyncio import AsyncSession

from .database import get_db_context
from .models.kpi import KPIDefinition, KPIValue, KPIThreshold, KPICategory, MetricType, KPIStatus
from .models.user import User, Role
from .services.auth_service import AuthService


# KPI Definitions matching the requirements
KPI_SEED_DATA = [
    {
        "id": "sys-infra-availability",
        "name": "Systems Applications and Infra Availability",
        "short_name": "Infra Availability",
        "description": "Measures the uptime and availability of all systems, applications, and infrastructure components",
        "category": KPICategory.INFRASTRUCTURE,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 99.5,
        "weight": 15,
        "color": "#00A69C",
        "icon": "Server",
        "threshold": {"excellent": 99.9, "good": 99.5, "warning": 99.0, "critical": 98.0, "invert": False}
    },
    {
        "id": "preliminary-rca-tat",
        "name": "Preliminary Root Cause Analysis Turnaround Time",
        "short_name": "Preliminary RCA TAT",
        "description": "Time taken to complete preliminary root cause analysis after an incident",
        "category": KPICategory.INCIDENT,
        "metric_type": MetricType.TIME_HOURS,
        "unit": "hours",
        "sla_target": 4,
        "weight": 10,
        "color": "#6B2D7B",
        "icon": "Search",
        "threshold": {"excellent": 2, "good": 4, "warning": 8, "critical": 24, "invert": True}
    },
    {
        "id": "final-rca-tat",
        "name": "Final Root Cause Analysis Turnaround Time",
        "short_name": "Final RCA TAT",
        "description": "Time taken to complete final root cause analysis with corrective actions",
        "category": KPICategory.INCIDENT,
        "metric_type": MetricType.TIME_HOURS,
        "unit": "hours",
        "sla_target": 48,
        "weight": 10,
        "color": "#8B4CA0",
        "icon": "FileSearch",
        "threshold": {"excellent": 24, "good": 48, "warning": 72, "critical": 120, "invert": True}
    },
    {
        "id": "escalation-on-time",
        "name": "Escalation on Time",
        "short_name": "Escalation Timeliness",
        "description": "Percentage of escalations performed within the defined SLA timeframes",
        "category": KPICategory.INCIDENT,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 95,
        "weight": 8,
        "color": "#C73B6D",
        "icon": "AlertTriangle",
        "threshold": {"excellent": 98, "good": 95, "warning": 90, "critical": 85, "invert": False}
    },
    {
        "id": "correct-invoices",
        "name": "Correct Invoices",
        "short_name": "Invoice Accuracy",
        "description": "Percentage of invoices generated without errors requiring corrections",
        "category": KPICategory.BILLING,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 98,
        "weight": 10,
        "color": "#F5A623",
        "icon": "FileCheck",
        "threshold": {"excellent": 99.5, "good": 98, "warning": 95, "critical": 90, "invert": False}
    },
    {
        "id": "journaling-on-time",
        "name": "Journaling Files Delivered on Time",
        "short_name": "Journaling Delivery",
        "description": "Percentage of journaling files delivered within the committed schedule",
        "category": KPICategory.DELIVERY,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 97,
        "weight": 8,
        "color": "#00A69C",
        "icon": "FileText",
        "threshold": {"excellent": 99, "good": 97, "warning": 95, "critical": 90, "invert": False}
    },
    {
        "id": "invoices-on-time",
        "name": "Invoices Delivered on Time",
        "short_name": "Invoice Delivery",
        "description": "Percentage of invoices delivered to customers within the committed timeline",
        "category": KPICategory.BILLING,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 97,
        "weight": 10,
        "color": "#E85D4C",
        "icon": "Send",
        "threshold": {"excellent": 99, "good": 97, "warning": 95, "critical": 90, "invert": False}
    },
    {
        "id": "config-tat-quality",
        "name": "Configuration Turnaround Time / Quality",
        "short_name": "Config TAT & Quality",
        "description": "Combined metric for configuration change turnaround time and quality of changes",
        "category": KPICategory.OPERATIONS,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 95,
        "weight": 8,
        "color": "#6B2D7B",
        "icon": "Settings",
        "threshold": {"excellent": 98, "good": 95, "warning": 90, "critical": 85, "invert": False}
    },
    {
        "id": "order-fallout",
        "name": "Order Fallout",
        "short_name": "Order Fallout Rate",
        "description": "Percentage of orders that fail during processing and require manual intervention",
        "category": KPICategory.OPERATIONS,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 1.0,
        "weight": 10,
        "color": "#C73B6D",
        "icon": "XCircle",
        "threshold": {"excellent": 0.5, "good": 1.0, "warning": 2.0, "critical": 5.0, "invert": True}
    },
    {
        "id": "reports-on-time",
        "name": "Reports on Time",
        "short_name": "Report Timeliness",
        "description": "Percentage of scheduled reports delivered on time to stakeholders",
        "category": KPICategory.DELIVERY,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 98,
        "weight": 5,
        "color": "#F5A623",
        "icon": "BarChart3",
        "threshold": {"excellent": 100, "good": 98, "warning": 95, "critical": 90, "invert": False}
    },
    {
        "id": "incident-management",
        "name": "Incident Management",
        "short_name": "Incident Mgmt",
        "description": "Overall incident management effectiveness including MTTR and resolution quality",
        "category": KPICategory.INCIDENT,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 95,
        "weight": 10,
        "color": "#8B4CA0",
        "icon": "Shield",
        "threshold": {"excellent": 98, "good": 95, "warning": 90, "critical": 85, "invert": False}
    },
    {
        "id": "governance-meetings",
        "name": "Governance Meetings",
        "short_name": "Governance",
        "description": "Attendance and completion rate of scheduled governance meetings",
        "category": KPICategory.GOVERNANCE,
        "metric_type": MetricType.PERCENTAGE,
        "unit": "%",
        "sla_target": 95,
        "weight": 6,
        "color": "#1A1F36",
        "icon": "Users",
        "threshold": {"excellent": 100, "good": 95, "warning": 90, "critical": 80, "invert": False}
    },
]


# Sample values for the last 6 months
SAMPLE_VALUES = {
    "sys-infra-availability": [99.65, 99.68, 99.70, 99.72, 99.71, 99.72],
    "preliminary-rca-tat": [5.2, 4.8, 4.5, 4.2, 3.8, 3.5],
    "final-rca-tat": [58, 55, 52, 48, 45, 42],
    "escalation-on-time": [93.5, 94.0, 94.5, 95.2, 96.0, 96.5],
    "correct-invoices": [97.5, 97.8, 98.2, 98.5, 98.6, 98.8],
    "journaling-on-time": [96.5, 97.0, 97.2, 97.5, 97.8, 98.2],
    "invoices-on-time": [95.8, 96.2, 96.5, 96.8, 97.2, 97.5],
    "config-tat-quality": [94.0, 93.5, 93.2, 92.8, 92.5, 92.3],
    "order-fallout": [1.2, 1.4, 1.3, 1.5, 1.6, 1.8],
    "reports-on-time": [96.0, 97.0, 98.0, 99.0, 99.5, 100.0],
    "incident-management": [96.0, 95.8, 95.5, 95.2, 94.8, 94.2],
    "governance-meetings": [92.0, 94.0, 95.0, 96.0, 98.0, 100.0],
}


# Default roles
ROLES = [
    {
        "name": "admin",
        "description": "Full system administrator with all permissions",
        "permissions": ["admin"],
        "is_system": True
    },
    {
        "name": "manager",
        "description": "Operations manager with reporting and alert management",
        "permissions": [
            "view_dashboard", "view_kpi", "edit_kpi", "view_reports",
            "export_reports", "manage_alerts", "view_audit_logs"
        ],
        "is_system": True
    },
    {
        "name": "analyst",
        "description": "Data analyst with read and export access",
        "permissions": [
            "view_dashboard", "view_kpi", "view_reports", "export_reports"
        ],
        "is_system": True
    },
    {
        "name": "viewer",
        "description": "Read-only dashboard access",
        "permissions": ["view_dashboard", "view_kpi"],
        "is_system": True
    }
]


def calculate_status(value: float, threshold: dict, invert: bool) -> KPIStatus:
    """Calculate KPI status based on value and thresholds."""
    if invert:
        if value <= threshold["excellent"]:
            return KPIStatus.EXCELLENT
        elif value <= threshold["good"]:
            return KPIStatus.GOOD
        elif value <= threshold["warning"]:
            return KPIStatus.WARNING
        else:
            return KPIStatus.CRITICAL
    else:
        if value >= threshold["excellent"]:
            return KPIStatus.EXCELLENT
        elif value >= threshold["good"]:
            return KPIStatus.GOOD
        elif value >= threshold["warning"]:
            return KPIStatus.WARNING
        else:
            return KPIStatus.CRITICAL


async def seed_roles(db: AsyncSession) -> dict:
    """Seed default roles."""
    role_map = {}
    
    for role_data in ROLES:
        role = Role(
            name=role_data["name"],
            description=role_data["description"],
            permissions=role_data["permissions"],
            is_system=role_data["is_system"]
        )
        db.add(role)
        await db.flush()
        role_map[role.name] = role
    
    return role_map


async def seed_users(db: AsyncSession, roles: dict):
    """Seed default admin user."""
    auth_service = AuthService(db)
    
    admin_user = User(
        email="admin@amdocs.com",
        username="admin",
        hashed_password=auth_service.hash_password("Admin@123"),
        full_name="System Administrator",
        role_id=roles["admin"].id,
        is_active=True,
        is_verified=True
    )
    db.add(admin_user)
    
    # Demo user
    demo_user = User(
        email="demo@amdocs.com",
        username="demo",
        hashed_password=auth_service.hash_password("Demo@123"),
        full_name="Demo User",
        role_id=roles["viewer"].id,
        is_active=True,
        is_verified=True
    )
    db.add(demo_user)


async def seed_kpis(db: AsyncSession):
    """Seed KPI definitions and sample values."""
    now = datetime.utcnow()
    
    for kpi_data in KPI_SEED_DATA:
        # Create KPI definition
        kpi = KPIDefinition(
            id=kpi_data["id"],
            name=kpi_data["name"],
            short_name=kpi_data["short_name"],
            description=kpi_data["description"],
            category=kpi_data["category"],
            metric_type=kpi_data["metric_type"],
            unit=kpi_data["unit"],
            sla_target=kpi_data["sla_target"],
            weight=kpi_data["weight"],
            color=kpi_data["color"],
            icon=kpi_data["icon"],
            change_reference="INIT-001"
        )
        db.add(kpi)
        
        # Create threshold
        threshold_data = kpi_data["threshold"]
        threshold = KPIThreshold(
            kpi_id=kpi_data["id"],
            excellent=threshold_data["excellent"],
            good=threshold_data["good"],
            warning=threshold_data["warning"],
            critical=threshold_data["critical"],
            invert_comparison=threshold_data["invert"],
            effective_from=now - timedelta(days=365),
            change_reference="INIT-001"
        )
        db.add(threshold)
        
        # Create sample values for the last 6 months
        values = SAMPLE_VALUES.get(kpi_data["id"], [])
        for i, value in enumerate(values):
            month_offset = 5 - i
            recorded_date = now - timedelta(days=month_offset * 30)
            period_start = recorded_date.replace(day=1)
            period_end = (period_start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
            
            status = calculate_status(value, threshold_data, threshold_data["invert"])
            
            kpi_value = KPIValue(
                kpi_id=kpi_data["id"],
                value=value,
                target=kpi_data["sla_target"],
                status=status,
                recorded_date=recorded_date,
                period_start=period_start,
                period_end=period_end,
                source="seed",
                notes=f"Seeded data for {period_start.strftime('%B %Y')}"
            )
            db.add(kpi_value)


async def run_seed():
    """Run the seed script."""
    print("🌱 Starting database seed...")
    
    async with get_db_context() as db:
        # Seed roles
        print("  Creating roles...")
        roles = await seed_roles(db)
        
        # Seed users
        print("  Creating users...")
        await seed_users(db, roles)
        
        # Seed KPIs
        print("  Creating KPI definitions and sample data...")
        await seed_kpis(db)
        
        print("✅ Database seeded successfully!")
        print("")
        print("Default credentials:")
        print("  Admin:  admin / Admin@123")
        print("  Demo:   demo / Demo@123")


if __name__ == "__main__":
    asyncio.run(run_seed())

