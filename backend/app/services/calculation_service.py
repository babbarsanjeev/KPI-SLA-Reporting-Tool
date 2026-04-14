"""
KPI Calculation Service - Formula Engine
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any, Tuple
from dataclasses import dataclass
import math


@dataclass
class CalculationResult:
    """Result of a KPI calculation."""
    value: float
    numerator: Optional[float] = None
    denominator: Optional[float] = None
    metadata: Optional[Dict[str, Any]] = None


class CalculationService:
    """Service for KPI calculations and formulas."""
    
    # KPI Formula Definitions
    FORMULAS = {
        "sys-infra-availability": {
            "name": "System Availability",
            "formula": "(uptime_minutes / total_minutes) * 100",
            "inputs": ["uptime_minutes", "total_minutes"],
            "unit": "%"
        },
        "preliminary-rca-tat": {
            "name": "Preliminary RCA TAT",
            "formula": "average(rca_completion_hours)",
            "inputs": ["rca_completion_hours"],
            "unit": "hours",
            "aggregation": "average"
        },
        "final-rca-tat": {
            "name": "Final RCA TAT",
            "formula": "average(final_rca_hours)",
            "inputs": ["final_rca_hours"],
            "unit": "hours",
            "aggregation": "average"
        },
        "escalation-on-time": {
            "name": "Escalation On Time",
            "formula": "(escalations_on_time / total_escalations) * 100",
            "inputs": ["escalations_on_time", "total_escalations"],
            "unit": "%"
        },
        "correct-invoices": {
            "name": "Billing Accuracy",
            "formula": "(correct_invoices / total_invoices) * 100",
            "inputs": ["correct_invoices", "total_invoices"],
            "unit": "%"
        },
        "journaling-on-time": {
            "name": "Journaling Delivery",
            "formula": "(files_on_time / total_files) * 100",
            "inputs": ["files_on_time", "total_files"],
            "unit": "%"
        },
        "invoices-on-time": {
            "name": "Invoice Delivery",
            "formula": "(invoices_on_time / total_invoices) * 100",
            "inputs": ["invoices_on_time", "total_invoices"],
            "unit": "%"
        },
        "config-tat-quality": {
            "name": "Configuration TAT & Quality",
            "formula": "(configs_meeting_sla / total_configs) * 100",
            "inputs": ["configs_meeting_sla", "total_configs"],
            "unit": "%"
        },
        "order-fallout": {
            "name": "Order Fallout Rate",
            "formula": "(failed_orders / total_orders) * 100",
            "inputs": ["failed_orders", "total_orders"],
            "unit": "%",
            "invert": True  # Lower is better
        },
        "reports-on-time": {
            "name": "Reports On Time",
            "formula": "(reports_on_time / total_reports) * 100",
            "inputs": ["reports_on_time", "total_reports"],
            "unit": "%"
        },
        "incident-management": {
            "name": "Incident Management",
            "formula": "weighted_average(resolution_rate, mttr_compliance)",
            "inputs": ["incidents_resolved_in_sla", "total_incidents", "mttr_hours", "mttr_target"],
            "unit": "%",
            "composite": True
        },
        "governance-meetings": {
            "name": "Governance Meetings",
            "formula": "(meetings_held / scheduled_meetings) * 100",
            "inputs": ["meetings_held", "scheduled_meetings"],
            "unit": "%"
        }
    }
    
    def calculate(
        self,
        kpi_id: str,
        inputs: Dict[str, float]
    ) -> CalculationResult:
        """Calculate a KPI value from raw inputs."""
        formula_def = self.FORMULAS.get(kpi_id)
        if not formula_def:
            raise ValueError(f"Unknown KPI: {kpi_id}")
        
        # Validate inputs
        required_inputs = formula_def.get("inputs", [])
        missing = [inp for inp in required_inputs if inp not in inputs]
        if missing:
            raise ValueError(f"Missing required inputs for {kpi_id}: {missing}")
        
        # Calculate based on formula type
        if formula_def.get("composite"):
            return self._calculate_composite(kpi_id, inputs)
        elif formula_def.get("aggregation") == "average":
            return self._calculate_average(inputs)
        else:
            return self._calculate_percentage(inputs, required_inputs)
    
    def _calculate_percentage(
        self,
        inputs: Dict[str, float],
        input_names: List[str]
    ) -> CalculationResult:
        """Calculate a percentage-based KPI."""
        if len(input_names) < 2:
            raise ValueError("Percentage calculation requires numerator and denominator")
        
        numerator_key = input_names[0]
        denominator_key = input_names[1]
        
        numerator = inputs.get(numerator_key, 0)
        denominator = inputs.get(denominator_key, 0)
        
        if denominator == 0:
            return CalculationResult(
                value=0,
                numerator=numerator,
                denominator=denominator,
                metadata={"error": "Division by zero"}
            )
        
        value = (numerator / denominator) * 100
        
        return CalculationResult(
            value=round(value, 2),
            numerator=numerator,
            denominator=denominator,
            metadata={"formula": f"({numerator} / {denominator}) * 100"}
        )
    
    def _calculate_average(self, inputs: Dict[str, float]) -> CalculationResult:
        """Calculate an average-based KPI."""
        # Expect a list of values in the first input
        values = list(inputs.values())
        if not values:
            return CalculationResult(value=0, metadata={"error": "No values provided"})
        
        # If it's a single list
        if isinstance(values[0], list):
            values = values[0]
        
        avg = sum(values) / len(values)
        
        return CalculationResult(
            value=round(avg, 2),
            metadata={
                "count": len(values),
                "min": min(values),
                "max": max(values),
                "sum": sum(values)
            }
        )
    
    def _calculate_composite(
        self,
        kpi_id: str,
        inputs: Dict[str, float]
    ) -> CalculationResult:
        """Calculate a composite KPI with multiple sub-metrics."""
        if kpi_id == "incident-management":
            # Resolution rate (60% weight)
            resolved = inputs.get("incidents_resolved_in_sla", 0)
            total = inputs.get("total_incidents", 1)
            resolution_rate = (resolved / total) * 100 if total > 0 else 0
            
            # MTTR compliance (40% weight)
            mttr = inputs.get("mttr_hours", 0)
            mttr_target = inputs.get("mttr_target", 4)
            mttr_compliance = min(100, (mttr_target / mttr) * 100) if mttr > 0 else 100
            
            # Weighted average
            value = (resolution_rate * 0.6) + (mttr_compliance * 0.4)
            
            return CalculationResult(
                value=round(value, 2),
                metadata={
                    "resolution_rate": round(resolution_rate, 2),
                    "mttr_compliance": round(mttr_compliance, 2),
                    "weights": {"resolution_rate": 0.6, "mttr_compliance": 0.4}
                }
            )
        
        raise ValueError(f"No composite calculation defined for {kpi_id}")
    
    # Utility methods
    def calculate_trend(
        self,
        values: List[float],
        periods: int = 6
    ) -> Dict[str, Any]:
        """Calculate trend statistics for a series of values."""
        if len(values) < 2:
            return {"direction": "stable", "slope": 0, "correlation": 0}
        
        # Use last N periods
        recent = values[-periods:]
        n = len(recent)
        
        # Calculate linear regression slope
        x_mean = (n - 1) / 2
        y_mean = sum(recent) / n
        
        numerator = sum((i - x_mean) * (y - y_mean) for i, y in enumerate(recent))
        denominator = sum((i - x_mean) ** 2 for i in range(n))
        
        slope = numerator / denominator if denominator != 0 else 0
        
        # Calculate R-squared (correlation coefficient)
        ss_tot = sum((y - y_mean) ** 2 for y in recent)
        ss_res = sum((y - (y_mean + slope * (i - x_mean))) ** 2 for i, y in enumerate(recent))
        r_squared = 1 - (ss_res / ss_tot) if ss_tot != 0 else 0
        
        # Determine direction
        threshold = 0.5  # Percentage change threshold
        pct_change = ((recent[-1] - recent[0]) / recent[0]) * 100 if recent[0] != 0 else 0
        
        if abs(pct_change) < threshold:
            direction = "stable"
        elif pct_change > 0:
            direction = "up"
        else:
            direction = "down"
        
        return {
            "direction": direction,
            "slope": round(slope, 4),
            "correlation": round(r_squared, 4),
            "change_percent": round(pct_change, 2),
            "first_value": recent[0],
            "last_value": recent[-1]
        }
    
    def calculate_sla_compliance(
        self,
        events: List[Dict[str, Any]],
        sla_target: float,
        invert: bool = False
    ) -> Tuple[float, Dict[str, int]]:
        """Calculate SLA compliance from a list of events."""
        if not events:
            return 100.0, {"total": 0, "compliant": 0, "breached": 0}
        
        total = len(events)
        compliant = 0
        
        for event in events:
            actual = event.get("actual_value", 0)
            if invert:
                # Lower is better (e.g., TAT)
                if actual <= sla_target:
                    compliant += 1
            else:
                # Higher is better (e.g., availability)
                if actual >= sla_target:
                    compliant += 1
        
        compliance = (compliant / total) * 100
        
        return round(compliance, 2), {
            "total": total,
            "compliant": compliant,
            "breached": total - compliant
        }
    
    def get_formula_info(self, kpi_id: str) -> Optional[Dict[str, Any]]:
        """Get formula information for a KPI."""
        return self.FORMULAS.get(kpi_id)
    
    def get_all_formulas(self) -> Dict[str, Dict[str, Any]]:
        """Get all KPI formulas."""
        return self.FORMULAS.copy()

