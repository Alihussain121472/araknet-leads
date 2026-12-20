"""DRF API views for garment order shipment-delay risk prediction."""
from __future__ import annotations

import logging
import time

from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .model_service import ModelServiceError, get_health_status, predict_late_risk
from .serializers import PredictLateRiskSerializer

logger = logging.getLogger("delay_predictor")


def _no_store(response: Response) -> Response:
    response["Cache-Control"] = "no-store"
    response["X-Content-Type-Options"] = "nosniff"
    return response


class HealthView(APIView):
    """Readiness endpoint exposing model availability without sensitive paths."""

    authentication_classes: list[object] = []
    permission_classes: list[object] = []
    throttle_classes: list[object] = []

    def get(self, request):
        payload = get_health_status()
        http_status = status.HTTP_200_OK if payload["model_loaded"] else status.HTTP_503_SERVICE_UNAVAILABLE
        return _no_store(Response(payload, status=http_status))


class PredictLateRiskView(APIView):
    """Versioned prediction endpoint: POST /api/v1/predict-late-risk/."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "predict_late_risk"

    def post(self, request):
        max_bytes = int(getattr(settings, "PREDICT_MAX_BODY_BYTES", 16_384))
        raw_content_length = request.META.get("CONTENT_LENGTH")
        if raw_content_length:
            try:
                if int(raw_content_length) > max_bytes:
                    return _no_store(
                        Response(
                            {
                                "error": "Request body exceeds the maximum allowed size.",
                                "code": "payload_too_large",
                            },
                            status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        )
                    )
            except ValueError:
                return _no_store(
                    Response(
                        {
                            "error": "Invalid Content-Length header.",
                            "code": "invalid_request",
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                )

        # Also guard chunked requests without Content-Length.
        if len(request.body) > max_bytes:
            return _no_store(
                Response(
                    {
                        "error": "Request body exceeds the maximum allowed size.",
                        "code": "payload_too_large",
                    },
                    status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                )
            )

        serializer = PredictLateRiskSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        started = time.monotonic()
        try:
            result = predict_late_risk(serializer.validated_data)
        except ModelServiceError as exc:
            logger.warning("Prediction error code=%s status=%s", exc.code, exc.http_status)
            return _no_store(
                Response(
                    {"error": exc.message, "code": exc.code},
                    status=exc.http_status,
                )
            )

        elapsed_ms = int((time.monotonic() - started) * 1000)
        # Never log submitted order values or personal information.
        logger.info("Prediction served status=200 duration_ms=%d", elapsed_ms)
        return _no_store(Response(result, status=status.HTTP_200_OK))
