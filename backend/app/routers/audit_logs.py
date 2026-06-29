"""Audit logs router — admin-only query of audit log entries."""

import logging
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, Query, status

from app.database import get_db
from app.schemas import AuditLogListResponse
from app.services.audit_log import AuditLogService
from app.services.auth import require_admin

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/audit-logs", tags=["Audit Logs"])


@router.get("", response_model=AuditLogListResponse, status_code=status.HTTP_200_OK)
async def list_audit_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    user_id: str | None = Query(default=None),
    action: str | None = Query(default=None),
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    admin: dict[str, Any] = Depends(require_admin),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    """Query audit log entries with filtering and pagination (admin only)."""
    audit_service = AuditLogService(db)
    result = await audit_service.fetch_logs(
        page=page,
        page_size=page_size,
        user_id=user_id,
        action=action,
        start_date=start_date,
        end_date=end_date,
    )
    return result
