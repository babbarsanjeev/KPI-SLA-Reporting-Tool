"""
Alert Service - SLA Breach Detection and Notifications
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, desc
from sqlalchemy.orm import selectinload

from ..models.alert import Alert, AlertRule, AlertSeverity, AlertStatus
from ..models.kpi import KPIValue, KPIDefinition
from ..schemas.alert import (
    AlertRuleCreate,
    AlertRuleUpdate,
    AlertResponse,
    AlertSummary,
    AlertSeverityEnum,
    AlertStatusEnum,
)


class AlertService:
    """Service for alert and notification operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    # Alert Rules
    async def get_all_rules(
        self,
        kpi_id: Optional[str] = None,
        is_active: Optional[bool] = None
    ) -> List[AlertRule]:
        """Get all alert rules with optional filtering."""
        query = select(AlertRule)
        
        if kpi_id:
            query = query.where(AlertRule.kpi_id == kpi_id)
        if is_active is not None:
            query = query.where(AlertRule.is_active == is_active)
        
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def get_rule_by_id(self, rule_id: int) -> Optional[AlertRule]:
        """Get an alert rule by ID."""
        result = await self.db.execute(
            select(AlertRule).where(AlertRule.id == rule_id)
        )
        return result.scalar_one_or_none()
    
    async def create_rule(self, data: AlertRuleCreate) -> AlertRule:
        """Create a new alert rule."""
        rule = AlertRule(
            name=data.name,
            description=data.description,
            kpi_id=data.kpi_id,
            condition_type=data.condition_type,
            condition_config=data.condition_config.model_dump(),
            severity=AlertSeverity(data.severity.value),
            notification_channels=[c.value for c in data.notification_channels],
            notification_recipients=data.notification_recipients,
            cooldown_minutes=data.cooldown_minutes,
        )
        self.db.add(rule)
        await self.db.commit()
        await self.db.refresh(rule)
        return rule
    
    async def update_rule(
        self,
        rule_id: int,
        data: AlertRuleUpdate
    ) -> Optional[AlertRule]:
        """Update an alert rule."""
        rule = await self.get_rule_by_id(rule_id)
        if not rule:
            return None
        
        update_data = data.model_dump(exclude_unset=True)
        
        if "condition_config" in update_data and update_data["condition_config"]:
            update_data["condition_config"] = update_data["condition_config"].model_dump()
        if "notification_channels" in update_data and update_data["notification_channels"]:
            update_data["notification_channels"] = [c.value for c in update_data["notification_channels"]]
        if "severity" in update_data and update_data["severity"]:
            update_data["severity"] = AlertSeverity(update_data["severity"].value)
        
        for key, value in update_data.items():
            if value is not None:
                setattr(rule, key, value)
        
        await self.db.commit()
        await self.db.refresh(rule)
        return rule
    
    async def delete_rule(self, rule_id: int) -> bool:
        """Delete an alert rule."""
        rule = await self.get_rule_by_id(rule_id)
        if not rule:
            return False
        
        await self.db.delete(rule)
        await self.db.commit()
        return True
    
    # Alerts
    async def get_alerts(
        self,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        kpi_id: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> List[Alert]:
        """Get alerts with filtering."""
        query = select(Alert).order_by(desc(Alert.triggered_at))
        
        if status:
            query = query.where(Alert.status == AlertStatus(status))
        if severity:
            query = query.where(Alert.severity == AlertSeverity(severity))
        if kpi_id:
            query = query.where(Alert.kpi_id == kpi_id)
        
        query = query.offset(offset).limit(limit)
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def get_alert_by_id(self, alert_id: int) -> Optional[Alert]:
        """Get an alert by ID."""
        result = await self.db.execute(
            select(Alert).where(Alert.id == alert_id)
        )
        return result.scalar_one_or_none()
    
    async def create_alert(
        self,
        rule: AlertRule,
        triggered_value: float,
        threshold_value: float,
        context: Optional[Dict[str, Any]] = None
    ) -> Alert:
        """Create a new alert from a triggered rule."""
        alert = Alert(
            rule_id=rule.id,
            kpi_id=rule.kpi_id,
            title=f"SLA Alert: {rule.name}",
            message=self._generate_alert_message(rule, triggered_value, threshold_value),
            severity=rule.severity,
            status=AlertStatus.ACTIVE,
            triggered_at=datetime.utcnow(),
            triggered_value=triggered_value,
            threshold_value=threshold_value,
            context_data=context,
        )
        self.db.add(alert)
        await self.db.commit()
        await self.db.refresh(alert)
        return alert
    
    async def acknowledge_alert(
        self,
        alert_id: int,
        user_id: int,
        notes: Optional[str] = None
    ) -> Optional[Alert]:
        """Acknowledge an alert."""
        alert = await self.get_alert_by_id(alert_id)
        if not alert:
            return None
        
        alert.status = AlertStatus.ACKNOWLEDGED
        alert.acknowledged_at = datetime.utcnow()
        alert.acknowledged_by = user_id
        
        if notes:
            alert.resolution_notes = notes
        
        await self.db.commit()
        await self.db.refresh(alert)
        return alert
    
    async def resolve_alert(
        self,
        alert_id: int,
        user_id: int,
        resolution_notes: str
    ) -> Optional[Alert]:
        """Resolve an alert."""
        alert = await self.get_alert_by_id(alert_id)
        if not alert:
            return None
        
        alert.status = AlertStatus.RESOLVED
        alert.resolved_at = datetime.utcnow()
        alert.resolved_by = user_id
        alert.resolution_notes = resolution_notes
        
        await self.db.commit()
        await self.db.refresh(alert)
        return alert
    
    async def get_alert_summary(self) -> AlertSummary:
        """Get alert summary statistics."""
        # Count by status in one grouped query
        status_result = await self.db.execute(
            select(Alert.status, func.count(Alert.id))
            .group_by(Alert.status)
        )
        status_counts = {status.value: 0 for status in AlertStatus}
        for status, count in status_result:
            key = status.value if hasattr(status, "value") else str(status)
            status_counts[key] = int(count or 0)

        # Count active alerts by severity in one grouped query
        severity_result = await self.db.execute(
            select(Alert.severity, func.count(Alert.id))
            .where(Alert.status == AlertStatus.ACTIVE)
            .group_by(Alert.severity)
        )
        severity_counts = {severity.value: 0 for severity in AlertSeverity}
        for severity, count in severity_result:
            key = severity.value if hasattr(severity, "value") else str(severity)
            severity_counts[key] = int(count or 0)
        
        # Get recent alerts
        recent = await self.get_alerts(limit=10)
        
        return AlertSummary(
            total=sum(status_counts.values()),
            active=status_counts.get("active", 0),
            acknowledged=status_counts.get("acknowledged", 0),
            resolved=status_counts.get("resolved", 0),
            by_severity=severity_counts,
            recent_alerts=[AlertResponse.model_validate(a) for a in recent]
        )
    
    # SLA Breach Detection
    async def check_sla_breaches(self) -> List[Alert]:
        """Check all active rules for SLA breaches."""
        rules = await self.get_all_rules(is_active=True)
        if not rules:
            return []

        triggered_alerts: List[Alert] = []

        # Batch-fetch latest alert per rule (cooldown check)
        rule_ids = [r.id for r in rules]
        latest_alerts_subq = (
            select(
                Alert.rule_id.label("rule_id"),
                Alert.triggered_at.label("triggered_at"),
                func.row_number().over(
                    partition_by=Alert.rule_id,
                    order_by=Alert.triggered_at.desc()
                ).label("rn"),
            )
            .where(Alert.rule_id.in_(rule_ids))
            .subquery()
        )
        latest_alerts_result = await self.db.execute(
            select(latest_alerts_subq.c.rule_id, latest_alerts_subq.c.triggered_at)
            .where(latest_alerts_subq.c.rn == 1)
        )
        latest_alerts_map = {row.rule_id: row.triggered_at for row in latest_alerts_result}

        # Batch-fetch latest KPI value per KPI
        kpi_ids = list({r.kpi_id for r in rules if r.kpi_id})
        latest_values_map: Dict[str, Dict[str, Any]] = {}
        if kpi_ids:
            latest_values_subq = (
                select(
                    KPIValue.id.label("id"),
                    KPIValue.kpi_id.label("kpi_id"),
                    KPIValue.value.label("value"),
                    KPIValue.recorded_date.label("recorded_date"),
                    func.row_number().over(
                        partition_by=KPIValue.kpi_id,
                        order_by=KPIValue.recorded_date.desc()
                    ).label("rn"),
                )
                .where(KPIValue.kpi_id.in_(kpi_ids))
                .subquery()
            )
            latest_values_result = await self.db.execute(
                select(
                    latest_values_subq.c.id,
                    latest_values_subq.c.kpi_id,
                    latest_values_subq.c.value,
                    latest_values_subq.c.recorded_date,
                ).where(latest_values_subq.c.rn == 1)
            )
            for row in latest_values_result:
                latest_values_map[row.kpi_id] = {
                    "id": row.id,
                    "value": float(row.value),
                }

        for rule in rules:
            last_triggered_at = latest_alerts_map.get(rule.id)
            if last_triggered_at:
                cooldown_end = last_triggered_at + timedelta(minutes=rule.cooldown_minutes)
                if datetime.utcnow() <= cooldown_end:
                    continue

            if not rule.kpi_id:
                continue

            latest_value = latest_values_map.get(rule.kpi_id)
            if not latest_value:
                continue

            config = rule.condition_config
            threshold = config.get("value", 0)

            if self._is_rule_triggered(config, latest_value["value"]):
                alert = await self.create_alert(
                    rule=rule,
                    triggered_value=latest_value["value"],
                    threshold_value=threshold,
                    context={"kpi_value_id": latest_value["id"]}
                )
                triggered_alerts.append(alert)

        return triggered_alerts

    def _is_rule_triggered(self, config: Dict[str, Any], value: float) -> bool:
        """Evaluate threshold rule against a KPI value."""
        if config.get("type") != "threshold":
            return False
        operator = config.get("operator", "less_than")
        threshold = config.get("value", 0)
        if operator == "less_than":
            return value < threshold
        if operator == "greater_than":
            return value > threshold
        if operator == "equals":
            return value == threshold
        if operator == "not_equals":
            return value != threshold
        return False
    
    async def _should_check_rule(self, rule: AlertRule) -> bool:
        """Check if a rule should be evaluated (cooldown check)."""
        # Get most recent alert for this rule
        result = await self.db.execute(
            select(Alert)
            .where(Alert.rule_id == rule.id)
            .order_by(desc(Alert.triggered_at))
            .limit(1)
        )
        last_alert = result.scalar_one_or_none()
        
        if not last_alert:
            return True
        
        cooldown_end = last_alert.triggered_at + timedelta(minutes=rule.cooldown_minutes)
        return datetime.utcnow() > cooldown_end
    
    async def _check_rule(self, rule: AlertRule) -> Optional[Alert]:
        """Evaluate a single rule and create alert if triggered."""
        if not rule.kpi_id:
            return None
        
        # Get latest KPI value
        result = await self.db.execute(
            select(KPIValue)
            .where(KPIValue.kpi_id == rule.kpi_id)
            .order_by(desc(KPIValue.recorded_date))
            .limit(1)
        )
        latest_value = result.scalar_one_or_none()
        
        if not latest_value:
            return None
        
        config = rule.condition_config
        triggered = False
        
        # Evaluate condition
        if config.get("type") == "threshold":
            operator = config.get("operator", "less_than")
            threshold = config.get("value", 0)
            
            if operator == "less_than" and latest_value.value < threshold:
                triggered = True
            elif operator == "greater_than" and latest_value.value > threshold:
                triggered = True
            elif operator == "equals" and latest_value.value == threshold:
                triggered = True
            elif operator == "not_equals" and latest_value.value != threshold:
                triggered = True
        
        if triggered:
            return await self.create_alert(
                rule=rule,
                triggered_value=latest_value.value,
                threshold_value=config.get("value", 0),
                context={"kpi_value_id": latest_value.id}
            )
        
        return None
    
    def _generate_alert_message(
        self,
        rule: AlertRule,
        triggered_value: float,
        threshold_value: float
    ) -> str:
        """Generate alert message text."""
        config = rule.condition_config
        operator_text = {
            "less_than": "fell below",
            "greater_than": "exceeded",
            "equals": "equals",
            "not_equals": "does not equal"
        }.get(config.get("operator", ""), "breached")
        
        return (
            f"KPI {rule.kpi_id} has {operator_text} the threshold.\n"
            f"Current Value: {triggered_value}\n"
            f"Threshold: {threshold_value}\n"
            f"Rule: {rule.name}\n"
            f"Severity: {rule.severity.value.upper()}"
        )

