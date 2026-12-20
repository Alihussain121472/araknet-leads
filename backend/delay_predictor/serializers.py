"""Strict DRF serializer validating planning-time order inputs only."""
from __future__ import annotations

import math
import re
from typing import Any

from rest_framework import serializers

from .features import (
    ALLOWED_INPUT_FIELDS,
    FORBIDDEN_LEAKAGE_FIELDS,
    parse_single_date,
)

_TEXT_PATTERN = re.compile(r"^[A-Za-z0-9 /&(),.'-]+$")
_INTEGER_PATTERN = re.compile(r"^\d{1,6}$")


def _check_finite(value: float, label: str) -> float:
    if not math.isfinite(value):
        raise serializers.ValidationError(f"{label} must be a finite number.")
    return value


class PredictLateRiskSerializer(serializers.Serializer):
    po_date = serializers.CharField(max_length=32)
    planned_fabric_inhouse = serializers.CharField(max_length=32)
    quantity = serializers.FloatField(min_value=1, max_value=10_000_000)
    smv = serializers.FloatField(min_value=0.1, max_value=500)
    planned_workers = serializers.FloatField(min_value=1, max_value=10_000)
    target_efficiency = serializers.FloatField(
        min_value=0.0,
        max_value=1.0,
        error_messages={
            "max_value": "Enter target_efficiency as a decimal between 0 and 1 (for example 0.80 for 80 percent).",
            "min_value": "target_efficiency must be between 0 and 1.",
        },
    )
    planned_sewing_days = serializers.FloatField(min_value=0.5, max_value=365)
    planned_lead_time_days = serializers.FloatField(min_value=1, max_value=730)
    prior_line_dhu = serializers.FloatField(min_value=0.0, max_value=100.0)
    prior_line_absent_pct = serializers.FloatField(
        min_value=0.0,
        max_value=100.0,
        error_messages={
            "max_value": "Enter prior_line_absent_pct on a 0 to 100 percentage scale (for example 8.0 for 8 percent).",
            "min_value": "prior_line_absent_pct must be between 0 and 100.",
        },
    )
    is_style_change = serializers.JSONField()
    buyer_type = serializers.CharField(max_length=50, trim_whitespace=True)
    style_type = serializers.CharField(max_length=50, trim_whitespace=True)
    factory_zone = serializers.CharField(max_length=50, trim_whitespace=True)
    line_id = serializers.JSONField(required=False, allow_null=True, default=None)

    def to_internal_value(self, data: Any) -> dict[str, Any]:
        if not isinstance(data, dict):
            raise serializers.ValidationError("Request body must be a JSON object.")

        normalized_keys = {
            str(key).strip().lower(): key for key in data.keys()
        }

        leakage_hits = sorted(
            key
            for key in normalized_keys
            if key in FORBIDDEN_LEAKAGE_FIELDS or key.startswith("actual_")
        )
        if leakage_hits:
            raise serializers.ValidationError(
                {
                    "non_field_errors": [
                        "Post-planning or outcome fields are not allowed: "
                        + ", ".join(leakage_hits)
                        + "."
                    ]
                }
            )

        if "factory_id" in normalized_keys:
            raise serializers.ValidationError(
                {
                    "factory_id": [
                        "Do not submit factory_id. Public predictions treat every visitor's factory as Unknown."
                    ]
                }
            )

        unknown_fields = sorted(
            key for key in normalized_keys if key not in ALLOWED_INPUT_FIELDS
        )
        if unknown_fields:
            raise serializers.ValidationError(
                {
                    "non_field_errors": [
                        "Unexpected field(s): " + ", ".join(unknown_fields) + "."
                    ]
                }
            )

        canonical_data = {
            str(key).strip().lower(): value for key, value in data.items()
        }
        return super().to_internal_value(canonical_data)

    def validate_po_date(self, value: str) -> str:
        parsed = parse_single_date(value)
        if parsed is None or not (2000 <= parsed.year <= 2100):
            raise serializers.ValidationError(
                "Enter a valid PO date (YYYY-MM-DD or DD/MM/YYYY) between 2000 and 2100."
            )
        return value.strip()

    def validate_planned_fabric_inhouse(self, value: str) -> str:
        parsed = parse_single_date(value)
        if parsed is None or not (2000 <= parsed.year <= 2100):
            raise serializers.ValidationError(
                "Enter a valid planned fabric in-house date (YYYY-MM-DD or DD/MM/YYYY) between 2000 and 2100."
            )
        return value.strip()

    def validate_quantity(self, value: float) -> float:
        return _check_finite(value, "quantity")

    def validate_smv(self, value: float) -> float:
        return _check_finite(value, "smv")

    def validate_planned_workers(self, value: float) -> float:
        return _check_finite(value, "planned_workers")

    def validate_target_efficiency(self, value: float) -> float:
        return _check_finite(value, "target_efficiency")

    def validate_planned_sewing_days(self, value: float) -> float:
        return _check_finite(value, "planned_sewing_days")

    def validate_planned_lead_time_days(self, value: float) -> float:
        return _check_finite(value, "planned_lead_time_days")

    def validate_prior_line_dhu(self, value: float) -> float:
        return _check_finite(value, "prior_line_dhu")

    def validate_prior_line_absent_pct(self, value: float) -> float:
        return _check_finite(value, "prior_line_absent_pct")

    def validate_is_style_change(self, value: Any) -> int:
        if isinstance(value, bool):
            return 1 if value else 0
        if isinstance(value, int) and value in (0, 1):
            return value
        if isinstance(value, float) and value in (0.0, 1.0):
            return int(value)
        if isinstance(value, str) and value.strip() in ("0", "1"):
            return int(value.strip())
        raise serializers.ValidationError(
            "is_style_change must be 0 (no style change) or 1 (style change)."
        )

    def _validate_category(self, value: str, field_name: str) -> str:
        cleaned = value.strip()
        if not cleaned or not _TEXT_PATTERN.match(cleaned):
            raise serializers.ValidationError(
                f"Enter a valid {field_name} using letters, numbers, spaces, or basic punctuation."
            )
        return cleaned

    def validate_buyer_type(self, value: str) -> str:
        return self._validate_category(value, "buyer_type")

    def validate_style_type(self, value: str) -> str:
        return self._validate_category(value, "style_type")

    def validate_factory_zone(self, value: str) -> str:
        return self._validate_category(value, "factory_zone")

    def validate_line_id(self, value: Any) -> str | None:
        if value is None:
            return None
        if isinstance(value, bool):
            raise serializers.ValidationError(
                "line_id must be blank, 'Unknown', or a non-negative integer."
            )
        if isinstance(value, int):
            if 0 <= value <= 999_999:
                return str(value)
            raise serializers.ValidationError("line_id must be between 0 and 999999.")
        if isinstance(value, float):
            if math.isfinite(value) and value.is_integer() and 0 <= value <= 999_999:
                return str(int(value))
            raise serializers.ValidationError(
                "line_id must be blank, 'Unknown', or a whole number."
            )
        if isinstance(value, str):
            cleaned = value.strip()
            if cleaned == "" or cleaned.lower() == "unknown":
                return None
            if _INTEGER_PATTERN.match(cleaned):
                return str(int(cleaned))
        raise serializers.ValidationError(
            "line_id must be blank, 'Unknown', or a whole number between 0 and 999999."
        )

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        po_date = parse_single_date(attrs["po_date"])
        fabric_date = parse_single_date(attrs["planned_fabric_inhouse"])
        if po_date is not None and fabric_date is not None:
            lead_days = int((fabric_date - po_date).days)
            if lead_days < -365 or lead_days > 730:
                raise serializers.ValidationError(
                    {
                        "planned_fabric_inhouse": [
                            "Planned fabric in-house date must be within -365 to 730 days of the PO date."
                        ]
                    }
                )
        return attrs
