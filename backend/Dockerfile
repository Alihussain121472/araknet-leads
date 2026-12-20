# Google Cloud Run / container deployment for Araknet Django DRF Delay Predictor
# Matches the Python 3.12 environment verified against late_order_model.joblib
# (scikit-learn==1.6.1, numpy==2.0.2, pandas==2.2.3, joblib==1.4.2).
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8080

WORKDIR /app

COPY requirements.txt ./
RUN pip install --upgrade pip && pip install -r requirements.txt

# Copy Django project code (never bake secrets or public client artifacts into the image).
COPY manage.py ./
COPY araknet_ml ./araknet_ml
COPY delay_predictor ./delay_predictor

# Run as non-root user.
RUN addgroup --system app && adduser --system --ingroup app app && chown -R app:app /app
USER app

# Mount late_order_model.joblib privately at runtime (for example via a read-only
# Cloud Run Gen2 private GCS bucket volume mount) and point MODEL_PATH to it,
# e.g. /secrets/late_order_model.joblib.
EXPOSE 8080

CMD ["sh", "-c", "exec gunicorn araknet_ml.wsgi:application --bind 0.0.0.0:${PORT:-8080} --workers 1 --threads 4 --timeout 60"]
