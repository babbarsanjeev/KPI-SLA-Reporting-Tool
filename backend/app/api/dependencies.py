"""
API Dependencies
Digital COE Gen AI Team - Amdocs
"""

from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..services.auth_service import AuthService
from ..models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


async def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> Optional[User]:
    """Get current user from JWT token."""
    if not token:
        return None
    
    service = AuthService(db)
    payload = service.decode_token(token)
    
    if not payload:
        return None
    
    user = await service.get_user_by_id(payload.user_id)
    return user


async def get_current_active_user(
    current_user: Optional[User] = Depends(get_current_user)
) -> User:
    """Require authenticated and active user."""
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )
    
    return current_user


def require_permissions(*permissions: str):
    """Dependency factory to require specific permissions."""
    async def check_permissions(
        current_user: User = Depends(get_current_active_user)
    ) -> User:
        user_permissions = current_user.role.permissions if current_user.role else []
        
        # Admin has all permissions
        if "admin" in user_permissions:
            return current_user
        
        # Check required permissions
        missing = [p for p in permissions if p not in user_permissions]
        if missing:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Missing required permissions: {', '.join(missing)}"
            )
        
        return current_user
    
    return check_permissions

