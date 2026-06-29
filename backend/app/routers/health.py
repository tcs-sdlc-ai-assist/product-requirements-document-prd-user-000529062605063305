"""Health-check router — liveness probe at /api/health (no version prefix)."""

from fastapi import APIRouter

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Return a simple liveness status."""
    return {"status": "ok"}
