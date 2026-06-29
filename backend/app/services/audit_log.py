"""Audit-log service — records and queries user/system actions.

Uses PyMongo async operations against the ``audit_logs`` MongoDB collection.
"""

import logging
from datetime import datetime, timezone
from typing import Any


logger = logging.getLogger(__name__)


class AuditLogService:
    """Async service for the ``audit_logs`` collection."""

    def __init__(self, db: Any) -> None:
        self._db = db
        self._collection = db["audit_logs"]

    # ------------------------------------------------------------------
    # Write
    # ------------------------------------------------------------------

    async def log_action(
        self,
        user_id: str | None,
        action: str,
        status: str,
        details: str | None = None,
    ) -> None:
        """Insert a single audit-log entry.

        Parameters
        ----------
        user_id:
            The acting user's id (``None`` for anonymous / system actions).
        action:
            A short label describing the action (e.g. ``"LOGIN"``).
        status:
            Outcome — typically ``"success"`` or ``"failure"``.
        details:
            Optional free-text context.
        """
        document: dict[str, Any] = {
            "user_id": user_id,
            "action": action,
            "status": status,
            "timestamp": datetime.now(timezone.utc),
            "details": details,
        }
        try:
            await self._collection.insert_one(document)
        except Exception:
            logger.exception("Failed to insert audit log entry")
            raise

    # ------------------------------------------------------------------
    # Read
    # ------------------------------------------------------------------

    async def fetch_logs(
        self,
        page: int = 1,
        page_size: int = 20,
        user_id: str | None = None,
        action: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
    ) -> dict[str, Any]:
        """Return a paginated, optionally filtered list of audit-log entries.

        Returns
        -------
        dict
            ``{"items": [...], "total": int, "page": int, "page_size": int}``
            where each item maps ``_id`` → ``"id"`` as a string.
        """
        query: dict[str, Any] = {}

        if user_id is not None:
            query["user_id"] = user_id

        if action is not None:
            query["action"] = action

        if start_date is not None or end_date is not None:
            ts_filter: dict[str, datetime] = {}
            if start_date is not None:
                ts_filter["$gte"] = start_date
            if end_date is not None:
                ts_filter["$lte"] = end_date
            query["timestamp"] = ts_filter

        total: int = await self._collection.count_documents(query)

        skip = (page - 1) * page_size
        cursor = self._collection.find(query).sort("timestamp", -1).skip(skip).limit(page_size)
        docs: list[dict[str, Any]] = await cursor.to_list(length=page_size)

        items = [_map_doc(doc) for doc in docs]

        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
        }


def _map_doc(doc: dict[str, Any]) -> dict[str, Any]:
    """Convert a raw MongoDB document to an API-friendly dict.

    Maps ``_id`` → ``id`` (as a string) and leaves the rest intact.
    """
    mapped = {**doc, "id": str(doc["_id"])}
    mapped.pop("_id", None)
    return mapped
