"""Database seed script — creates indexes and inserts demo users.

Run standalone from the ``backend`` directory::

    python -m app.seed

The script is **idempotent**: it uses ``update_one`` with ``$setOnInsert``
and ``upsert=True`` so re-runs on every boot are safe, and
``create_index`` (which is a no-op when the index already exists with
the same spec).
"""

import asyncio
import logging
from datetime import datetime, timezone
from typing import Any

from passlib.context import CryptContext
from pymongo import ASCENDING, IndexModel
from pymongo.errors import OperationFailure

from app.config import settings
from app.database import connect, close, get_database
from app.services.encryption import encryption_service

logger = logging.getLogger(__name__)

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# ------------------------------------------------------------------
# Seed user definitions
# ------------------------------------------------------------------

_SEED_USERS: list[dict[str, Any]] = [
    {
        "username": "admin",
        "password": "Admin@123",
        "role": "Admin",
        "address": "123 Admin St",
        "city": "Mumbai",
        "country": "India",
        "education": "Masters",
        "aadhaar_number": "123456789012",
        "pan_number": "ABCDE1234F",
        "is_active": True,
    },
    {
        "username": "john_doe",
        "password": "User@1234",
        "role": "User",
        "address": "45 Park Avenue",
        "city": "Delhi",
        "country": "India",
        "education": "Bachelors",
        "aadhaar_number": "234567890123",
        "pan_number": "BCDEF2345G",
        "is_active": True,
    },
    {
        "username": "jane_smith",
        "password": "User@1234",
        "role": "User",
        "address": "78 MG Road",
        "city": "Bangalore",
        "country": "India",
        "education": "Masters",
        "aadhaar_number": "345678901234",
        "pan_number": "CDEFG3456H",
        "is_active": True,
    },
    {
        "username": "bob_wilson",
        "password": "User@1234",
        "role": "User",
        "address": "12 Baker Street",
        "city": "London",
        "country": "UK",
        "education": "PhD",
        "aadhaar_number": "456789012345",
        "pan_number": "DEFGH4567I",
        "is_active": True,
    },
    {
        "username": "alice_jones",
        "password": "User@1234",
        "role": "User",
        "address": "99 Broadway",
        "city": "New York",
        "country": "USA",
        "education": "Bachelors",
        "aadhaar_number": "567890123456",
        "pan_number": "EFGHI5678J",
        "is_active": True,
    },
    {
        "username": "charlie_brown",
        "password": "User@1234",
        "role": "User",
        "address": "33 Harbour Bridge Rd",
        "city": "Sydney",
        "country": "Australia",
        "education": "Masters",
        "aadhaar_number": "678901234567",
        "pan_number": "FGHIJ6789K",
        "is_active": False,
    },
]


# ------------------------------------------------------------------
# Index creation
# ------------------------------------------------------------------

async def _create_indexes(db: Any) -> None:
    """Create indexes on the ``users`` and ``audit_logs`` collections.

    Uses ``create_index`` / ``create_indexes`` which are no-ops when the
    index already exists with the same spec.  On option/spec conflicts
    (codes 85/86) the conflicting index is dropped and re-created so
    startup never crashes.
    """
    users = db["users"]
    audit_logs = db["audit_logs"]

    # --- users collection ---
    logger.info("Creating indexes on 'users' collection …")

    # Unique index on username
    try:
        await users.create_index("username", unique=True)
    except OperationFailure as exc:
        if exc.code in (85, 86):
            await users.drop_index("username_1")
            await users.create_index("username", unique=True)
        else:
            raise

    # Secondary indexes
    secondary_indexes = [
        IndexModel([("city", ASCENDING)]),
        IndexModel([("country", ASCENDING)]),
        IndexModel([("education", ASCENDING)]),
        IndexModel([("is_active", ASCENDING)]),
    ]
    try:
        await users.create_indexes(secondary_indexes)
    except OperationFailure as exc:
        if exc.code in (85, 86):
            for idx_name in ("city_1", "country_1", "education_1", "is_active_1"):
                try:
                    await users.drop_index(idx_name)
                except OperationFailure:
                    pass
            await users.create_indexes(secondary_indexes)
        else:
            raise

    logger.info("'users' indexes created")

    # --- audit_logs collection ---
    logger.info("Creating indexes on 'audit_logs' collection …")

    audit_indexes = [
        IndexModel([("user_id", ASCENDING)]),
        IndexModel([("action", ASCENDING)]),
        IndexModel([("timestamp", ASCENDING)]),
        IndexModel([("user_id", ASCENDING), ("action", ASCENDING)]),
    ]
    try:
        await audit_logs.create_indexes(audit_indexes)
    except OperationFailure as exc:
        if exc.code in (85, 86):
            for idx_name in (
                "user_id_1",
                "action_1",
                "timestamp_1",
                "user_id_1_action_1",
            ):
                try:
                    await audit_logs.drop_index(idx_name)
                except OperationFailure:
                    pass
            await audit_logs.create_indexes(audit_indexes)
        else:
            raise

    logger.info("'audit_logs' indexes created")


# ------------------------------------------------------------------
# User seeding
# ------------------------------------------------------------------

async def _build_user_document(user_def: dict[str, Any]) -> dict[str, Any]:
    """Build a MongoDB user document from a seed definition.

    Hashes the password with bcrypt (offloaded to a thread to avoid
    blocking the event loop) and encrypts PII fields using the shared
    ``EncryptionService`` singleton.
    """
    now = datetime.now(tz=timezone.utc)

    hashed_password: str = await asyncio.to_thread(_pwd_context.hash, user_def["password"])

    aadhaar_raw: str = user_def["aadhaar_number"]
    pan_raw: str = user_def["pan_number"]

    document: dict[str, Any] = {
        "username": user_def["username"],
        "hashed_password": hashed_password,
        "address": user_def["address"],
        "city": user_def["city"],
        "country": user_def["country"],
        "education": user_def["education"],
        "role": user_def["role"],
        "is_active": user_def["is_active"],
        "aadhaar_number": encryption_service.encrypt(aadhaar_raw),
        "aadhaar_last4": encryption_service.get_last4(aadhaar_raw),
        "pan_number": encryption_service.encrypt(pan_raw),
        "pan_last4": encryption_service.get_last4(pan_raw),
        "created_at": now,
        "updated_at": now,
    }
    return document


async def _seed_users(db: Any) -> None:
    """Insert seed users into the ``users`` collection.

    Idempotent — uses ``update_one`` with ``$setOnInsert`` and
    ``upsert=True`` so re-runs on every boot are safe.
    """
    users_collection = db["users"]

    for user_def in _SEED_USERS:
        username = user_def["username"]
        document = await _build_user_document(user_def)
        result = await users_collection.update_one(
            {"username": username},
            {"$setOnInsert": document},
            upsert=True,
        )
        if result.upserted_id is not None:
            logger.info("Created user '%s' (role=%s)", username, user_def["role"])
        else:
            logger.debug("User '%s' already exists — skipped", username)


# ------------------------------------------------------------------
# Main entry point
# ------------------------------------------------------------------

async def seed_database() -> None:
    """Connect to MongoDB, create indexes, and seed demo users."""
    logger.info("Connecting to MongoDB at %s …", settings.MONGODB_URL)
    await connect()

    try:
        db = get_database()
        logger.info("Using database '%s'", settings.DATABASE_NAME)

        await _create_indexes(db)
        await _seed_users(db)

        logger.info("Seeding complete")
    except Exception:
        logger.exception("Seed failed")
        raise
    finally:
        await close()
        logger.info("MongoDB connection closed")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(seed_database())
