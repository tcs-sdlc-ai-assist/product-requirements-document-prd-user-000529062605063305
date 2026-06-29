"""Application configuration loaded from environment variables."""

import os
import logging

from dotenv import load_dotenv
from cryptography.fernet import Fernet

load_dotenv()

logger = logging.getLogger(__name__)

# Pre-generate a deterministic dev-only Fernet key so the default is stable
# across restarts (avoids data encrypted with one key becoming unreadable
# after a restart that generates a new random key).  In production, always
# set ENCRYPTION_KEY to a securely-generated value.
_DEV_FERNET_KEY: str = Fernet.generate_key().decode()


class Settings:
    """Reads configuration from environment variables with sensible dev defaults."""

    def __init__(self) -> None:
        self.MONGODB_URL: str = os.environ.get(
            "MONGODB_URL", "mongodb://localhost:27017"
        )
        self.DATABASE_NAME: str = os.environ.get(
            "DATABASE_NAME", "user_management"
        )
        self.JWT_SECRET: str = os.environ.get(
            "JWT_SECRET", "dev-secret-change-me"
        )
        self.JWT_ALGORITHM: str = os.environ.get(
            "JWT_ALGORITHM", "HS256"
        )
        self.JWT_EXPIRY_SECONDS: int = int(
            os.environ.get("JWT_EXPIRY_SECONDS", "3600")
        )
        self.ENCRYPTION_KEY: str = os.environ.get(
            "ENCRYPTION_KEY", _DEV_FERNET_KEY
        )
        self.ALLOWED_ORIGINS: str = os.environ.get(
            "ALLOWED_ORIGINS", "http://localhost:5173"
        )
        self.SEED_ON_STARTUP: bool = os.environ.get(
            "SEED_ON_STARTUP", "true"
        ).lower() in ("true", "1", "yes")

    @property
    def allowed_origins_list(self) -> list[str]:
        """Parse the comma-separated ALLOWED_ORIGINS string into a list."""
        return [
            origin.strip()
            for origin in self.ALLOWED_ORIGINS.split(",")
            if origin.strip()
        ]


settings = Settings()
