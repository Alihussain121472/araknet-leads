"""Safe DRF exception handler that never leaks tracebacks, paths, or internals."""
from __future__ import annotations

import logging
from typing import Any

from django.core.exceptions import RequestDataTooBig
from rest_framework import status
from rest_framework.exceptions import ParseError, Throttled, ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger("delay_predictor")


def safe_exception_handler(exc: Exception, context: dict[str, Any]) -> Response:
    if isinstance(exc, RequestDataTooBig):
        return Response(
            {
                "error": "Request body exceeds the maximum allowed size.",
                "code": "payload_too_large",
            },
            status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
        )

    response = exception_handler(exc, context)
    if response is None:
        logger.error("Unhandled API exception (%s).", type(exc).__name__)
        return Response(
            {
                "error": "Unable to process this request right now.",
                "code": "internal_error",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    if isinstance(exc, ValidationError):
        return Response(
            {
                "error": "Please review the submitted planning fields and correct the highlighted errors.",
                "code": "validation_error",
                "details": response.data,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if isinstance(exc, ParseError):
        return Response(
            {
                "error": "Request body must be valid JSON.",
                "code": "invalid_json",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if isinstance(exc, Throttled):
        return Response(
            {
                "error": "Too many prediction requests. Please wait a moment and try again.",
                "code": "rate_limited",
                "retry_after_seconds": int(exc.wait) if exc.wait is not None else 60,
            },
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )

    detail = response.data.get("detail") if isinstance(response.data, dict) else None
    return Response(
        {
            "error": str(detail) if detail else "Request could not be completed.",
            "code": "request_error",
        },
        status=response.status_code,
    )
