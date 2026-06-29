"""Async MongoDB connection management using PyMongo AsyncMongoClient.

The AsyncMongoClient is NOT created at import time — it must be constructed
on the running event loop (inside the FastAPI lifespan).  A module-level
holder stores the client reference; call ``connect()`` during the FastAPI
lifespan startup and ``close()`` during shutdown.
"""

import logging
from typing import Any, AsyncGenerator

from pymongo import AsyncMongoClient

from app.config import settings

logger = logging.getLogger(__name__)


class _MongoHolder:
    """Lazy holder — no network I/O until ``connect()`` is called."""

    client: AsyncMongoClient | None = None  # type: ignore[type-arg]
    db: Any = None  # pymongo async database handle


_mongo = _MongoHolder()


async def connect() -> None:
    """Create the AsyncMongoClient and bind the database.

    Call this once from the FastAPI lifespan startup.
    """
    logger.info("Connecting to MongoDB at %s", settings.MONGODB_URL)
    _mongo.client = AsyncMongoClient(settings.MONGODB_URL)
    _mongo.db = _mongo.client[settings.DATABASE_NAME]
    logger.info("Connected to database '%s'", settings.DATABASE_NAME)


async def close() -> None:
    """Close the AsyncMongoClient.

    Call this once from the FastAPI lifespan shutdown.
    """
    if _mongo.client is not None:
        await _mongo.client.close()
        _mongo.client = None
        _mongo.db = None
        logger.info("MongoDB connection closed")


def get_database() -> Any:
    """Return the active database instance.

    Raises ``RuntimeError`` if called before ``connect()``.
    """
    if _mongo.db is None:
        raise RuntimeError(
            "MongoDB client is not initialised. "
            "Ensure connect() is called during application startup."
        )
    return _mongo.db


async def get_db() -> AsyncGenerator[Any, None]:
    """FastAPI dependency that yields the database handle."""
    yield get_database()
