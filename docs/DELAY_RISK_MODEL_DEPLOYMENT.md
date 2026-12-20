# Garment Order Delay Risk Checker — Deployment & Model Handoff

## 1. Verified Hosting Architecture

- **Frontend (`https://araknet.tech`):** Next.js 16.3.4 hosted on **Vercel** (`araknet-leads-c463`, team `alihussain121472s-projects`, GitHub `Alihussain121472/araknet-leads`, `"framework": "nextjs"` pinned in `vercel.json`).
  - Vercel is a Node/Edge frontend host and is **not** used to run Django + a persistent `scikit-learn` RandomForest `joblib` artifact.
  - The browser calls the same-origin Next.js Route Handler `POST /api/v1/predict-late-risk`, which validates planning-time fields and forwards them server-side to `${MODEL_API_URL}/api/v1/predict-late-risk/`.
- **Backend (`backend/`):** Standalone **Django 5.2+ + Django REST Framework** stateless API (no FastAPI, no database, no order persistence).
  - Recommended host: **Google Cloud Run** (containerized via `backend/Dockerfile`, Python 3.12 slim as verified with the exported model).
  - Exposes:
    - `POST /api/v1/predict-late-risk/`
    - `GET /api/v1/health/` (returns `200` when model is loaded, `503` otherwise; never leaks filesystem paths)
- **Public-route fix in `proxy.ts`:** Previously, `proxy.ts` omitted `/business-finance`, `/loans`, `/mortgage`, `/investment`, `/calculators/*`, `/about`, `/contact`, `/disclaimer`, `/app`, `/favicon.svg`, and `/og-image.png`, causing live `araknet.tech` to 307-redirect those pages to `/login`. Those routes (and `/api/v1/predict-late-risk`) are now allowlisted so they are publicly reachable and indexable without `X-Robots-Tag: noindex, nofollow`.

---

## 2. Where to Place `late_order_model.joblib` & Verified Compatibility

1. The uploaded `late_order_model.joblib` artifact is **17,203,131 bytes (~16.4 MB)**, containing a `Pipeline(preprocessor=ColumnTransformer(...), classifier=RandomForestClassifier(n_estimators=100, min_samples_leaf=3, class_weight="balanced_subsample", n_jobs=-1))` with `n_features_in_ == 17` and `OneHotEncoder(handle_unknown="ignore")`.
2. **Never** place it in `public/`, commit it to GitHub, or expose it through any download route. It is already listed in `.gitignore` and `backend/.gitignore`.
3. **Verified library versions:** The artifact was pickled with **`scikit-learn 1.6.1`**. Loading it with `scikit-learn 1.10.0` fails with `TypeError` in `sklearn.tree._tree.Tree.__cinit__` (which the API safely converts to HTTP `503` without leaking paths or tracebacks). `backend/requirements.txt` is now pinned to **`scikit-learn==1.6.1`, `numpy==2.0.2`, `pandas==2.2.3`, `joblib==1.4.2`**, which loaded the real artifact in ~344 ms with **0 warnings** and matched the notebook's `45.5%` (`0.454704`) sample output.
4. **Known upstream category quirk discovered in the artifact:** Inside `OneHotEncoder.categories_`, `buyer_type` is `['Export', 'Local']`, `factory_zone` is `['Epz', 'Non-Epz']`, `factory_id` has 10 coded IDs (always sent as `Unknown` in public requests), `line_id` has 400 numeric string categories, and `style_type` contains **`['Dre', 'Hirt', 'Jacket', 'Polo', 'T Hirt', 'Thirt', 'Trouer']`** (the letter `s` appears to have been stripped in upstream data cleaning before fitting). `handle_unknown="ignore"` prevents crashes, and `features.py` intentionally preserves Cell 1 of `Untitled2.ipynb` verbatim without mutating your model — consider fixing `style_type` cleaning and retraining if you want those style labels matched properly.
   The classifier's `predict_proba` output is not calibrated; display it as a relative score, not a real-world probability. The public page states this limitation.
5. For **local testing**, save the file outside `public/` (for example `C:\secrets\late_order_model.joblib` or `backend/private/late_order_model.joblib`) and set `MODEL_PATH` to its absolute path.
6. For **Google Cloud Run**, upload the 16.4 MB artifact to a **private Google Cloud Storage (GCS) bucket** (it exceeds Secret Manager's 64 KiB limit) and mount it read-only at `/secrets` via Cloud Run Gen2 GCS volume mount. Point `MODEL_PATH` to `/secrets/late_order_model.joblib`.

---

## 3. Environment Variables

### Django DRF backend (`backend/.env.example`)
| Variable | Required | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `MODEL_PATH` | Yes | *(empty)* | Absolute server-side path to `late_order_model.joblib` |
| `DJANGO_SECRET_KEY` | Recommended | EPHEMERAL CSPRNG | Random Django secret key (API uses no sessions/cookies) |
| `DJANGO_DEBUG` | No | `false` | Keep `false` in production |
| `DJANGO_ALLOWED_HOSTS` | Yes (prod) | `localhost,127.0.0.1,testserver,.run.app` | Comma-separated allowed hostnames |
| `CORS_ALLOWED_ORIGINS` | Yes (prod) | `https://araknet.tech,https://www.araknet.tech,http://localhost:3000,http://127.0.0.1:3000` | Exact browser origins permitted by CORS |
| `MODEL_VERSION` | No | `rf-late-order-v1` | Returned in prediction JSON for traceability |
| `PREDICT_REVIEW_THRESHOLD` | No | `0.50` | Configurable cutoff in `[0, 1]` (**not** a scientifically validated threshold) |
| `PREDICT_RATE_LIMIT` | No | `30/minute` | DRF `ScopedRateThrottle` limit per client IP |
| `PREDICT_MAX_BODY_BYTES` | No | `16384` | Maximum allowed JSON request body size |
| `TRUSTED_PROXY_COUNT` | No | `1` | Number of trusted reverse proxies forwarding `X-Forwarded-For` |

### Next.js frontend on Vercel (`.env.example`)
| Variable | Required | Scope | Purpose |
| :--- | :---: | :--- | :--- |
| `MODEL_API_URL` | Yes | Server-only (do NOT prefix with `NEXT_PUBLIC_`) | Base URL of the deployed Django DRF service, no trailing slash (e.g. `https://araknet-delay-api-xxxx.a.run.app`) |

---

## 4. Deploy Backend (Google Cloud Run Example)

Run from `backend/` after confirming `requirements.txt` matches Colab versions:

```bash
# 1. Build & push container image (artifact is NOT baked into the image)
gcloud builds submit --tag gcr.io/<PROJECT_ID>/araknet-delay-api .

# 2. Create a private GCS bucket and upload the artifact
#    (RandomForest .joblib files typically exceed Secret Manager's 64 KiB limit.)
gsutil mb -l us-central1 gs://<PRIVATE_MODEL_BUCKET>
gsutil cp late_order_model.joblib gs://<PRIVATE_MODEL_BUCKET>/late_order_model.joblib

# 3. Deploy Cloud Run service with Gen2 GCS volume mount (read-only)
gcloud run deploy araknet-delay-api \
  --image gcr.io/<PROJECT_ID>/araknet-delay-api \
  --execution-environment gen2 \
  --region us-central1 \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 3 \
  --memory 2Gi \
  --cpu 1 \
  --add-volume name=model-vol,type=cloud-storage,bucket=<PRIVATE_MODEL_BUCKET>,readonly=true \
  --add-volume-mount volume=model-vol,mount-path=/secrets \
  --set-env-vars "MODEL_PATH=/secrets/late_order_model.joblib,MODEL_VERSION=rf-late-order-v1,PREDICT_REVIEW_THRESHOLD=0.50,DJANGO_DEBUG=false,DJANGO_ALLOWED_HOSTS=.run.app,CORS_ALLOWED_ORIGINS=https://araknet.tech,https://www.araknet.tech,http://localhost:3000" \
  --set-secrets "DJANGO_SECRET_KEY=<YOUR_SECRET_NAME>:latest"
```

Ensure the Cloud Run runtime service account has `roles/storage.objectViewer` on `<PRIVATE_MODEL_BUCKET>` only.

*(Alternatively, if using Render/Railway/Fly.io/Docker VPS, run the same Dockerfile with a read-only mounted secret volume at `/secrets/late_order_model.joblib` and the same environment variables.)*

---

## 5. Deploy Frontend (Vercel — `araknet-leads-c463`)

1. Commit and push the updated repo (excluding `late_order_model.joblib`, `.env*`, and `backend/.venv/`). Notice `.vercelignore` excludes `backend/`, so Vercel only builds the Next.js frontend.
2. In Vercel Project Settings for `araknet-leads-c463` (`alihussain121472s-projects`), add server-only environment variable:
   - `MODEL_API_URL` = `https://<your-cloud-run-url>` (no trailing slash)
3. Redeploy to production (`npx vercel --prod` or push to `main`).
4. In Google Search Console for `https://araknet.tech`, submit/refresh `https://araknet.tech/sitemap.xml` and request indexing for `https://araknet.tech/tools/garment-order-delay-risk-checker`.

---

## 6. Verification Checklist

### Backend direct check
```bash
curl -i https://<your-cloud-run-url>/api/v1/health/

curl -i -X POST https://<your-cloud-run-url>/api/v1/predict-late-risk/ \
  -H "Content-Type: application/json" \
  -d '{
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
    "line_id": ""
  }'
```
Confirm HTTP `200`, `late_probability` in `[0, 1]`, `normalized_inputs.factory_id === "Unknown"`, and `Cache-Control: no-store`.

### Frontend check
1. Open `https://araknet.tech/tools/garment-order-delay-risk-checker` in a fresh browser window (not signed in) and hard-refresh — confirm it does **not** redirect to `/login`.
2. Confirm `https://araknet.tech/business-finance` and `https://araknet.tech/tools` link to the checker without redirecting to `/login`.
3. Confirm `https://araknet.tech/sitemap.xml` lists `/tools` and `/tools/garment-order-delay-risk-checker`.
4. Confirm page HTML contains `<link rel="canonical" href="https://araknet.tech/tools/garment-order-delay-risk-checker"/>` and no `noindex` header/meta.
5. Click **Load sample data** and submit to confirm a real score returns from the Django backend.
6. Test invalid input (`target_efficiency = 80`) and **Reset / clear**.
7. Test real-artifact Django unit test locally:
   ```bash
   cd backend
   REAL_MODEL_PATH=/absolute/path/to/late_order_model.joblib python manage.py test delay_predictor
   ```
