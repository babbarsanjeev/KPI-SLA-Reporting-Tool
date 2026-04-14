"""
API Integration Tests
Digital COE Gen AI Team - Amdocs
"""

import pytest
from httpx import AsyncClient


class TestHealthEndpoint:
    """Tests for health check endpoint."""

    @pytest.mark.asyncio
    async def test_health_check(self, client: AsyncClient):
        """Test health endpoint returns 200."""
        response = await client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "version" in data


class TestRootEndpoint:
    """Tests for root endpoint."""

    @pytest.mark.asyncio
    async def test_root(self, client: AsyncClient):
        """Test root endpoint returns API info."""
        response = await client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert "app" in data
        assert "version" in data
        assert "docs" in data


class TestDashboardAPI:
    """Tests for dashboard endpoints."""

    @pytest.mark.asyncio
    async def test_get_dashboard_summary(self, client: AsyncClient):
        """Test dashboard summary endpoint."""
        response = await client.get("/api/v1/dashboard/summary")
        assert response.status_code == 200
        data = response.json()
        assert "total_kpis" in data
        assert "overall_score" in data
        assert "overall_status" in data

    @pytest.mark.asyncio
    async def test_get_category_summaries(self, client: AsyncClient):
        """Test category summaries endpoint."""
        response = await client.get("/api/v1/dashboard/categories")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestKPIAPI:
    """Tests for KPI endpoints."""

    @pytest.mark.asyncio
    async def test_get_kpi_definitions(self, client: AsyncClient):
        """Test getting all KPI definitions."""
        response = await client.get("/api/v1/kpi/definitions")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    @pytest.mark.asyncio
    async def test_get_kpi_definitions_by_category(self, client: AsyncClient):
        """Test filtering KPIs by category."""
        response = await client.get("/api/v1/kpi/definitions?category=infrastructure")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for kpi in data:
            assert kpi["category"] == "infrastructure"

    @pytest.mark.asyncio
    async def test_get_nonexistent_kpi(self, client: AsyncClient):
        """Test getting a non-existent KPI returns 404."""
        response = await client.get("/api/v1/kpi/definitions/nonexistent-kpi")
        assert response.status_code == 404

    @pytest.mark.asyncio
    async def test_create_kpi_definition(
        self,
        client: AsyncClient,
        sample_kpi_definition
    ):
        """Test creating a new KPI definition."""
        response = await client.post(
            "/api/v1/kpi/definitions",
            json=sample_kpi_definition
        )
        assert response.status_code == 201
        data = response.json()
        assert data["id"] == sample_kpi_definition["id"]
        assert data["name"] == sample_kpi_definition["name"]

    @pytest.mark.asyncio
    async def test_create_duplicate_kpi(
        self,
        client: AsyncClient,
        sample_kpi_definition
    ):
        """Test creating a duplicate KPI returns 409."""
        # First create
        await client.post("/api/v1/kpi/definitions", json=sample_kpi_definition)
        
        # Try to create again
        response = await client.post(
            "/api/v1/kpi/definitions",
            json=sample_kpi_definition
        )
        assert response.status_code == 409


class TestAlertsAPI:
    """Tests for alerts endpoints."""

    @pytest.mark.asyncio
    async def test_get_alerts(self, client: AsyncClient):
        """Test getting alerts list."""
        response = await client.get("/api/v1/alerts/")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    @pytest.mark.asyncio
    async def test_get_alert_summary(self, client: AsyncClient):
        """Test getting alert summary."""
        response = await client.get("/api/v1/alerts/summary")
        assert response.status_code == 200
        data = response.json()
        assert "total" in data
        assert "active" in data
        assert "by_severity" in data

    @pytest.mark.asyncio
    async def test_get_alert_rules(self, client: AsyncClient):
        """Test getting alert rules."""
        response = await client.get("/api/v1/alerts/rules")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    @pytest.mark.asyncio
    async def test_create_alert_rule(
        self,
        client: AsyncClient,
        sample_alert_rule
    ):
        """Test creating an alert rule."""
        response = await client.post(
            "/api/v1/alerts/rules",
            json=sample_alert_rule
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == sample_alert_rule["name"]


class TestExportAPI:
    """Tests for export endpoints."""

    @pytest.mark.asyncio
    async def test_get_export_formats(self, client: AsyncClient):
        """Test getting available export formats."""
        response = await client.get("/api/v1/export/formats")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        formats = [f["id"] for f in data]
        assert "excel" in formats
        assert "csv" in formats
        assert "pdf" in formats

    @pytest.mark.asyncio
    async def test_export_dashboard_csv(self, client: AsyncClient):
        """Test exporting dashboard as CSV."""
        response = await client.post(
            "/api/v1/export/dashboard",
            json={"format": "csv"}
        )
        assert response.status_code == 200
        assert "text/csv" in response.headers.get("content-type", "")


class TestAuthAPI:
    """Tests for authentication endpoints."""

    @pytest.mark.asyncio
    async def test_login_invalid_credentials(self, client: AsyncClient):
        """Test login with invalid credentials returns 401."""
        response = await client.post(
            "/api/v1/auth/login",
            data={
                "username": "invalid",
                "password": "invalid"
            }
        )
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_get_roles(self, client: AsyncClient):
        """Test getting available roles."""
        response = await client.get("/api/v1/auth/roles")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

