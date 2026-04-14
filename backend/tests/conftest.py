"""
Test Configuration and Fixtures
Digital COE Gen AI Team - Amdocs
"""

import asyncio
import pytest
from typing import AsyncGenerator, Generator
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import NullPool

from app.main import app
from app.database import get_db
from app.models import Base
from app.config import settings


# Test database URL
TEST_DATABASE_URL = settings.DATABASE_URL.replace("kpi_sla_db", "kpi_sla_test")


@pytest.fixture(scope="session")
def event_loop() -> Generator:
    """Create event loop for async tests."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session")
async def test_engine():
    """Create test database engine."""
    engine = create_async_engine(
        TEST_DATABASE_URL,
        poolclass=NullPool,
        echo=False
    )
    
    # Create all tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    yield engine
    
    # Drop all tables after tests
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    
    await engine.dispose()


@pytest.fixture
async def db_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    """Create a fresh database session for each test."""
    session_factory = async_sessionmaker(
        test_engine,
        class_=AsyncSession,
        expire_on_commit=False
    )
    
    async with session_factory() as session:
        yield session
        await session.rollback()


@pytest.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """Create test HTTP client with database override."""
    
    async def override_get_db():
        yield db_session
    
    app.dependency_overrides[get_db] = override_get_db
    
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac
    
    app.dependency_overrides.clear()


@pytest.fixture
def sample_kpi_definition():
    """Sample KPI definition for tests."""
    return {
        "id": "test-kpi-001",
        "name": "Test KPI",
        "short_name": "Test",
        "description": "A test KPI for unit testing",
        "category": "infrastructure",
        "metric_type": "percentage",
        "unit": "%",
        "sla_target": 99.5,
        "weight": 10,
        "color": "#00A69C",
        "icon": "Server",
        "threshold": {
            "excellent": 99.9,
            "good": 99.5,
            "warning": 99.0,
            "critical": 98.0,
            "invert_comparison": False,
            "effective_from": "2026-01-01T00:00:00Z"
        }
    }


@pytest.fixture
def sample_kpi_value():
    """Sample KPI value for tests."""
    return {
        "kpi_id": "test-kpi-001",
        "value": 99.7,
        "target": 99.5,
        "recorded_date": "2026-02-05T10:00:00Z",
        "period_start": "2026-02-01T00:00:00Z",
        "period_end": "2026-02-28T23:59:59Z",
        "source": "test",
        "notes": "Test value"
    }


@pytest.fixture
def sample_user():
    """Sample user for tests."""
    return {
        "email": "test@amdocs.com",
        "username": "testuser",
        "password": "TestPass123!",
        "full_name": "Test User",
        "role_id": 1
    }


@pytest.fixture
def sample_alert_rule():
    """Sample alert rule for tests."""
    return {
        "name": "Test Alert Rule",
        "description": "Alert when KPI drops below target",
        "kpi_id": "test-kpi-001",
        "condition_type": "threshold",
        "condition_config": {
            "type": "threshold",
            "operator": "less_than",
            "value": 99.0,
            "duration_minutes": 0,
            "consecutive_breaches": 1
        },
        "severity": "warning",
        "notification_channels": ["dashboard", "email"],
        "cooldown_minutes": 30
    }

