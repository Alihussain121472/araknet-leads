# Araknet Factory Order Risk Tool

Araknet is a planning-time garment order delay-risk checker for factory owners and production teams. Users enter order and production details that are available before shipment; the trained RandomForest model returns an advisory late-shipment risk score.

## How predictions work

1. The browser submits planning-time fields to the Next.js endpoint at `/api/v1/predict-late-risk`.
2. The endpoint validates and normalizes inputs, then forwards only approved fields to the Django REST Framework API.
3. Django loads the private `late_order_model.joblib` artifact and runs inference. The model is never sent to the browser and orders are not saved by the prediction service.

The model score is uncalibrated, is not a delivery guarantee, and has not been validated at new factories. Public predictions use `factory_id = Unknown`; factory teams should compare results with their own comparable order history before relying on the output. See [the deployment and model handoff guide](docs/DELAY_RISK_MODEL_DEPLOYMENT.md) for the artifact, feature schema, deployment, and validation details.

## Local development

Install the frontend dependencies with `npm ci`, copy `.env.example` to `.env.local`, and set the required variables for the existing workspace routes. Start the website with `npm run dev`.

The model API is a separate service in `backend/`. Install `backend/requirements.txt`, set `MODEL_PATH` to a private local copy of `late_order_model.joblib`, then start Django using the instructions in the deployment guide. Configure the frontend’s server-only `MODEL_API_URL` to the Django service base URL; without it, prediction requests return `503`.

Never put the model artifact in `public/`, commit it to GitHub, or include it in the Vercel frontend deployment.

## Checks

- `npm test`
- `npm run lint`
- `npm run build`
- From `backend/`: `python manage.py test`
