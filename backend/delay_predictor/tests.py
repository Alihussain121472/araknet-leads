"""Focused tests for feature preparation, API validation, security, and model loading."""
from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path
from unittest import mock, skipUnless

import joblib
import numpy as np
import pandas as pd
from django.core.cache import cache
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIClient
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from .features import (
    CATEGORICAL_FEATURES,
    FEATURE_COLUMNS,
    NUMERIC_FEATURES,
    PUBLIC_FACTORY_ID,
    prepare_order_features,
)
from .model_service import reset_model_cache


def _sample_payload(**overrides):
    base = {
        "po_date": "2025-07-15",
        "planned_fabric_inhouse": "2025-08-01",
        "quantity": 8500,
        "smv": 12.5,
        "planned_workers": 45,
        "target_efficiency": 0.80,
        "planned_sewing_days": 12,
        "planned_lead_time_days": 42,
        "prior_line_dhu": 3.5,
        "prior_line_absent_pct": 8.0,
        "is_style_change": 0,
        "buyer_type": "Export",
        "style_type": "T-shirt",
        "factory_zone": "EPZ",
        "line_id": 104,
    }
    base.update(overrides)
    return base


def _build_synthetic_pipeline_file(directory: str) -> str:
    """Create a tiny temp pipeline matching Untitled2.ipynb's exact structure."""
    rng = np.random.default_rng(7)
    rows = []
    for i in range(40):
        rows.append(
            [
                float(rng.integers(1000, 15000)),
                float(rng.uniform(5.0, 25.0)),
                float(rng.integers(20, 80)),
                float(rng.uniform(0.45, 0.90)),
                float(rng.integers(4, 25)),
                float(rng.integers(20, 75)),
                float(rng.integers(5, 35)),
                float(rng.uniform(0.5, 8.0)),
                float(rng.uniform(1.0, 15.0)),
                float(i % 2),
                float((i % 12) + 1),
                float((i % 52) + 1),
                "Export" if i % 2 == 0 else "Local",
                "T-Shirt" if i % 3 == 0 else "Jacket",
                f"F0{(i % 3) + 1}",
                "Epz" if i % 2 == 0 else "Non-Epz",
                "104" if i % 2 == 0 else "201",
            ]
        )
    X = np.array(rows, dtype=object)
    y = np.array([i % 2 for i in range(40)], dtype=np.int64)

    numeric_idx = list(range(len(NUMERIC_FEATURES)))
    cat_idx = list(range(len(NUMERIC_FEATURES), len(FEATURE_COLUMNS)))
    preprocessor = ColumnTransformer(
        [
            ("numeric", SimpleImputer(strategy="median"), numeric_idx),
            (
                "categorical",
                Pipeline(
                    [
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        ("onehot", OneHotEncoder(handle_unknown="ignore")),
                    ]
                ),
                cat_idx,
            ),
        ]
    )
    model = Pipeline(
        [
            ("preprocessor", preprocessor),
            (
                "classifier",
                RandomForestClassifier(
                    n_estimators=10,
                    min_samples_leaf=2,
                    class_weight="balanced_subsample",
                    random_state=42,
                ),
            ),
        ]
    )
    model.fit(X, y)
    path = str(Path(directory) / "synthetic_test_model.joblib")
    joblib.dump(model, path)
    return path


class FeaturePreparationTests(SimpleTestCase):
    def test_exact_column_order_and_derived_dates(self):
        prepared = prepare_order_features(_sample_payload())
        self.assertEqual(
            FEATURE_COLUMNS,
            (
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
                "buyer_type",
                "style_type",
                "factory_id",
                "factory_zone",
                "line_id",
            ),
        )
        self.assertEqual(prepared.array.shape, (1, 17))
        self.assertEqual(prepared.array.dtype, object)
        # No pandas pd.NA anywhere inside the prepared array.
        for val in prepared.array[0]:
            self.assertIsNot(val, pd.NA)

        row = prepared.array[0]
        self.assertEqual(row[0], 8500.0)
        self.assertEqual(row[1], 12.5)
        self.assertEqual(row[2], 45.0)
        self.assertEqual(row[3], 0.80)
        self.assertEqual(row[4], 12.0)
        self.assertEqual(row[5], 42.0)
        # 2025-08-01 minus 2025-07-15 = 17 days; ISO week of 2025-07-15 = 29
        self.assertEqual(row[6], 17.0)
        self.assertEqual(row[7], 3.5)
        self.assertEqual(row[8], 8.0)
        self.assertEqual(row[9], 0.0)
        self.assertEqual(row[10], 7.0)
        self.assertEqual(row[11], 29.0)
        # Category normalization matches Untitled2.ipynb verbatim.
        self.assertEqual(row[12], "Export")
        self.assertEqual(row[13], "T-Shirt")
        self.assertEqual(row[14], PUBLIC_FACTORY_ID)
        self.assertEqual(row[15], "Epz")
        self.assertEqual(row[16], "104")

    def test_mixed_date_format_and_iso_week_boundary(self):
        # 29/12/2025 is Monday of ISO week 1 of 2026.
        prepared = prepare_order_features(
            _sample_payload(po_date="29/12/2025", planned_fabric_inhouse="05/01/2026")
        )
        self.assertEqual(prepared.planned_fabric_lead_days, 7)
        self.assertEqual(prepared.po_month, 12)
        self.assertEqual(prepared.po_week, 1)

    def test_category_normalization_variants(self):
        prepared_tshirt = prepare_order_features(
            _sample_payload(buyer_type="EXPORT", style_type="t shirt", factory_zone="epz")
        )
        self.assertEqual(prepared_tshirt.normalized_buyer_type, "Export")
        self.assertEqual(prepared_tshirt.normalized_style_type, "T-Shirt")
        self.assertEqual(prepared_tshirt.normalized_factory_zone, "Epz")

        prepared_jacket = prepare_order_features(_sample_payload(style_type="jkt"))
        self.assertEqual(prepared_jacket.normalized_style_type, "Jacket")

    def test_line_id_invalid_and_unknown_values_become_numpy_nan(self):
        for raw_line in (None, "", "Unknown", 0, "0", 999, "999"):
            prepared = prepare_order_features(_sample_payload(line_id=raw_line))
            line_value = prepared.array[0, 16]
            self.assertTrue(isinstance(line_value, float) and np.isnan(line_value))
            self.assertEqual(prepared.normalized_line_id, "Unknown")

        unseen = prepare_order_features(_sample_payload(line_id=8888))
        self.assertEqual(unseen.array[0, 16], "8888")
        self.assertEqual(unseen.normalized_line_id, "8888")

    def test_factory_id_cannot_be_overridden_in_feature_prep(self):
        prepared = prepare_order_features(_sample_payload(factory_id="F03"))
        self.assertEqual(prepared.array[0, 14], "Unknown")
        self.assertEqual(prepared.factory_id, "Unknown")


class PredictLateRiskAPITests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        reset_model_cache()
        self.client = APIClient()

    def tearDown(self):
        cache.clear()
        reset_model_cache()

    @override_settings(MODEL_PATH="")
    def test_missing_model_env_returns_safe_503(self):
        res = self.client.post(
            "/api/v1/predict-late-risk/",
            _sample_payload(),
            format="json",
        )
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.json()["code"], "model_not_configured")
        self.assertNotIn("late_probability", res.json())
        self.assertEqual(res["Cache-Control"], "no-store")

        health = self.client.get("/api/v1/health/")
        self.assertEqual(health.status_code, 503)
        self.assertFalse(health.json()["model_loaded"])
        self.assertNotIn("MODEL_PATH", json.dumps(health.json()))

    def test_missing_model_file_does_not_leak_filesystem_path(self):
        secret_path = "/very/secret/server/path/late_order_model.joblib"
        with override_settings(MODEL_PATH=secret_path):
            res = self.client.post(
                "/api/v1/predict-late-risk/",
                _sample_payload(),
                format="json",
            )
            self.assertEqual(res.status_code, 503)
            self.assertEqual(res.json()["code"], "model_file_missing")
            self.assertNotIn("/very/secret", res.content.decode())

    def test_corrupt_model_file_returns_safe_503(self):
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "late_order_model.joblib"
            bad.write_bytes(b"not a valid joblib pickle")
            with override_settings(MODEL_PATH=str(bad)):
                res = self.client.post(
                    "/api/v1/predict-late-risk/",
                    _sample_payload(),
                    format="json",
                )
                self.assertEqual(res.status_code, 503)
                self.assertEqual(res.json()["code"], "model_load_failed")
                self.assertNotIn(tmp, res.content.decode())

    def test_rejects_post_planning_leakage_and_factory_id(self):
        for field, value in (
            ("actual_ship_date", "2025-09-01"),
            ("actual_sewing_date", "2025-08-10"),
            ("actual_efficiency", 0.72),
            ("delay_days", 4),
            ("delay_cause", "Fabric delay"),
            ("final_quantity", 8400),
            ("late_flag", 1),
            ("factory_id", "F03"),
        ):
            payload = _sample_payload()
            payload[field] = value
            res = self.client.post("/api/v1/predict-late-risk/", payload, format="json")
            self.assertEqual(res.status_code, 400, f"Expected 400 for {field}")
            self.assertEqual(res.json()["code"], "validation_error")

    def test_rejects_invalid_numeric_ranges_and_dates(self):
        invalid_cases = [
            {"quantity": 0},
            {"target_efficiency": 1.2},
            {"prior_line_absent_pct": 120},
            {"prior_line_dhu": -1},
            {"is_style_change": 2},
            {"po_date": "not-a-date"},
            {"planned_fabric_inhouse": "2030-01-01"},
            {"line_id": -5},
            {"line_id": 104.5},
        ]
        for patch in invalid_cases:
            res = self.client.post(
                "/api/v1/predict-late-risk/",
                _sample_payload(**patch),
                format="json",
            )
            self.assertEqual(res.status_code, 400, f"Expected 400 for {patch}")

    @override_settings(PREDICT_MAX_BODY_BYTES=512)
    def test_rejects_oversized_payload(self):
        payload = _sample_payload(buyer_type="A" * 600)
        res = self.client.post("/api/v1/predict-late-risk/", payload, format="json")
        self.assertEqual(res.status_code, 413)
        self.assertEqual(res.json()["code"], "payload_too_large")

    def test_end_to_end_synthetic_pipeline_singleton_and_no_payload_logging(self):
        with tempfile.TemporaryDirectory() as tmp:
            model_path = _build_synthetic_pipeline_file(tmp)
            with override_settings(
                MODEL_PATH=model_path,
                MODEL_VERSION="test-rf-v1",
                PREDICT_REVIEW_THRESHOLD=0.45,
            ):
                with mock.patch(
                    "delay_predictor.model_service.joblib.load", wraps=joblib.load
                ) as spy:
                    with self.assertLogs("delay_predictor", level="INFO") as logs:
                        res1 = self.client.post(
                            "/api/v1/predict-late-risk/",
                            _sample_payload(quantity=98765, line_id="Unknown"),
                            format="json",
                        )
                        res2 = self.client.post(
                            "/api/v1/predict-late-risk/",
                            _sample_payload(line_id=9999),
                            format="json",
                        )

                    # Model loaded once and reused on subsequent requests.
                    self.assertEqual(spy.call_count, 1)

                self.assertEqual(res1.status_code, 200)
                self.assertEqual(res2.status_code, 200)
                body = res1.json()
                self.assertTrue(0.0 <= body["late_probability"] <= 1.0)
                self.assertAlmostEqual(
                    body["late_percent"], round(body["late_probability"] * 100, 1), places=1
                )
                self.assertEqual(body["model_version"], "test-rf-v1")
                self.assertEqual(body["review_threshold"], 0.45)
                self.assertEqual(body["factory_id_mode"], "unknown_unseen")
                self.assertEqual(body["normalized_inputs"]["factory_id"], "Unknown")
                self.assertEqual(body["normalized_inputs"]["line_id"], "Unknown")
                self.assertEqual(body["derived_features"]["planned_fabric_lead_days"], 17)
                self.assertIn("not a guarantee", body["disclaimer"].lower())
                self.assertIn("not a calibrated real-world probability", body["disclaimer"].lower())
                self.assertIn("not been validated", body["disclaimer"].lower())
                self.assertEqual(res1["Cache-Control"], "no-store")
                self.assertEqual(res2.json()["normalized_inputs"]["line_id"], "9999")

                # Verify no submitted order values appeared in application logs.
                joined_logs = "\n".join(logs.output)
                self.assertNotIn("98765", joined_logs)
                self.assertNotIn("2025-07-15", joined_logs)
                self.assertNotIn("Export", joined_logs)

                # Health check reports loaded without exposing filesystem path.
                health = self.client.get("/api/v1/health/")
                self.assertEqual(health.status_code, 200)
                self.assertTrue(health.json()["model_loaded"])
                self.assertNotIn(tmp, health.content.decode())

    def test_cors_allows_only_configured_origins(self):
        with override_settings(
            MODEL_PATH="",
            CORS_ALLOWED_ORIGINS=["https://araknet.tech", "http://localhost:3000"],
        ):
            allowed = self.client.options(
                "/api/v1/predict-late-risk/",
                HTTP_ORIGIN="https://araknet.tech",
                HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
            )
            self.assertEqual(
                allowed.headers.get("Access-Control-Allow-Origin"),
                "https://araknet.tech",
            )

            blocked = self.client.options(
                "/api/v1/predict-late-risk/",
                HTTP_ORIGIN="https://evil.example",
                HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
            )
            self.assertIsNone(blocked.headers.get("Access-Control-Allow-Origin"))

    def test_rate_limiting_returns_429(self):
        with override_settings(MODEL_PATH=""):
            with mock.patch(
                "rest_framework.throttling.ScopedRateThrottle.get_rate",
                return_value="2/minute",
            ):
                r1 = self.client.post("/api/v1/predict-late-risk/", _sample_payload(), format="json")
                r2 = self.client.post("/api/v1/predict-late-risk/", _sample_payload(), format="json")
                r3 = self.client.post("/api/v1/predict-late-risk/", _sample_payload(), format="json")
                self.assertEqual(r1.status_code, 503)
                self.assertEqual(r2.status_code, 503)
                self.assertEqual(r3.status_code, 429)
                self.assertEqual(r3.json()["code"], "rate_limited")

    @skipUnless(
        bool(os.environ.get("REAL_MODEL_PATH")) and Path(os.environ.get("REAL_MODEL_PATH", "")).is_file(),
        "Set REAL_MODEL_PATH to the Colab-downloaded late_order_model.joblib to run real-artifact inference test.",
    )
    def test_real_artifact_inference(self):
        with override_settings(MODEL_PATH=os.environ["REAL_MODEL_PATH"]):
            res = self.client.post(
                "/api/v1/predict-late-risk/",
                _sample_payload(),
                format="json",
            )
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertTrue(0.0 <= body["late_probability"] <= 1.0)
            self.assertEqual(body["normalized_inputs"]["factory_id"], "Unknown")
            self.assertEqual(body["derived_features"]["planned_fabric_lead_days"], 17)
            self.assertEqual(body["derived_features"]["po_month"], 7)
            self.assertEqual(body["derived_features"]["po_week"], 29)
            # Also confirm missing/unknown line_id and completely unseen categories score cleanly.
            res_unseen = self.client.post(
                "/api/v1/predict-late-risk/",
                _sample_payload(
                    buyer_type="Unseen Buyer",
                    style_type="Unseen Style",
                    factory_zone="Unseen Zone",
                    line_id="Unknown",
                ),
                format="json",
            )
            self.assertEqual(res_unseen.status_code, 200)
            self.assertEqual(res_unseen.json()["normalized_inputs"]["line_id"], "Unknown")
