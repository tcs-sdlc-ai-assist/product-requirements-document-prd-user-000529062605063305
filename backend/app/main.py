"""FastAPI application entry point — User Management System API."""

import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import close, connect, get_database
from app.routers import audit_logs, auth, health, profile, users
from app.seed import _create_indexes, _seed_users

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage startup and shutdown lifecycle events."""
    # Startup
    await connect()
    logger.info("MongoDB connected")

    # Create indexes and seed demo data
    try:
        db = get_database()
        await _create_indexes(db)
        if settings.SEED_ON_STARTUP:
            await _seed_users(db)
        logger.info("Database indexes created and seed data loaded")
    except Exception:
        logger.exception("Seed/index creation failed; continuing startup")

    yield

    # Shutdown
    await close()
    logger.info("MongoDB connection closed")


app = FastAPI(
    title="User Management System",
    version="1.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS middleware
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
# Health — /api/health (no version prefix)
app.include_router(health.router, prefix="/api")

# Business routes — /api/v1/*
app.include_router(auth.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(profile.router, prefix="/api/v1")
app.include_router(audit_logs.router, prefix="/api/v1")


# ---------------------------------------------------------------------------
# Root endpoint
# ---------------------------------------------------------------------------
@app.get("/")
async def root() -> dict[str, str]:
    """Root endpoint returning API info."""
    return {"message": "User Management System API", "docs": "/docs"}
