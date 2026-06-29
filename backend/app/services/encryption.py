"""Encryption and PII-masking utilities.

Provides AES-symmetric encryption via Fernet and helpers for masking
Aadhaar / PAN numbers before they reach the API response layer.
"""

import logging
import re

from cryptography.fernet import Fernet, InvalidToken

from app.config import settings

logger = logging.getLogger(__name__)


class EncryptionService:
    """Thin wrapper around :class:`cryptography.fernet.Fernet`.

    All methods are synchronous — Fernet operations are CPU-bound but
    fast enough that a threadpool offload is unnecessary.
    """

    def __init__(self) -> None:
        key = settings.ENCRYPTION_KEY
        if isinstance(key, str):
            key = key.encode("utf-8")
        self._fernet = Fernet(key)

    # ------------------------------------------------------------------
    # Encrypt / decrypt
    # ------------------------------------------------------------------

    def encrypt(self, plaintext: str) -> str:
        """Encrypt *plaintext* and return a URL-safe base64 string."""
        token = self._fernet.encrypt(plaintext.encode("utf-8"))
        return token.decode("utf-8")

    def decrypt(self, ciphertext: str) -> str:
        """Decrypt a Fernet token back to the original plaintext.

        Raises ``cryptography.fernet.InvalidToken`` on tampered or
        expired tokens.
        """
        try:
            plaintext_bytes = self._fernet.decrypt(ciphertext.encode("utf-8"))
            return plaintext_bytes.decode("utf-8")
        except InvalidToken:
            logger.error("Decryption failed — invalid or tampered token")
            raise

    # ------------------------------------------------------------------
    # PII masking helpers
    # ------------------------------------------------------------------

    @staticmethod
    def mask_aadhaar(number: str) -> str:
        """Return ``'****-****-XXXX'`` where *XXXX* are the last 4 digits."""
        digits = re.sub(r"\D", "", number)
        last4 = digits[-4:] if len(digits) >= 4 else digits
        return f"****-****-{last4}"

    @staticmethod
    def mask_pan(number: str) -> str:
        """Return ``'******XXXX'`` where *XXXX* are the last 4 characters."""
        last4 = number[-4:] if len(number) >= 4 else number
        return f"******{last4}"

    @staticmethod
    def get_last4(number: str) -> str:
        """Return the last 4 characters of *number* for searchable storage."""
        return number[-4:] if len(number) >= 4 else number


# Module-level singleton for convenience
encryption_service = EncryptionService()
