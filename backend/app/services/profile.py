"""Profile service — self-service profile retrieval, update, and password change.

Delegates persistence to UserRepository and records actions via AuditLogService.
"""

import asyncio
import logging
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId

from passlib.context import CryptContext

from app.services.audit_log import AuditLogService
from app.services.user_repository import UserRepository

logger = logging.getLogger(__name__)

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Fields a user is allowed to update on their own profile
_ALLOWED_PROFILE_FIELDS = frozenset({"address", "city", "country", "education"})


class ProfileService:
    """Handles self-service profile operations for authenticated users."""

    def __init__(self, db: Any) -> None:
        self._db = db
        self._user_repo = UserRepository(db)
        self._audit = AuditLogService(db)

    async def get_profile(self, user_id: str) -> dict[str, Any]:
        """Return the formatted profile for the given user.

        Raises ``ValueError`` when the user is not found.
        """
        user = await self._user_repo.get_user_by_id(user_id)
        if user is None:
            raise ValueError("User not found")
        return user

    async def update_profile(
        self, user_id: str, data: dict[str, Any]
    ) -> dict[str, Any]:
        """Update only the allowed self-service fields and return the updated user.

        Allowed fields: address, city, country, education.
        Raises ``ValueError`` when the user is not found.
        """
        # Filter to allowed fields only, skip None values
        filtered: dict[str, Any] = {
            key: value
            for key, value in data.items()
            if key in _ALLOWED_PROFILE_FIELDS and value is not None
        }

        if not filtered:
            # Nothing to update — return current profile
            return await self.get_profile(user_id)

        updated_user = await self._user_repo.update_user(user_id, filtered)

        try:
            await self._audit.log_action(
                user_id=user_id,
                action="update_profile",
                status="success",
                details=f"Profile updated: {', '.join(filtered.keys())}",
            )
        except Exception:
            logger.exception("Failed to write audit log for update_profile")

        return updated_user

    async def change_password(
        self, user_id: str, old_password: str, new_password: str
    ) -> dict[str, str]:
        """Verify the old password and set a new one.

        Raises ``ValueError`` when the old password is incorrect or user not found.
        """
        # Fetch raw user document directly (includes hashed_password)
        try:
            oid = ObjectId(user_id)
        except InvalidId as exc:
            raise ValueError(f"Invalid user id: {user_id}") from exc

        collection = self._db["users"]
        user = await collection.find_one({"_id": oid})
        if user is None:
            raise ValueError("User not found")

        # Verify old password off the event loop (CPU-bound bcrypt)
        is_valid: bool = await asyncio.to_thread(
            _pwd_context.verify, old_password, user["hashed_password"]
        )
        if not is_valid:
            raise ValueError("Old password is incorrect")

        # Hash new password off the event loop
        new_hashed: str = await asyncio.to_thread(_pwd_context.hash, new_password)

        # Update password in DB via repository (pass as "password" key so
        # UserRepository.update_user hashes it — but we already hashed, so
        # set hashed_password directly via the collection to avoid double-hash)
        await collection.update_one(
            {"_id": oid},
            {"$set": {"hashed_password": new_hashed}},
        )

        try:
            await self._audit.log_action(
                user_id=user_id,
                action="change_password",
                status="success",
                details="Password changed successfully",
            )
        except Exception:
            logger.exception("Failed to write audit log for change_password")

        return {"message": "Password changed successfully"}
