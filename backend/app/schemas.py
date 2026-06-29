"""Pydantic v2 request/response schemas — single source of truth for the API contract."""

import re
from datetime import datetime
from typing import Annotated, Optional

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator


# ---------------------------------------------------------------------------
# MongoDB ObjectId coercion helper
# ---------------------------------------------------------------------------

PyObjectId = Annotated[str, BeforeValidator(str)]


class MongoModel(BaseModel):
    """Base model for MongoDB document-backed responses.

    Reads ``_id`` from the raw document via ``validation_alias`` and emits
    ``id`` in the JSON response via ``serialization_alias``.
    """

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    id: Optional[PyObjectId] = Field(
        default=None, validation_alias="_id", serialization_alias="id"
    )


# ---------------------------------------------------------------------------
# Auth schemas
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    """POST /api/v1/auth/login — request body."""

    username: str
    password: str


class LoginUserInfo(BaseModel):
    """Nested user object inside LoginResponse."""

    id: str
    username: str
    role: str


class LoginResponse(BaseModel):
    """POST /api/v1/auth/login — success response."""

    token: str
    expires_in: int
    user: LoginUserInfo


# ---------------------------------------------------------------------------
# Shared validators
# ---------------------------------------------------------------------------

_PASSWORD_PATTERN_UPPER = re.compile(r"[A-Z]")
_PASSWORD_PATTERN_LOWER = re.compile(r"[a-z]")
_PASSWORD_PATTERN_DIGIT = re.compile(r"[0-9]")
_PASSWORD_PATTERN_SPECIAL = re.compile(r"[^A-Za-z0-9]")
_AADHAAR_PATTERN = re.compile(r"^\d{12}$")
_PAN_PATTERN = re.compile(r"^[A-Z]{5}[0-9]{4}[A-Z]$")


def _validate_password_strength(value: str) -> str:
    """Enforce password-strength rules: ≥8 chars, upper, lower, digit, special."""
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters")
    if not _PASSWORD_PATTERN_UPPER.search(value):
        raise ValueError("Password must contain at least one uppercase letter")
    if not _PASSWORD_PATTERN_LOWER.search(value):
        raise ValueError("Password must contain at least one lowercase letter")
    if not _PASSWORD_PATTERN_DIGIT.search(value):
        raise ValueError("Password must contain at least one digit")
    if not _PASSWORD_PATTERN_SPECIAL.search(value):
        raise ValueError("Password must contain at least one special character")
    return value


def _validate_aadhaar(value: str | None) -> str | None:
    """Aadhaar must be exactly 12 digits when provided."""
    if value is not None and not _AADHAAR_PATTERN.match(value):
        raise ValueError("Aadhaar number must be exactly 12 digits")
    return value


def _validate_pan(value: str | None) -> str | None:
    """PAN must match [A-Z]{5}[0-9]{4}[A-Z] when provided."""
    if value is not None and not _PAN_PATTERN.match(value):
        raise ValueError("PAN number must match format: ABCDE1234F")
    return value


# ---------------------------------------------------------------------------
# User schemas
# ---------------------------------------------------------------------------

class UserCreate(BaseModel):
    """POST /api/v1/users — request body (admin creates a user)."""

    username: str = Field(..., min_length=3)
    password: str
    address: str | None = None
    city: str
    country: str
    aadhaar_number: str | None = None
    pan_number: str | None = None
    education: str | None = None
    role: str = Field(default="User")

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        return _validate_password_strength(v)

    @field_validator("aadhaar_number")
    @classmethod
    def aadhaar_format(cls, v: str | None) -> str | None:
        return _validate_aadhaar(v)

    @field_validator("pan_number")
    @classmethod
    def pan_format(cls, v: str | None) -> str | None:
        return _validate_pan(v)

    @field_validator("role")
    @classmethod
    def role_must_be_valid(cls, v: str) -> str:
        if v not in ("Admin", "User"):
            raise ValueError("Role must be 'Admin' or 'User'")
        return v


class UserUpdate(BaseModel):
    """PUT /api/v1/users/{id} — request body (all fields optional)."""

    username: str | None = Field(default=None, min_length=3)
    address: str | None = None
    city: str | None = None
    country: str | None = None
    aadhaar_number: str | None = None
    pan_number: str | None = None
    education: str | None = None
    is_active: bool | None = None
    role: str | None = None

    @field_validator("aadhaar_number")
    @classmethod
    def aadhaar_format(cls, v: str | None) -> str | None:
        return _validate_aadhaar(v)

    @field_validator("pan_number")
    @classmethod
    def pan_format(cls, v: str | None) -> str | None:
        return _validate_pan(v)

    @field_validator("role")
    @classmethod
    def role_must_be_valid(cls, v: str | None) -> str | None:
        if v is not None and v not in ("Admin", "User"):
            raise ValueError("Role must be 'Admin' or 'User'")
        return v


class UserResponse(MongoModel):
    """Shared user response shape — returned by all user/profile endpoints."""

    username: str
    address: str | None = None
    city: str | None = None
    country: str | None = None
    aadhaar_number: str | None = None
    pan_number: str | None = None
    education: str | None = None
    is_active: bool
    role: str
    created_at: datetime
    updated_at: datetime

    @field_validator("aadhaar_number", mode="before")
    @classmethod
    def mask_aadhaar(cls, v: str | None) -> str | None:
        """Mask aadhaar: show only last 4 digits → ****-****-1234."""
        if v is None:
            return None
        raw = re.sub(r"\D", "", str(v))
        if len(raw) >= 4:
            return f"****-****-{raw[-4:]}"
        return v

    @field_validator("pan_number", mode="before")
    @classmethod
    def mask_pan(cls, v: str | None) -> str | None:
        """Mask PAN: show only last 4 characters → ******1234."""
        if v is None:
            return None
        s = str(v)
        if len(s) >= 4:
            return f"******{s[-4:]}"
        return v


class UserListResponse(BaseModel):
    """GET /api/v1/users — paginated list response."""

    items: list[UserResponse]
    total: int
    page: int
    page_size: int


# ---------------------------------------------------------------------------
# Profile schemas
# ---------------------------------------------------------------------------

class ProfileUpdate(BaseModel):
    """PUT /api/v1/profile — request body (limited self-update fields)."""

    address: str | None = None
    city: str | None = None
    country: str | None = None
    education: str | None = None


class PasswordChange(BaseModel):
    """PUT /api/v1/profile/password — request body."""

    old_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def new_password_strength(cls, v: str) -> str:
        return _validate_password_strength(v)


# ---------------------------------------------------------------------------
# Audit log schemas
# ---------------------------------------------------------------------------

class AuditLogResponse(MongoModel):
    """Single audit-log entry."""

    user_id: PyObjectId | None = None
    action: str
    status: str
    timestamp: datetime
    details: str | None = None


class AuditLogListResponse(BaseModel):
    """GET /api/v1/audit-logs — paginated list response."""

    items: list[AuditLogResponse]
    total: int
    page: int
    page_size: int


# ---------------------------------------------------------------------------
# Generic response schemas
# ---------------------------------------------------------------------------

class ErrorResponse(BaseModel):
    """General error response (400 / 401 / 403 / 404 / 500)."""

    error: str


class ValidationErrorResponse(BaseModel):
    """Validation error response (422) with per-field messages."""

    error: str
    fields: dict[str, str]


class MessageResponse(BaseModel):
    """Generic success message response."""

    message: str
