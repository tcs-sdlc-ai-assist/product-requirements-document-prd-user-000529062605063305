"""Profile router — self-service profile retrieval, update, and password change."""

import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.schemas import (
    ErrorResponse,
    MessageResponse,
    PasswordChange,
    ProfileUpdate,
    UserResponse,
)
from app.services.auth import get_current_user
from app.services.profile import ProfileService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/profile", tags=["Profile"])


@router.get("", response_model=UserResponse, status_code=status.HTTP_200_OK)
async def get_profile(
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    """Return the authenticated user's profile."""
    profile_service = ProfileService(db)
    try:
        user = await profile_service.get_profile(current_user["id"])
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return user


@router.put("", response_model=UserResponse, status_code=status.HTTP_200_OK)
async def update_profile(
    body: ProfileUpdate,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    """Update the authenticated user's own profile (limited fields)."""
    profile_service = ProfileService(db)
    update_data = body.model_dump(exclude_none=True)
    try:
        user = await profile_service.update_profile(current_user["id"], update_data)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return user


@router.put(
    "/password",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    responses={400: {"model": ErrorResponse}},
)
async def change_password(
    body: PasswordChange,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Any = Depends(get_db),
) -> dict[str, str]:
    """Change the authenticated user's password."""
    profile_service = ProfileService(db)
    try:
        result = await profile_service.change_password(
            current_user["id"],
            body.old_password,
            body.new_password,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    return result
