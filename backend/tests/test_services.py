"""
Service Unit Tests
Digital COE Gen AI Team - Amdocs
"""

import pytest
from datetime import datetime, timedelta
from unittest.mock import MagicMock, AsyncMock

from app.services.calculation_service import CalculationService


class TestCalculationService:
    """Tests for KPI calculation service."""

    def setup_method(self):
        """Setup test fixtures."""
        self.service = CalculationService()

    def test_calculate_percentage_kpi(self):
        """Test percentage-based KPI calculation."""
        inputs = {
            "correct_invoices": 980,
            "total_invoices": 1000
        }
        result = self.service.calculate("correct-invoices", inputs)
        
        assert result.value == 98.0
        assert result.numerator == 980
        assert result.denominator == 1000

    def test_calculate_percentage_zero_denominator(self):
        """Test percentage calculation with zero denominator."""
        inputs = {
            "correct_invoices": 100,
            "total_invoices": 0
        }
        result = self.service.calculate("correct-invoices", inputs)
        
        assert result.value == 0
        assert "error" in result.metadata

    def test_calculate_availability(self):
        """Test availability calculation."""
        inputs = {
            "uptime_minutes": 43190,  # ~99.7%
            "total_minutes": 43200   # 30 days in minutes
        }
        result = self.service.calculate("sys-infra-availability", inputs)
        
        assert 99.9 > result.value >= 99.0

    def test_calculate_order_fallout(self):
        """Test order fallout calculation (inverted - lower is better)."""
        inputs = {
            "failed_orders": 15,
            "total_orders": 1000
        }
        result = self.service.calculate("order-fallout", inputs)
        
        assert result.value == 1.5

    def test_calculate_unknown_kpi(self):
        """Test calculation for unknown KPI raises error."""
        with pytest.raises(ValueError, match="Unknown KPI"):
            self.service.calculate("unknown-kpi", {})

    def test_calculate_missing_inputs(self):
        """Test calculation with missing inputs raises error."""
        with pytest.raises(ValueError, match="Missing required inputs"):
            self.service.calculate("correct-invoices", {"correct_invoices": 100})

    def test_calculate_trend_improving(self):
        """Test trend calculation for improving values."""
        values = [90.0, 91.5, 93.0, 94.5, 96.0, 97.5]
        result = self.service.calculate_trend(values)
        
        assert result["direction"] == "up"
        assert result["change_percent"] > 0

    def test_calculate_trend_declining(self):
        """Test trend calculation for declining values."""
        values = [97.5, 96.0, 94.5, 93.0, 91.5, 90.0]
        result = self.service.calculate_trend(values)
        
        assert result["direction"] == "down"
        assert result["change_percent"] < 0

    def test_calculate_trend_stable(self):
        """Test trend calculation for stable values."""
        values = [95.0, 95.1, 94.9, 95.0, 95.1, 95.0]
        result = self.service.calculate_trend(values)
        
        assert result["direction"] == "stable"
        assert abs(result["change_percent"]) < 1

    def test_calculate_trend_insufficient_data(self):
        """Test trend calculation with insufficient data."""
        values = [95.0]
        result = self.service.calculate_trend(values)
        
        assert result["direction"] == "stable"
        assert result["slope"] == 0

    def test_calculate_sla_compliance_normal(self):
        """Test SLA compliance calculation."""
        events = [
            {"actual_value": 99.5},
            {"actual_value": 99.7},
            {"actual_value": 99.3},
            {"actual_value": 99.9},
            {"actual_value": 98.5}  # Below target
        ]
        compliance, stats = self.service.calculate_sla_compliance(
            events, sla_target=99.0, invert=False
        )
        
        assert compliance == 80.0  # 4 out of 5
        assert stats["total"] == 5
        assert stats["compliant"] == 4
        assert stats["breached"] == 1

    def test_calculate_sla_compliance_inverted(self):
        """Test SLA compliance calculation with inverted metric."""
        events = [
            {"actual_value": 3.5},  # Good (within 4 hour target)
            {"actual_value": 4.5},  # Breached
            {"actual_value": 2.0},  # Good
            {"actual_value": 3.8},  # Good
            {"actual_value": 5.0}   # Breached
        ]
        compliance, stats = self.service.calculate_sla_compliance(
            events, sla_target=4.0, invert=True
        )
        
        assert compliance == 60.0  # 3 out of 5
        assert stats["compliant"] == 3
        assert stats["breached"] == 2

    def test_calculate_sla_compliance_empty(self):
        """Test SLA compliance with empty events."""
        compliance, stats = self.service.calculate_sla_compliance(
            [], sla_target=99.0, invert=False
        )
        
        assert compliance == 100.0
        assert stats["total"] == 0

    def test_get_formula_info(self):
        """Test getting formula information."""
        info = self.service.get_formula_info("sys-infra-availability")
        
        assert info is not None
        assert "formula" in info
        assert "inputs" in info
        assert "unit" in info

    def test_get_formula_info_unknown(self):
        """Test getting formula info for unknown KPI."""
        info = self.service.get_formula_info("unknown-kpi")
        assert info is None

    def test_get_all_formulas(self):
        """Test getting all formulas."""
        formulas = self.service.get_all_formulas()
        
        assert isinstance(formulas, dict)
        assert len(formulas) > 0
        assert "sys-infra-availability" in formulas
        assert "correct-invoices" in formulas

    def test_composite_incident_management(self):
        """Test composite incident management calculation."""
        inputs = {
            "incidents_resolved_in_sla": 90,
            "total_incidents": 100,
            "mttr_hours": 3,
            "mttr_target": 4
        }
        result = self.service.calculate("incident-management", inputs)
        
        assert result.value > 0
        assert "resolution_rate" in result.metadata
        assert "mttr_compliance" in result.metadata
        assert "weights" in result.metadata


class TestAuthService:
    """Tests for authentication service."""

    def test_password_hash_and_verify(self):
        """Test password hashing and verification."""
        from app.services.auth_service import AuthService
        
        password = "TestPassword123!"
        hashed = AuthService.hash_password(password)
        
        assert hashed != password
        assert AuthService.verify_password(password, hashed)
        assert not AuthService.verify_password("wrong_password", hashed)

    def test_password_hash_unique(self):
        """Test that same password produces different hashes."""
        from app.services.auth_service import AuthService
        
        password = "TestPassword123!"
        hash1 = AuthService.hash_password(password)
        hash2 = AuthService.hash_password(password)
        
        # Different salts should produce different hashes
        assert hash1 != hash2
        # But both should verify
        assert AuthService.verify_password(password, hash1)
        assert AuthService.verify_password(password, hash2)


class TestKPIService:
    """Tests for KPI service status calculation."""

    def test_calculate_status_higher_is_better(self):
        """Test status calculation when higher values are better."""
        from app.services.kpi_service import KPIService
        from app.models.kpi import KPIThreshold, KPIStatus
        
        service = KPIService(MagicMock())
        
        threshold = MagicMock()
        threshold.excellent = 99.9
        threshold.good = 99.5
        threshold.warning = 99.0
        threshold.critical = 98.0
        threshold.invert_comparison = False
        
        assert service._calculate_status(99.95, threshold) == KPIStatus.EXCELLENT
        assert service._calculate_status(99.7, threshold) == KPIStatus.GOOD
        assert service._calculate_status(99.3, threshold) == KPIStatus.WARNING
        assert service._calculate_status(97.5, threshold) == KPIStatus.CRITICAL

    def test_calculate_status_lower_is_better(self):
        """Test status calculation when lower values are better."""
        from app.services.kpi_service import KPIService
        from app.models.kpi import KPIStatus
        
        service = KPIService(MagicMock())
        
        threshold = MagicMock()
        threshold.excellent = 2
        threshold.good = 4
        threshold.warning = 8
        threshold.critical = 24
        threshold.invert_comparison = True
        
        assert service._calculate_status(1.5, threshold) == KPIStatus.EXCELLENT
        assert service._calculate_status(3.5, threshold) == KPIStatus.GOOD
        assert service._calculate_status(6.0, threshold) == KPIStatus.WARNING
        assert service._calculate_status(30.0, threshold) == KPIStatus.CRITICAL

    def test_calculate_trend_improving(self):
        """Test trend calculation - improving."""
        from app.services.kpi_service import KPIService
        from app.schemas.kpi import TrendDirection
        
        service = KPIService(MagicMock())
        
        trend, pct = service._calculate_trend(99.0, 98.0, invert=False)
        assert trend == TrendDirection.UP
        assert pct > 0

    def test_calculate_trend_declining(self):
        """Test trend calculation - declining."""
        from app.services.kpi_service import KPIService
        from app.schemas.kpi import TrendDirection
        
        service = KPIService(MagicMock())
        
        trend, pct = service._calculate_trend(97.0, 99.0, invert=False)
        assert trend == TrendDirection.DOWN
        assert pct < 0

    def test_calculate_trend_inverted_improving(self):
        """Test trend calculation - inverted metric improving (lower)."""
        from app.services.kpi_service import KPIService
        from app.schemas.kpi import TrendDirection
        
        service = KPIService(MagicMock())
        
        # For inverted metrics, lower is better, so decrease = UP (improving)
        trend, pct = service._calculate_trend(3.0, 4.0, invert=True)
        assert trend == TrendDirection.UP

