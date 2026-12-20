"""Stateless Django + DRF settings for the Araknet late-order risk API.

This service intentionally configures no database and stores no submitted orders.
"""
from __future__ import annotations

import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _bool_env(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _csv_env(name: str, default: list[str]) -> list[str]:
    raw = os.environ.get(name)
    if raw is None or not raw.strip():
        return list(default)
    return [item.strip() for item in raw.split(",") if item.strip()]


def _float_env(name: str, default: float, min_value: float, max_value: float) -> float:
    raw = os.environ.get(name)
    if raw is None or not raw.strip():
        return default
    value = float(raw.strip())
    if not (min_value <= value <= max_value):
        raise ValueError(f"{name} must be between {min_value} and {max_value}.")
    return value


def _int_env(name: str, default: int, min_value: int) -> int:
    raw = os.environ.get(name)
    if raw is None or not raw.strip():
        return default
    value = int(raw.strip())
    if value < min_value:
        raise ValueError(f"{name} must be >= {min_value}.")
    return value


DEBUG = _bool_env("DJANGO_DEBUG", default=False)

# Stateless JSON API (no sessions/CSRF cookies); ephemeral CSPRNG fallback avoids hard-coded secrets.
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "").strip() or secrets.token_urlsafe(50)

ALLOWED_HOSTS = _csv_env(
    "DJANGO_ALLOWED_HOSTS",
    default=["localhost", "127.0.0.1", "testserver", ".run.app"],
)

INSTALLED_APPS = [
    "corsheaders",
    "rest_framework",
    "delay_predictor",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "araknet_ml.urls"
WSGI_APPLICATION = "araknet_ml.wsgi.application"

TEMPLATES: list[dict[str, object]] = []

# Intentionally stateless: no shared database or order persistence.
DATABASES: dict[str, dict[str, object]] = {}

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "araknet-delay-predictor-throttle",
    }
}

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = False
USE_TZ = True

APPEND_SLASH = True

# Strict CORS allowlist: real Araknet site and local development only.
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOW_CREDENTIALS = False
CORS_ALLOWED_ORIGINS = _csv_env(
    "CORS_ALLOWED_ORIGINS",
    default=[
        "https://araknet.tech",
        "https://www.araknet.tech",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
)
CORS_ALLOW_METHODS = ["GET", "POST", "OPTIONS"]
CORS_ALLOW_HEADERS = ["content-type"]

# Request-size protections.
PREDICT_MAX_BODY_BYTES = _int_env("PREDICT_MAX_BODY_BYTES", default=16_384, min_value=512)
DATA_UPLOAD_MAX_MEMORY_SIZE = PREDICT_MAX_BODY_BYTES
FILE_UPLOAD_MAX_MEMORY_SIZE = PREDICT_MAX_BODY_BYTES

# Model configuration (server-side only; never exposed to browser JS).
MODEL_PATH = os.environ.get("MODEL_PATH", "").strip()
MODEL_VERSION = os.environ.get("MODEL_VERSION", "rf-late-order-v1").strip() or "rf-late-order-v1"
PREDICT_REVIEW_THRESHOLD = _float_env("PREDICT_REVIEW_THRESHOLD", default=0.50, min_value=0.0, max_value=1.0)
PREDICT_RATE_LIMIT = os.environ.get("PREDICT_RATE_LIMIT", "30/minute").strip() or "30/minute"
TRUSTED_PROXY_COUNT = _int_env("TRUSTED_PROXY_COUNT", default=1, min_value=0)

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "UNAUTHENTICATED_USER": None,
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_THROTTLE_RATES": {
        "predict_late_risk": PREDICT_RATE_LIMIT,
    },
    "NUM_PROXIES": TRUSTED_PROXY_COUNT,
    "EXCEPTION_HANDLER": "delay_predictor.exceptions.safe_exception_handler",
}

# Security headers.
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "no-referrer"
X_FRAME_OPTIONS = "DENY"

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "concise": {
            "format": "%(asctime)s %(levelname)s %(name)s %(message)s",
        }
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "concise",
        }
    },
    "loggers": {
        "delay_predictor": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        }
    },
}
