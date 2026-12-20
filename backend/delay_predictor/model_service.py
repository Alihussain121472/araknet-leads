"""Thread-safe singleton loader and inference service for late_order_model.joblib."""
from __future__ import annotations

import logging
import math
import threading
from pathlib import Path
from typing import Any

import joblib
from django.conf import settings

from .features import FEATURE_COLUMNS, prepare_order_features

logger = logging.getLogger("delay_predictor")

ADVISORY_DISCLAIMER = (
    "Advisory decision support only: this uncalibrated model score estimates "
    "shipment-delay risk from planning-time inputs. It is not a calibrated real-world "
    "probability and is not a guarantee of an order's outcome. "
    "It does not recommend fabric or trim order quantities, model factory cash flow, "
    "or act as a cash-aware replenishment or PPO policy. Because training used coded "
    "factory IDs, public requests treat your factory as Unknown; prediction quality "
    "at a new factory has not been validated."
)


class ModelServiceError(Exception):
    """Safe, caller-facing error without filesystem paths or internals."""

    def __init__(self, message: str, code: str, http_status: int) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.http_status = http_status


_lock = threading.Lock()
_cached_model: Any | None = None
_cached_path: str | None = None
_cached_error: tuple[str, str] | None = None  # (code, safe_message)


def reset_model_cache() -> None:
    """Clear the cached artifact (intended for unit tests and explicit reloads)."""
    global _cached_model, _cached_path, _cached_error
    with _lock:
        _cached_model = None
        _cached_path = None
        _cached_error = None


def _configured_model_path() -> str:
    return str(getattr(settings, "MODEL_PATH", "") or "").strip()


def _configured_review_threshold() -> float:
    return float(getattr(settings, "PREDICT_REVIEW_THRESHOLD", 0.50))


def _configured_model_version() -> str:
    return str(getattr(settings, "MODEL_VERSION", "rf-late-order-v1") or "rf-late-order-v1")


def _load_model_locked(model_path: str) -> Any:
    global _cached_model, _cached_path, _cached_error

    if not model_path:
        _cached_model = None
        _cached_path = ""
        _cached_error = (
            "model_not_configured",
            "Prediction model is not configured on the server. Set the MODEL_PATH environment variable to the private late_order_model.joblib artifact.",
        )
        raise ModelServiceError(_cached_error[1], _cached_error[0], 503)

    path_obj = Path(model_path)
    if not path_obj.is_file():
        logger.error("Configured MODEL_PATH artifact does not exist or is not a file.")
        _cached_model = None
        _cached_path = model_path
        _cached_error = (
            "model_file_missing",
            "Prediction model artifact is unavailable on the server. Verify MODEL_PATH points to late_order_model.joblib.",
        )
        raise ModelServiceError(_cached_error[1], _cached_error[0], 503)

    try:
        model = joblib.load(path_obj)
    except Exception as exc:
        logger.error("Failed to load model artifact (%s).", type(exc).__name__)
        _cached_model = None
        _cached_path = model_path
        _cached_error = (
            "model_load_failed",
            "Prediction model artifact could not be loaded. Confirm Python, scikit-learn, numpy, and joblib versions match the Colab training environment.",
        )
        raise ModelServiceError(_cached_error[1], _cached_error[0], 503) from exc

    if not callable(getattr(model, "predict_proba", None)):
        logger.error("Loaded model artifact does not expose predict_proba().")
        _cached_model = None
        _cached_path = model_path
        _cached_error = (
            "model_invalid_artifact",
            "Loaded model artifact is incompatible with this prediction service.",
        )
        raise ModelServiceError(_cached_error[1], _cached_error[0], 503)

    expected_features = getattr(model, "n_features_in_", None)
    if expected_features is not None and int(expected_features) != len(FEATURE_COLUMNS):
        logger.error(
            "Loaded model expects %s features; service prepares %s.",
            expected_features,
            len(FEATURE_COLUMNS),
        )
        _cached_model = None
        _cached_path = model_path
        _cached_error = (
            "model_schema_mismatch",
            "Loaded model artifact does not match the expected 17-column planning schema.",
        )
        raise ModelServiceError(_cached_error[1], _cached_error[0], 503)

    _cached_model = model
    _cached_path = model_path
    _cached_error = None
    logger.info("Loaded late-order prediction model artifact successfully.")
    return model


def get_model() -> Any:
    """Return the singleton loaded scikit-learn pipeline, loading once per MODEL_PATH."""
    model_path = _configured_model_path()
    with _lock:
        if _cached_path == model_path and _cached_model is not None:
            return _cached_model
        if _cached_path == model_path and _cached_error is not None:
            raise ModelServiceError(_cached_error[1], _cached_error[0], 503)
        return _load_model_locked(model_path)


def get_health_status() -> dict[str, Any]:
    """Return safe readiness status without revealing filesystem paths or secrets."""
    model_path = _configured_model_path()
    model_loaded = False
    status_code = "degraded"
    reason: str | None = None

    with _lock:
        if _cached_path == model_path and _cached_model is not None:
            model_loaded = True
            status_code = "ok"
        elif not model_path:
            reason = "model_not_configured"
        elif _cached_path == model_path and _cached_error is not None:
            reason = _cached_error[0]
        else:
            # Avoid triggering heavy unpickling on casual health probes if unconfigured,
            # or report file readiness without exposing path details.
            reason = "model_file_missing" if not Path(model_path).is_file() else "model_pending_load"

    payload: dict[str, Any] = {
        "status": status_code,
        "model_loaded": model_loaded,
        "model_version": _configured_model_version(),
        "review_threshold": _configured_review_threshold(),
    }
    if reason:
        payload["reason"] = reason
    return payload


def predict_late_risk(validated_order: dict[str, Any]) -> dict[str, Any]:
    """Prepare exact planning-time features and run real model inference."""
    model = get_model()
    prepared = prepare_order_features(validated_order)

    try:
        probabilities = model.predict_proba(prepared.array)
        if probabilities.ndim != 2 or probabilities.shape[0] < 1 or probabilities.shape[1] < 2:
            raise ValueError("Unexpected probability output shape.")
        late_probability = float(probabilities[0, 1])
    except Exception as exc:
        logger.error("Model inference failed (%s).", type(exc).__name__)
        raise ModelServiceError(
            "The prediction service could not score this order right now.",
            "inference_failed",
            500,
        ) from exc

    if not math.isfinite(late_probability) or not (0.0 <= late_probability <= 1.0):
        logger.error("Model returned an out-of-range probability value.")
        raise ModelServiceError(
            "The prediction service returned an invalid probability value.",
            "inference_failed",
            500,
        )

    threshold = _configured_review_threshold()
    flagged = late_probability >= threshold
    risk_label = (
        "Higher estimated risk — review suggested"
        if flagged
        else "Lower estimated risk"
    )

    return {
        "late_probability": round(late_probability, 4),
        "late_percent": round(late_probability * 100.0, 1),
        "risk_label": risk_label,
        "flagged_for_review": flagged,
        "review_threshold": threshold,
        "review_threshold_note": (
            "Configurable review cutoff (default 0.50). This is NOT a scientifically "
            "validated threshold; adjust only after evaluating precision/recall on your own validation data."
        ),
        "model_version": _configured_model_version(),
        "factory_id_mode": "unknown_unseen",
        "derived_features": {
            "planned_fabric_lead_days": prepared.planned_fabric_lead_days,
            "po_month": prepared.po_month,
            "po_week": prepared.po_week,
        },
        "normalized_inputs": {
            "buyer_type": prepared.normalized_buyer_type,
            "style_type": prepared.normalized_style_type,
            "factory_zone": prepared.normalized_factory_zone,
            "line_id": prepared.normalized_line_id,
            "factory_id": prepared.factory_id,
        },
        "disclaimer": ADVISORY_DISCLAIMER,
    }
