"""User repository — async CRUD and search against the ``users`` MongoDB collection.

Uses PyMongo async driver for all database operations, passlib bcrypt for
password hashing, and the shared EncryptionService for PII field encryption.
"""

import asyncio
import logging
import re
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException
from passlib.context import CryptContext
from pymongo.errors import DuplicateKeyError

from app.schemas import UserCreate
from app.services.audit_log import AuditLogService
from app.services.encryption import encryption_service

logger = logging.getLogger(__name__)

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Pre-compiled pattern for detecting a 4-digit search term (aadhaar/pan last4)
_FOUR_DIGITS_RE = re.compile(r"^\d{4}$")


class UserRepository:
    """Async repository for the ``users`` collection."""

    def __init__(self, db: Any) -> None:
        self._db = db
        self._collection = db["users"]
        self._audit = AuditLogService(db)

    # ------------------------------------------------------------------
    # Public methods
    # ------------------------------------------------------------------

    async def create_user(self, user_data: UserCreate) -> dict[str, Any]:
        """Create a new user document.

        Raises ``ValueError`` when the username is already taken.
        """
        # Check username uniqueness
        existing = await self._collection.find_one({"username": user_data.username})
        if existing is not None:
            raise ValueError(f"Username '{user_data.username}' already exists")

        # Hash password off the event loop (CPU-bound bcrypt)
        hashed_password: str = await asyncio.to_thread(
            _pwd_context.hash, user_data.password
        )

        now = datetime.now(timezone.utc)

        document: dict[str, Any] = {
            "username": user_data.username,
            "hashed_password": hashed_password,
            "address": user_data.address,
            "city": user_data.city,
            "country": user_data.country,
            "education": user_data.education,
            "role": user_data.role,
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }

        # Encrypt sensitive PII fields when provided
        if user_data.aadhaar_number is not None:
            document["aadhaar_number"] = encryption_service.encrypt(
                user_data.aadhaar_number
            )
            document["aadhaar_last4"] = encryption_service.get_last4(
                user_data.aadhaar_number
            )
        else:
            document["aadhaar_number"] = None
            document["aadhaar_last4"] = None

        if user_data.pan_number is not None:
            document["pan_number"] = encryption_service.encrypt(user_data.pan_number)
            document["pan_last4"] = encryption_service.get_last4(user_data.pan_number)
        else:
            document["pan_number"] = None
            document["pan_last4"] = None

        try:
            result = await self._collection.insert_one(document)
        except DuplicateKeyError:
            raise HTTPException(
                status_code=409, detail="Username already exists"
            )
        document["_id"] = result.inserted_id

        # Audit log
        user_id_str = str(result.inserted_id)
        try:
            await self._audit.log_action(
                user_id=user_id_str,
                action="create_user",
                status="success",
                details=f"User '{user_data.username}' created",
            )
        except Exception:
            logger.exception("Failed to write audit log for create_user")

        return self._format_user_response(document)

    async def get_user_by_id(self, user_id: str) -> dict[str, Any] | None:
        """Return a single user by ID with masked PII, or ``None``."""
        try:
            oid = ObjectId(user_id)
        except InvalidId:
            return None

        doc = await self._collection.find_one({"_id": oid}, {"hashed_password": 0})
        if doc is None:
            return None

        return self._format_user_response(doc)

    async def get_user_by_username(self, username: str) -> dict[str, Any] | None:
        """Return the raw user document (including hashed_password) for auth.

        Returns ``None`` when no matching user exists.
        """
        doc = await self._collection.find_one({"username": username})
        if doc is None:
            return None

        # Map _id → id but keep hashed_password for auth verification
        mapped: dict[str, Any] = {**doc, "id": str(doc["_id"])}
        mapped.pop("_id", None)
        return mapped

    async def update_user(
        self, user_id: str, update_data: dict[str, Any]
    ) -> dict[str, Any]:
        """Apply a partial update and return the full updated user (masked).

        Raises ``ValueError`` when the user is not found.
        """
        try:
            oid = ObjectId(user_id)
        except InvalidId as exc:
            raise ValueError(f"Invalid user id: {user_id}") from exc

        set_fields: dict[str, Any] = {}

        # Encrypt aadhaar if provided
        if "aadhaar_number" in update_data and update_data["aadhaar_number"] is not None:
            raw_aadhaar = update_data.pop("aadhaar_number")
            set_fields["aadhaar_number"] = encryption_service.encrypt(raw_aadhaar)
            set_fields["aadhaar_last4"] = encryption_service.get_last4(raw_aadhaar)

        # Encrypt pan if provided
        if "pan_number" in update_data and update_data["pan_number"] is not None:
            raw_pan = update_data.pop("pan_number")
            set_fields["pan_number"] = encryption_service.encrypt(raw_pan)
            set_fields["pan_last4"] = encryption_service.get_last4(raw_pan)

        # Hash password if provided
        if "password" in update_data and update_data["password"] is not None:
            raw_password = update_data.pop("password")
            set_fields["hashed_password"] = await asyncio.to_thread(
                _pwd_context.hash, raw_password
            )

        # Merge remaining plain fields (skip None values)
        for key, value in update_data.items():
            if value is not None:
                set_fields[key] = value

        set_fields["updated_at"] = datetime.now(timezone.utc)

        result = await self._collection.find_one_and_update(
            {"_id": oid},
            {"$set": set_fields},
            return_document=True,
        )

        if result is None:
            raise ValueError(f"User not found: {user_id}")

        # Audit log
        try:
            await self._audit.log_action(
                user_id=user_id,
                action="update_user",
                status="success",
                details=f"User '{user_id}' updated",
            )
        except Exception:
            logger.exception("Failed to write audit log for update_user")

        return self._format_user_response(result)

    async def soft_delete_user(self, user_id: str) -> bool:
        """Soft-delete a user by setting ``is_active=False``.

        Returns ``True`` if the document was modified, ``False`` otherwise.
        """
        try:
            oid = ObjectId(user_id)
        except InvalidId:
            return False

        now = datetime.now(timezone.utc)
        result = await self._collection.update_one(
            {"_id": oid},
            {"$set": {"is_active": False, "updated_at": now}},
        )

        if result.modified_count > 0:
            try:
                await self._audit.log_action(
                    user_id=user_id,
                    action="delete_user",
                    status="success",
                    details=f"User '{user_id}' soft-deleted",
                )
            except Exception:
                logger.exception("Failed to write audit log for soft_delete_user")
            return True

        return False

    async def search_users(
        self,
        page: int = 1,
        page_size: int = 10,
        search: str | None = None,
        sort_by: str | None = None,
        sort_order: str | None = None,
        country: str | None = None,
        education: str | None = None,
        is_active: bool | None = None,
    ) -> dict[str, Any]:
        """Return a paginated, filtered, sorted list of users.

        Returns ``{items, total, page, page_size}``.
        """
        query = self._build_search_query(
            search=search,
            country=country,
            education=education,
            is_active=is_active,
        )

        # Sorting
        sort_field = sort_by if sort_by else "created_at"
        direction = 1 if sort_order == "asc" else -1

        total: int = await self._collection.count_documents(query)

        skip = (page - 1) * page_size
        cursor = (
            self._collection.find(query, {"hashed_password": 0})
            .sort(sort_field, direction)
            .skip(skip)
            .limit(page_size)
        )
        docs: list[dict[str, Any]] = await cursor.to_list(length=page_size)

        items = [self._format_user_response(doc) for doc in docs]

        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _format_user_response(self, doc: dict[str, Any]) -> dict[str, Any]:
        """Map a raw MongoDB document to an API-safe dict.

        * ``_id`` → ``id`` (string)
        * Decrypts and masks aadhaar / pan
        * Removes ``hashed_password``
        * Converts any remaining ``ObjectId`` values to strings
        """
        formatted: dict[str, Any] = {**doc}

        # Map _id → id
        if "_id" in formatted:
            formatted["id"] = str(formatted.pop("_id"))

        # Remove sensitive auth field
        formatted.pop("hashed_password", None)

        # Decrypt and mask aadhaar
        if formatted.get("aadhaar_number") is not None:
            try:
                decrypted_aadhaar = encryption_service.decrypt(
                    formatted["aadhaar_number"]
                )
                formatted["aadhaar_number"] = encryption_service.mask_aadhaar(
                    decrypted_aadhaar
                )
            except Exception:
                logger.warning("Could not decrypt aadhaar for user %s", formatted.get("id"))
                formatted["aadhaar_number"] = "****-****-****"

        # Decrypt and mask pan
        if formatted.get("pan_number") is not None:
            try:
                decrypted_pan = encryption_service.decrypt(formatted["pan_number"])
                formatted["pan_number"] = encryption_service.mask_pan(decrypted_pan)
            except Exception:
                logger.warning("Could not decrypt pan for user %s", formatted.get("id"))
                formatted["pan_number"] = "**********"

        # Remove internal search-helper fields from the response
        formatted.pop("aadhaar_last4", None)
        formatted.pop("pan_last4", None)

        return formatted

    @staticmethod
    def _build_search_query(
        search: str | None = None,
        country: str | None = None,
        education: str | None = None,
        is_active: bool | None = None,
    ) -> dict[str, Any]:
        """Build a MongoDB query filter from the provided parameters."""
        query: dict[str, Any] = {}

        if search is not None and search.strip():
            term = search.strip()
            if _FOUR_DIGITS_RE.match(term):
                # Exact match on last-4 fields for 4-digit searches
                query["$or"] = [
                    {"username": {"$regex": re.escape(term), "$options": "i"}},
                    {"aadhaar_last4": term},
                    {"pan_last4": term},
                ]
            else:
                # Regex search on username
                query["$or"] = [
                    {"username": {"$regex": re.escape(term), "$options": "i"}},
                ]

        if country is not None:
            query["country"] = country

        if education is not None:
            query["education"] = education

        if is_active is not None:
            query["is_active"] = is_active

        return query
