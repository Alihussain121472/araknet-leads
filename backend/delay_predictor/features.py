"""Feature engineering matching the Colab training notebook (Untitled2.ipynb).

The RandomForest pipeline was fit on a plain 2D NumPy object array with columns
in the exact order NUMERIC_FEATURES + CATEGORICAL_FEATURES and with all pandas
missing values converted to numpy.nan (never pd.NA).
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd

NUMERIC_FEATURES: tuple[str, ...] = (
    "quantity",
    "smv",
    "planned_workers",
    "target_efficiency",
    "planned_sewing_days",
    "planned_lead_time_days",
    "planned_fabric_lead_days",
    "prior_line_dhu",
    "prior_line_absent_pct",
    "is_style_change",
    "po_month",
    "po_week",
)

CATEGORICAL_FEATURES: tuple[str, ...] = (
    "buyer_type",
    "style_type",
    "factory_id",
    "factory_zone",
    "line_id",
)

FEATURE_COLUMNS: tuple[str, ...] = NUMERIC_FEATURES + CATEGORICAL_FEATURES

# Public API accepts planning-time fields only. factory_id is intentionally excluded
# from public input and supplied server-side as PUBLIC_FACTORY_ID ("Unknown").
ALLOWED_INPUT_FIELDS: frozenset[str] = frozenset(
    {
        "po_date",
        "planned_fabric_inhouse",
        "quantity",
        "smv",
        "planned_workers",
        "target_efficiency",
        "planned_sewing_days",
        "planned_lead_time_days",
        "prior_line_dhu",
        "prior_line_absent_pct",
        "is_style_change",
        "buyer_type",
        "style_type",
        "factory_zone",
        "line_id",
    }
)

# Fields that represent post-planning / outcome leakage and must never enter inference.
FORBIDDEN_LEAKAGE_FIELDS: frozenset[str] = frozenset(
    {
        "actual_ship_date",
        "actual_shipment_date",
        "actual_sewing_date",
        "actual_sewing_start",
        "actual_sewing_end",
        "actual_efficiency",
        "actual_workers",
        "actual_fabric_inhouse",
        "delay_days",
        "delay_cause",
        "delay_reason",
        "final_quantity",
        "shipped_quantity",
        "late_flag",
        "is_late",
        "outcome",
    }
)

# Sentinel value for public visitors so OneHotEncoder(handle_unknown="ignore") encodes
# factory_id as unseen rather than imputing a coded training factory (F01-F10).
PUBLIC_FACTORY_ID = "Unknown"

# Sentinel numeric line IDs treated as missing/invalid in the training notebook.
INVALID_LINE_IDS: frozenset[int] = frozenset({0, 999})


@dataclass(frozen=True)
class PreparedOrderFeatures:
    """Model-ready 2D NumPy array plus safe derived metadata for the UI."""

    array: np.ndarray
    planned_fabric_lead_days: int
    po_month: int
    po_week: int
    normalized_buyer_type: str
    normalized_style_type: str
    normalized_factory_zone: str
    normalized_line_id: str
    factory_id: str


def parse_mixed_dates(series: pd.Series) -> pd.Series:
    """Parse ISO (%Y-%m-%d), DD/MM/YYYY, or day-first fallback dates exactly as trained."""
    text = series.astype("string").str.strip()
    result = pd.to_datetime(text, format="%Y-%m-%d", errors="coerce")

    missing = result.isna()
    if missing.any():
        result.loc[missing] = pd.to_datetime(
            text.loc[missing], format="%d/%m/%Y", errors="coerce"
        )

    missing = result.isna()
    if missing.any():
        result.loc[missing] = pd.to_datetime(
            text.loc[missing], dayfirst=True, errors="coerce"
        )

    return result


def parse_single_date(raw_value: Any) -> pd.Timestamp | None:
    """Parse one date string using the exact training-time parser."""
    parsed = parse_mixed_dates(pd.Series([raw_value])).iloc[0]
    if pd.isna(parsed):
        return None
    return parsed


def _normalize_title_category(series: pd.Series) -> pd.Series:
    values = series.astype("string").str.strip().str.lower().str.title()
    return values.astype(object).where(values.notna(), np.nan)


def _normalize_style_type(series: pd.Series) -> pd.Series:
    style = (
        series.astype("string")
        .str.strip()
        .str.lower()
        .str.replace(r"[\s_-]+", "", regex=True)
        .replace({"tshirt": "t-shirt", "jkt": "jacket"})
        .str.title()
    )
    return style.astype(object).where(style.notna(), np.nan)


def _normalize_line_id(series: pd.Series) -> pd.Series:
    line = pd.to_numeric(series, errors="coerce")
    line = line.mask(line.isin(INVALID_LINE_IDS))
    return line.map(
        lambda value: str(int(value)) if pd.notna(value) and float(value).is_integer() else np.nan
    ).astype(object)


def prepare_order_features(order: dict[str, Any]) -> PreparedOrderFeatures:
    """Transform one validated planning-time order dict into the model's exact (1, 17) array.

    Always sets factory_id to PUBLIC_FACTORY_ID ("Unknown") regardless of caller input,
    preserves exact notebook category normalization, and converts every missing value
    to numpy.nan (never pandas pd.NA).
    """
    required_for_prep = (
        "po_date",
        "planned_fabric_inhouse",
        "quantity",
        "smv",
        "planned_workers",
        "target_efficiency",
        "planned_sewing_days",
        "planned_lead_time_days",
        "prior_line_dhu",
        "prior_line_absent_pct",
        "is_style_change",
        "buyer_type",
        "style_type",
        "factory_zone",
    )
    missing_fields = [name for name in required_for_prep if name not in order]
    if missing_fields:
        raise ValueError(f"Missing required planning fields: {missing_fields}")

    row = {
        "po_date": order["po_date"],
        "planned_fabric_inhouse": order["planned_fabric_inhouse"],
        "quantity": order["quantity"],
        "smv": order["smv"],
        "planned_workers": order["planned_workers"],
        "target_efficiency": order["target_efficiency"],
        "planned_sewing_days": order["planned_sewing_days"],
        "planned_lead_time_days": order["planned_lead_time_days"],
        "prior_line_dhu": order["prior_line_dhu"],
        "prior_line_absent_pct": order["prior_line_absent_pct"],
        "is_style_change": order["is_style_change"],
        "buyer_type": order["buyer_type"],
        "style_type": order["style_type"],
        "factory_id": PUBLIC_FACTORY_ID,
        "factory_zone": order["factory_zone"],
        "line_id": order.get("line_id"),
    }

    frame = pd.DataFrame([row])
    frame.columns = frame.columns.str.strip().str.lower()

    frame["po_date"] = parse_mixed_dates(frame["po_date"])
    frame["planned_fabric_inhouse"] = parse_mixed_dates(frame["planned_fabric_inhouse"])
    if frame["po_date"].isna().any() or frame["planned_fabric_inhouse"].isna().any():
        raise ValueError("Invalid planning date(s) supplied.")

    frame["planned_fabric_lead_days"] = (
        frame["planned_fabric_inhouse"] - frame["po_date"]
    ).dt.days
    frame["po_month"] = frame["po_date"].dt.month
    frame["po_week"] = frame["po_date"].dt.isocalendar().week.astype("float64")

    for col in ("buyer_type", "factory_id", "factory_zone"):
        frame[col] = _normalize_title_category(frame[col])
    frame["style_type"] = _normalize_style_type(frame["style_type"])
    frame["line_id"] = _normalize_line_id(frame["line_id"])

    x_df = frame[list(FEATURE_COLUMNS)].copy()
    for col in NUMERIC_FEATURES:
        x_df[col] = pd.to_numeric(x_df[col], errors="coerce").astype("float64")
    for col in CATEGORICAL_FEATURES:
        values = x_df[col].astype(object)
        x_df[col] = values.where(pd.notna(values), np.nan)

    # Plain NumPy object array avoids pandas nullable-NA dtype errors in scikit-learn.
    values = x_df.to_numpy(dtype=object)
    values[pd.isna(values)] = np.nan

    if values.shape != (1, len(FEATURE_COLUMNS)):
        raise ValueError("Prepared feature matrix has an unexpected shape.")

    line_val = x_df["line_id"].iloc[0]
    normalized_line_id = "Unknown" if pd.isna(line_val) else str(line_val)

    return PreparedOrderFeatures(
        array=values,
        planned_fabric_lead_days=int(x_df["planned_fabric_lead_days"].iloc[0]),
        po_month=int(x_df["po_month"].iloc[0]),
        po_week=int(x_df["po_week"].iloc[0]),
        normalized_buyer_type=str(x_df["buyer_type"].iloc[0]),
        normalized_style_type=str(x_df["style_type"].iloc[0]),
        normalized_factory_zone=str(x_df["factory_zone"].iloc[0]),
        normalized_line_id=normalized_line_id,
        factory_id=str(x_df["factory_id"].iloc[0]),
    )
