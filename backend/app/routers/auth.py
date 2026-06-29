"""Authentication router — login endpoint."""

import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.schemas import ErrorResponse, LoginRequest, LoginResponse
from app.services.auth import AuthService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/login",
    response_model=LoginResponse,
    status_code=status.HTTP_200_OK,
    responses={401: {"model": ErrorResponse}},
)
async def login(
    body: LoginRequest,
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    """Authenticate a user and return a signed JWT."""
    auth_service = AuthService(db)
    try:
        result = await auth_service.login(body.username, body.password)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc
    return result
