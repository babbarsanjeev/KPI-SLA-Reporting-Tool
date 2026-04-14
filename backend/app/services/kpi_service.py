"""
KPI Service - Business Logic for KPI Operations
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, desc
from sqlalchemy.orm import selectinload

from ..models.kpi import KPIDefinition, KPIValue, KPIThreshold, KPIStatus, KPICategory
from ..schemas.kpi import (
    KPIDefinitionCreate,
    KPIDefinitionUpdate,
    KPIValueCreate,
    KPICurrentValueResponse,
    KPIDataPoint,
    DashboardSummaryResponse,
    CategorySummary,
    TrendDirection,
    KPIStatusEnum,
    KPICategoryEnum,
)


class KPIService:
    """Service for KPI operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    # KPI Definition CRUD
    async def get_all_definitions(
        self,
        category: Optional[str] = None,
        is_active: bool = True
    ) -> List[KPIDefinition]:
        """Get all KPI definitions with optional filtering."""
        query = select(KPIDefinition).options(selectinload(KPIDefinition.thresholds))
        
        if category:
            query = query.where(KPIDefinition.category == category)
        if is_active is not None:
            query = query.where(KPIDefinition.is_active == is_active)
        
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def get_definition_by_id(self, kpi_id: str) -> Optional[KPIDefinition]:
        """Get a single KPI definition by ID."""
        query = (
            select(KPIDefinition)
            .options(selectinload(KPIDefinition.thresholds))
            .where(KPIDefinition.id == kpi_id)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()
    
    async def create_definition(self, data: KPIDefinitionCreate) -> KPIDefinition:
        """Create a new KPI definition with threshold."""
        # Create the definition
        kpi = KPIDefinition(
            id=data.id,
            name=data.name,
            short_name=data.short_name,
            description=data.description,
            category=KPICategory(data.category.value),
            metric_type=data.metric_type.value,
            unit=data.unit,
            sla_target=data.sla_target,
            weight=data.weight,
            color=data.color,
            icon=data.icon,
            change_reference=data.change_reference,
        )
        self.db.add(kpi)
        
        # Create the initial threshold
        threshold = KPIThreshold(
            kpi_id=data.id,
            excellent=data.threshold.excellent,
            good=data.threshold.good,
            warning=data.threshold.warning,
            critical=data.threshold.critical,
            invert_comparison=data.threshold.invert_comparison,
            effective_from=data.threshold.effective_from,
            change_reference=data.threshold.change_reference,
        )
        self.db.add(threshold)
        
        await self.db.commit()
        await self.db.refresh(kpi)
        return kpi
    
    async def update_definition(
        self,
        kpi_id: str,
        data: KPIDefinitionUpdate
    ) -> Optional[KPIDefinition]:
        """Update a KPI definition."""
        kpi = await self.get_definition_by_id(kpi_id)
        if not kpi:
            return None
        
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(kpi, key, value)
        
        kpi.version += 1
        await self.db.commit()
        await self.db.refresh(kpi)
        return kpi
    
    # KPI Values
    async def record_value(self, data: KPIValueCreate) -> KPIValue:
        """Record a new KPI value."""
        # Get the current threshold
        threshold = await self._get_effective_threshold(data.kpi_id, data.recorded_date)
        
        # Calculate status
        status = self._calculate_status(data.value, threshold)
        
        value = KPIValue(
            kpi_id=data.kpi_id,
            value=data.value,
            target=data.target,
            status=status,
            recorded_date=data.recorded_date,
            period_start=data.period_start,
            period_end=data.period_end,
            notes=data.notes,
            source=data.source,
            source_reference=data.source_reference,
            raw_data=data.raw_data,
        )
        self.db.add(value)
        await self.db.commit()
        await self.db.refresh(value)
        return value

    async def record_values_bulk(self, values: List[KPIValueCreate]) -> Dict[str, Any]:
        """Record KPI values in bulk with a single commit path."""
        if not values:
            return {"success": 0, "errors": []}

        # Validate KPI IDs in one query
        requested_kpi_ids = list({v.kpi_id for v in values})
        existing_result = await self.db.execute(
            select(KPIDefinition.id).where(KPIDefinition.id.in_(requested_kpi_ids))
        )
        existing_kpi_ids = {row[0] for row in existing_result}

        rows_to_insert: List[KPIValue] = []
        errors: List[Dict[str, Any]] = []

        for item in values:
            if item.kpi_id not in existing_kpi_ids:
                errors.append({
                    "kpi_id": item.kpi_id,
                    "date": item.recorded_date.isoformat(),
                    "error": "KPI not found",
                })
                continue

            try:
                threshold = await self._get_effective_threshold(item.kpi_id, item.recorded_date)
                status = self._calculate_status(item.value, threshold)

                rows_to_insert.append(
                    KPIValue(
                        kpi_id=item.kpi_id,
                        value=item.value,
                        target=item.target,
                        status=status,
                        recorded_date=item.recorded_date,
                        period_start=item.period_start,
                        period_end=item.period_end,
                        notes=item.notes,
                        source=item.source,
                        source_reference=item.source_reference,
                        raw_data=item.raw_data,
                    )
                )
            except Exception as exc:
                errors.append({
                    "kpi_id": item.kpi_id,
                    "date": item.recorded_date.isoformat(),
                    "error": str(exc),
                })

        if rows_to_insert:
            try:
                self.db.add_all(rows_to_insert)
                await self.db.commit()
            except Exception as exc:
                await self.db.rollback()
                # Fallback path to preserve partial-success semantics
                inserted = 0
                for row in rows_to_insert:
                    try:
                        self.db.add(row)
                        await self.db.commit()
                        inserted += 1
                    except Exception as row_exc:
                        await self.db.rollback()
                        errors.append({
                            "kpi_id": row.kpi_id,
                            "date": row.recorded_date.isoformat(),
                            "error": str(row_exc),
                        })
                return {"success": inserted, "errors": errors}

        return {"success": len(rows_to_insert), "errors": errors}
    
    async def get_values(
        self,
        kpi_id: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100
    ) -> List[KPIValue]:
        """Get historical values for a KPI."""
        query = (
            select(KPIValue)
            .where(KPIValue.kpi_id == kpi_id)
            .order_by(desc(KPIValue.recorded_date))
            .limit(limit)
        )
        
        if start_date:
            query = query.where(KPIValue.recorded_date >= start_date)
        if end_date:
            query = query.where(KPIValue.recorded_date <= end_date)
        
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def get_current_value(self, kpi_id: str) -> Optional[KPICurrentValueResponse]:
        """Get the current value with trend analysis for a KPI."""
        values_map = await self.get_current_values_bulk([kpi_id], trend_points=7)
        return values_map.get(kpi_id)

    async def get_current_values_bulk(
        self,
        kpi_ids: List[str],
        trend_points: int = 7
    ) -> Dict[str, KPICurrentValueResponse]:
        """Get current KPI values in bulk to avoid N+1 query patterns."""
        if not kpi_ids:
            return {}

        # De-duplicate while preserving order
        unique_kpi_ids = list(dict.fromkeys(kpi_ids))

        # Fetch top N recent values per KPI in a single query
        values_ranked = (
            select(
                KPIValue.kpi_id.label("kpi_id"),
                KPIValue.value.label("value"),
                KPIValue.target.label("target"),
                KPIValue.status.label("status"),
                KPIValue.recorded_date.label("recorded_date"),
                KPIValue.notes.label("notes"),
                KPIValue.created_at.label("created_at"),
                func.row_number().over(
                    partition_by=KPIValue.kpi_id,
                    order_by=KPIValue.recorded_date.desc()
                ).label("rn")
            )
            .where(KPIValue.kpi_id.in_(unique_kpi_ids))
            .subquery()
        )

        values_query = (
            select(values_ranked)
            .where(values_ranked.c.rn <= trend_points)
            .order_by(values_ranked.c.kpi_id, values_ranked.c.recorded_date.desc())
        )
        values_result = await self.db.execute(values_query)
        value_rows = values_result.mappings().all()

        # Fetch effective threshold/invert flag for each KPI in one query
        as_of = datetime.utcnow()
        threshold_ranked = (
            select(
                KPIThreshold.kpi_id.label("kpi_id"),
                KPIThreshold.invert_comparison.label("invert_comparison"),
                func.row_number().over(
                    partition_by=KPIThreshold.kpi_id,
                    order_by=KPIThreshold.effective_from.desc()
                ).label("rn")
            )
            .where(
                and_(
                    KPIThreshold.kpi_id.in_(unique_kpi_ids),
                    KPIThreshold.effective_from <= as_of,
                    (KPIThreshold.effective_to.is_(None) | (KPIThreshold.effective_to > as_of))
                )
            )
            .subquery()
        )

        threshold_query = (
            select(threshold_ranked.c.kpi_id, threshold_ranked.c.invert_comparison)
            .where(threshold_ranked.c.rn == 1)
        )
        threshold_result = await self.db.execute(threshold_query)
        invert_map = {
            row.kpi_id: bool(row.invert_comparison)
            for row in threshold_result
        }

        # Group values by KPI
        grouped_values: Dict[str, List[Dict[str, Any]]] = {k: [] for k in unique_kpi_ids}
        for row in value_rows:
            grouped_values.setdefault(row["kpi_id"], []).append(row)

        response_map: Dict[str, KPICurrentValueResponse] = {}
        for kpi_id in unique_kpi_ids:
            rows = grouped_values.get(kpi_id, [])
            if not rows:
                continue

            current = rows[0]
            previous = rows[1] if len(rows) > 1 else current
            invert = invert_map.get(kpi_id, False)

            trend, trend_pct = self._calculate_trend(
                float(current["value"]),
                float(previous["value"]),
                invert
            )

            status_val = current["status"]
            status_enum = KPIStatusEnum(status_val.value if hasattr(status_val, "value") else str(status_val))

            data_points = [
                KPIDataPoint(
                    date=row["recorded_date"].strftime("%Y-%m-%d"),
                    value=float(row["value"]),
                    target=float(row["target"]),
                    notes=row["notes"]
                )
                for row in reversed(rows)
            ]

            response_map[kpi_id] = KPICurrentValueResponse(
                kpi_id=kpi_id,
                current_value=float(current["value"]),
                previous_value=float(previous["value"]),
                target=float(current["target"]),
                status=status_enum,
                trend=trend,
                trend_percentage=trend_pct,
                last_updated=current["created_at"],
                data_points=data_points
            )

        return response_map
    
    # Dashboard
    async def get_dashboard_summary(self) -> DashboardSummaryResponse:
        """Calculate dashboard summary statistics."""
        # Get all active KPIs with their current values
        kpis = await self.get_all_definitions(is_active=True)
        current_values = await self.get_current_values_bulk([k.id for k in kpis], trend_points=7)
        
        status_counts = {
            "excellent": 0,
            "good": 0,
            "warning": 0,
            "critical": 0,
            "na": 0
        }
        trends = {"improving": 0, "declining": 0, "stable": 0}
        total_weight = 0
        weighted_score = 0
        
        for kpi in kpis:
            current = current_values.get(kpi.id)
            if current:
                status_counts[current.status.value] += 1
                
                # Track trends
                if current.trend == TrendDirection.UP:
                    trends["improving"] += 1
                elif current.trend == TrendDirection.DOWN:
                    trends["declining"] += 1
                else:
                    trends["stable"] += 1
                
                # Calculate weighted score
                total_weight += kpi.weight
                score = self._status_to_score(current.status)
                weighted_score += score * kpi.weight
            else:
                status_counts["na"] += 1
        
        overall_score = weighted_score / total_weight if total_weight > 0 else 0
        overall_status = self._score_to_status(overall_score)
        
        return DashboardSummaryResponse(
            total_kpis=len(kpis),
            excellent=status_counts["excellent"],
            good=status_counts["good"],
            warning=status_counts["warning"],
            critical=status_counts["critical"],
            na=status_counts["na"],
            overall_score=round(overall_score, 1),
            overall_status=overall_status,
            trend_improving=trends["improving"],
            trend_declining=trends["declining"],
            trend_stable=trends["stable"]
        )
    
    async def get_category_summaries(self) -> List[CategorySummary]:
        """Get summary statistics per category."""
        category_info = {
            "infrastructure": {"name": "Infrastructure", "color": "#00A69C", "icon": "Server"},
            "incident": {"name": "Incident Management", "color": "#6B2D7B", "icon": "AlertCircle"},
            "billing": {"name": "Billing & Invoicing", "color": "#F5A623", "icon": "Receipt"},
            "delivery": {"name": "Delivery", "color": "#E85D4C", "icon": "Truck"},
            "operations": {"name": "Operations", "color": "#8B4CA0", "icon": "Cog"},
            "governance": {"name": "Governance", "color": "#1A1F36", "icon": "Building2"},
        }
        
        all_kpis = await self.get_all_definitions(is_active=True)
        current_values = await self.get_current_values_bulk([k.id for k in all_kpis], trend_points=7)

        summaries = []
        for category in KPICategory:
            kpis = [k for k in all_kpis if k.category == category]
            
            status_counts = {"excellent": 0, "good": 0, "warning": 0, "critical": 0}
            total_score = 0
            count = 0
            
            for kpi in kpis:
                current = current_values.get(kpi.id)
                if current:
                    status_counts[current.status.value] += 1
                    total_score += self._status_to_score(current.status)
                    count += 1
            
            info = category_info.get(category.value, {"name": category.value, "color": "#888", "icon": "Box"})
            
            summaries.append(CategorySummary(
                category=KPICategoryEnum(category.value),
                name=info["name"],
                color=info["color"],
                icon=info["icon"],
                total=len(kpis),
                excellent=status_counts["excellent"],
                good=status_counts["good"],
                warning=status_counts["warning"],
                critical=status_counts["critical"],
                average_score=round(total_score / count, 1) if count > 0 else 0
            ))
        
        return summaries
    
    # Helper methods
    async def _get_effective_threshold(
        self,
        kpi_id: str,
        as_of: datetime
    ) -> Optional[KPIThreshold]:
        """Get the effective threshold for a KPI at a given time."""
        query = (
            select(KPIThreshold)
            .where(
                and_(
                    KPIThreshold.kpi_id == kpi_id,
                    KPIThreshold.effective_from <= as_of,
                    (KPIThreshold.effective_to.is_(None) | (KPIThreshold.effective_to > as_of))
                )
            )
            .order_by(desc(KPIThreshold.effective_from))
            .limit(1)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()
    
    async def _is_invert_comparison(self, kpi_id: str) -> bool:
        """Check if lower values are better for this KPI."""
        threshold = await self._get_effective_threshold(kpi_id, datetime.utcnow())
        return threshold.invert_comparison if threshold else False
    
    def _calculate_status(self, value: float, threshold: Optional[KPIThreshold]) -> KPIStatus:
        """Calculate KPI status based on value and threshold."""
        if not threshold:
            return KPIStatus.NA
        
        if threshold.invert_comparison:
            # Lower is better
            if value <= threshold.excellent:
                return KPIStatus.EXCELLENT
            elif value <= threshold.good:
                return KPIStatus.GOOD
            elif value <= threshold.warning:
                return KPIStatus.WARNING
            else:
                return KPIStatus.CRITICAL
        else:
            # Higher is better
            if value >= threshold.excellent:
                return KPIStatus.EXCELLENT
            elif value >= threshold.good:
                return KPIStatus.GOOD
            elif value >= threshold.warning:
                return KPIStatus.WARNING
            else:
                return KPIStatus.CRITICAL
    
    def _calculate_trend(
        self,
        current: float,
        previous: float,
        invert: bool = False
    ) -> Tuple[TrendDirection, float]:
        """Calculate trend direction and percentage change."""
        if previous == 0:
            return (TrendDirection.STABLE, 0.0)
        
        pct_change = ((current - previous) / abs(previous)) * 100
        
        if abs(pct_change) < 0.5:
            return (TrendDirection.STABLE, round(pct_change, 1))
        
        if invert:
            # Lower is better, so decrease is "up" (improving)
            if pct_change < 0:
                return (TrendDirection.UP, round(abs(pct_change), 1))
            else:
                return (TrendDirection.DOWN, round(-pct_change, 1))
        else:
            # Higher is better
            if pct_change > 0:
                return (TrendDirection.UP, round(pct_change, 1))
            else:
                return (TrendDirection.DOWN, round(pct_change, 1))
    
    def _status_to_score(self, status: KPIStatusEnum) -> float:
        """Convert status to numeric score."""
        scores = {
            KPIStatusEnum.EXCELLENT: 100,
            KPIStatusEnum.GOOD: 85,
            KPIStatusEnum.WARNING: 65,
            KPIStatusEnum.CRITICAL: 40,
            KPIStatusEnum.NA: 0,
        }
        return scores.get(status, 0)
    
    def _score_to_status(self, score: float) -> KPIStatusEnum:
        """Convert numeric score to status."""
        if score >= 95:
            return KPIStatusEnum.EXCELLENT
        elif score >= 80:
            return KPIStatusEnum.GOOD
        elif score >= 65:
            return KPIStatusEnum.WARNING
        else:
            return KPIStatusEnum.CRITICAL

