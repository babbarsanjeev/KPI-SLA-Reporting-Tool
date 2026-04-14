"""
Authentication API Routes
Digital COE Gen AI Team - Amdocs
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...services.auth_service import AuthService
from ...schemas.user import (
    UserCreate,
    UserResponse,
    UserLogin,
    Token,
    RoleResponse,
    PasswordChange,
)
from ..dependencies import get_current_user, get_current_active_user

router = APIRouter()


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    """Login with username and password."""
    service = AuthService(db)
    token = await service.login(form_data.username, form_data.password)
    
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return token


@router.post("/refresh", response_model=Token)
async def refresh_token(
    refresh_token: str,
    db: AsyncSession = Depends(get_db)
):
    """Refresh access token."""
    service = AuthService(db)
    token = await service.refresh_access_token(refresh_token)
    
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )
    
    return token


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db)
):
    """Register a new user."""
    service = AuthService(db)
    
    # Check if username or email already exists
    if await service.get_user_by_username(user_data.username):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username already registered"
        )
    
    if await service.get_user_by_email(user_data.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    
    user = await service.create_user(user_data)
    
    # Refresh to get role relationship
    user = await service.get_user_by_id(user.id)
    return user


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user = Depends(get_current_active_user)
):
    """Get current user information."""
    return current_user


@router.post("/change-password")
async def change_password(
    data: PasswordChange,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Change current user's password."""
    service = AuthService(db)
    success = await service.change_password(
        current_user.id,
        data.current_password,
        data.new_password
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    return {"message": "Password changed successfully"}


@router.get("/roles", response_model=List[RoleResponse])
async def get_roles(
    db: AsyncSession = Depends(get_db)
):
    """Get all available roles."""
    service = AuthService(db)
    return await service.get_all_roles()


@router.post("/logout")
async def logout(
    current_user = Depends(get_current_user)
):
    """Logout current user."""
    # In a real implementation, you might want to:
    # - Add the token to a blacklist
    # - Clear session data
    # - Log the logout event
    return {"message": "Successfully logged out"}

