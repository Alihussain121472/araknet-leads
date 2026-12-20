"""Django app configuration for delay_predictor."""
from __future__ import annotations

import logging

from django.apps import AppConfig

logger = logging.getLogger("delay_predictor")


class DelayPredictorConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "delay_predictor"

    def ready(self) -> None:
        # Log configuration readiness at startup without exposing filesystem paths
        # or crashing management commands/tests when the artifact is absent.
        from django.conf import settings

        if not getattr(settings, "MODEL_PATH", ""):
            logger.warning(
                "MODEL_PATH is not configured; prediction requests will return HTTP 503."
            )
