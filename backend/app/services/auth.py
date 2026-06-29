"""Authentication service — login, JWT token management, and FastAPI auth dependencies.

Uses python-jose for JWT encoding/decoding, passlib bcrypt for password
verification, and OAuth2PasswordBearer for token extraction.
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import settings
from app.database import get_db
from app.services.audit_log import AuditLogService
from app.services.user_repository import UserRepository

logger = logging.getLogger(__name__)

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


class AuthService:
    """Handles user authentication and JWT token generation."""

    def __init__(self, db: Any) -> None:
        self._db = db
        self._user_repo = UserRepository(db)
        self._audit = AuditLogService(db)

    async def login(self, username: str, password: str) -> dict[str, Any]:
        """Authenticate a user and return a JWT token with user info.

        Raises ``ValueError`` on invalid credentials or deactivated account.
        """
        user = await self._user_repo.get_user_by_username(username)

        if user is None:
            # Log failed attempt — no user_id available
            try:
                await self._audit.log_action(
                    user_id=None,
                    action="login",
                    status="failure",
                    details=f"Login failed: unknown username '{username}'",
                )
            except Exception:
                logger.exception("Failed to write audit log for failed login")
            raise ValueError("Invalid username or password")

        # Verify password off the event loop (CPU-bound bcrypt)
        is_valid: bool = await asyncio.to_thread(
            _pwd_context.verify, password, user["hashed_password"]
        )

        if not is_valid:
            try:
                await self._audit.log_action(
                    user_id=user["id"],
                    action="login",
                    status="failure",
                    details=f"Login failed: invalid password for '{username}'",
                )
            except Exception:
                logger.exception("Failed to write audit log for failed login")
            raise ValueError("Invalid username or password")

        if not user.get("is_active", True):
            raise ValueError("Account is deactivated")

        # Generate JWT
        user_id_str = str(user["id"])
        expire = datetime.now(timezone.utc) + timedelta(
            seconds=settings.JWT_EXPIRY_SECONDS
        )
        payload: dict[str, Any] = {
            "sub": user_id_str,
            "role": user["role"],
            "exp": expire,
        }
        token: str = jwt.encode(
            payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM
        )

        # Log successful login
        try:
            await self._audit.log_action(
                user_id=user_id_str,
                action="login",
                status="success",
                details=f"User '{username}' logged in successfully",
            )
        except Exception:
            logger.exception("Failed to write audit log for successful login")

        return {
            "token": token,
            "expires_in": settings.JWT_EXPIRY_SECONDS,
            "user": {
                "id": user_id_str,
                "username": user["username"],
                "role": user["role"],
            },
        }


# ---------------------------------------------------------------------------
# Standalone FastAPI dependency functions
# ---------------------------------------------------------------------------


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    """Decode the JWT and return the authenticated user dict.

    Raises ``HTTPException(401)`` on invalid, expired, or revoked tokens.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM]
        )
        user_id: str | None = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError as exc:
        raise credentials_exception from exc

    # Verify user still exists and is active
    user_repo = UserRepository(db)
    user = await user_repo.get_user_by_id(user_id)

    if user is None:
        raise credentials_exception

    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is deactivated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {
        "id": user["id"],
        "username": user["username"],
        "role": user["role"],
        "is_active": user["is_active"],
    }


async def require_admin(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Ensure the current user has the Admin role.

    Raises ``HTTPException(403)`` if the user is not an admin.
    """
    if current_user.get("role") != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return current_user
