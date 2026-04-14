"""
Configuration settings for KPI/SLA Reporting Tool
Digital COE Gen AI Team - Amdocs

SECURITY: Credentials are injected from the DPAPI vault at runtime.
Use vault/vault-init.ps1 to set up encrypted credential storage,
then launch via start-backend.cmd which injects secrets as env vars.
"""

from pydantic_settings import BaseSettings
from pydantic import field_validator
from functools import lru_cache
from typing import List, Optional
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Application
    APP_NAME: str = "KPI/SLA Reporting Tool"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"
    
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # Database — no default; must come from vault or environment
    DATABASE_URL: str
    DATABASE_POOL_SIZE: int = 10
    DATABASE_MAX_OVERFLOW: int = 20
    
    # Redis (for caching and Celery)
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Authentication — no default; must come from vault or environment
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    @field_validator('SECRET_KEY')
    @classmethod
    def secret_key_must_be_strong(cls, v: str) -> str:
        if v.startswith('your-secret-key') or len(v) < 32:
            raise ValueError(
                'SECRET_KEY is missing or too weak. '
                'Run vault\\vault-init.ps1 to generate a strong key, '
                'then launch via start-backend.cmd.'
            )
        return v
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    
    # External Integrations
    JIRA_BASE_URL: Optional[str] = None
    JIRA_API_TOKEN: Optional[str] = None
    JIRA_USERNAME: Optional[str] = None
    
    SERVICENOW_BASE_URL: Optional[str] = None
    SERVICENOW_USERNAME: Optional[str] = None
    SERVICENOW_PASSWORD: Optional[str] = None
    
    # Email Notifications
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USERNAME: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM_EMAIL: str = "noreply@amdocs.com"
    
    # MS Teams Webhook
    TEAMS_WEBHOOK_URL: Optional[str] = None
    
    # SLA Breach Alert Settings
    ALERT_CHECK_INTERVAL_SECONDS: int = 300  # 5 minutes
    ALERT_DEBOUNCE_MINUTES: int = 30
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """Cached settings instance."""
    return Settings()


settings = get_settings()

