"""
Authentication Service
Digital COE Gen AI Team - Amdocs
"""

from datetime import datetime, timedelta
from typing import Optional, Tuple
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload

from ..config import settings
from ..models.user import User, Role
from ..schemas.user import UserCreate, Token, TokenPayload


# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class AuthService:
    """Service for authentication operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    # Password operations
    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a password."""
        return pwd_context.hash(password)
    
    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a password against a hash."""
        return pwd_context.verify(plain_password, hashed_password)
    
    # Token operations
    @staticmethod
    def create_access_token(user: User) -> Tuple[str, datetime]:
        """Create an access token for a user."""
        expires = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        
        payload = {
            "sub": str(user.id),
            "exp": expires,
            "iat": datetime.utcnow(),
            "type": "access",
            "user_id": user.id,
            "username": user.username,
            "role": user.role.name if user.role else "user",
            "permissions": user.role.permissions if user.role else [],
        }
        
        token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        return token, expires
    
    @staticmethod
    def create_refresh_token(user: User) -> Tuple[str, datetime]:
        """Create a refresh token for a user."""
        expires = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        
        payload = {
            "sub": str(user.id),
            "exp": expires,
            "iat": datetime.utcnow(),
            "type": "refresh",
            "user_id": user.id,
        }
        
        token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        return token, expires
    
    @staticmethod
    def decode_token(token: str) -> Optional[TokenPayload]:
        """Decode and validate a JWT token."""
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            return TokenPayload(**payload)
        except JWTError:
            return None
    
    # User operations
    async def authenticate_user(self, username: str, password: str) -> Optional[User]:
        """Authenticate a user by username and password."""
        query = (
            select(User)
            .options(selectinload(User.role))
            .where(User.username == username)
        )
        result = await self.db.execute(query)
        user = result.scalar_one_or_none()
        
        if not user:
            return None
        
        # Check if account is locked
        if user.locked_until and user.locked_until > datetime.utcnow():
            return None
        
        if not self.verify_password(password, user.hashed_password):
            # Increment failed login attempts
            user.failed_login_attempts += 1
            if user.failed_login_attempts >= 5:
                user.locked_until = datetime.utcnow() + timedelta(minutes=30)
            await self.db.commit()
            return None
        
        # Reset failed attempts and update last login
        user.failed_login_attempts = 0
        user.locked_until = None
        user.last_login = datetime.utcnow()
        await self.db.commit()
        
        return user
    
    async def login(self, username: str, password: str) -> Optional[Token]:
        """Login a user and return tokens."""
        user = await self.authenticate_user(username, password)
        if not user:
            return None
        
        access_token, access_expires = self.create_access_token(user)
        refresh_token, _ = self.create_refresh_token(user)
        
        return Token(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )
    
    async def refresh_access_token(self, refresh_token: str) -> Optional[Token]:
        """Refresh an access token using a refresh token."""
        payload = self.decode_token(refresh_token)
        if not payload or payload.type != "refresh":
            return None
        
        # Get user
        user = await self.get_user_by_id(payload.user_id)
        if not user or not user.is_active:
            return None
        
        access_token, _ = self.create_access_token(user)
        new_refresh_token, _ = self.create_refresh_token(user)
        
        return Token(
            access_token=access_token,
            refresh_token=new_refresh_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )
    
    async def get_user_by_id(self, user_id: int) -> Optional[User]:
        """Get a user by ID."""
        query = (
            select(User)
            .options(selectinload(User.role))
            .where(User.id == user_id)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()
    
    async def get_user_by_username(self, username: str) -> Optional[User]:
        """Get a user by username."""
        query = (
            select(User)
            .options(selectinload(User.role))
            .where(User.username == username)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()
    
    async def get_user_by_email(self, email: str) -> Optional[User]:
        """Get a user by email."""
        query = (
            select(User)
            .options(selectinload(User.role))
            .where(User.email == email)
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none()
    
    async def create_user(self, data: UserCreate) -> User:
        """Create a new user."""
        user = User(
            email=data.email,
            username=data.username,
            hashed_password=self.hash_password(data.password),
            full_name=data.full_name,
            role_id=data.role_id,
        )
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user
    
    async def change_password(
        self,
        user_id: int,
        current_password: str,
        new_password: str
    ) -> bool:
        """Change a user's password."""
        user = await self.get_user_by_id(user_id)
        if not user:
            return False
        
        if not self.verify_password(current_password, user.hashed_password):
            return False
        
        user.hashed_password = self.hash_password(new_password)
        await self.db.commit()
        return True
    
    # Role operations
    async def get_all_roles(self) -> list[Role]:
        """Get all roles."""
        result = await self.db.execute(select(Role))
        return result.scalars().all()
    
    async def get_role_by_id(self, role_id: int) -> Optional[Role]:
        """Get a role by ID."""
        result = await self.db.execute(select(Role).where(Role.id == role_id))
        return result.scalar_one_or_none()
    
    async def get_role_by_name(self, name: str) -> Optional[Role]:
        """Get a role by name."""
        result = await self.db.execute(select(Role).where(Role.name == name))
        return result.scalar_one_or_none()

