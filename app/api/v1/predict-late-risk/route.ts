import { NextRequest, NextResponse } from 'next/server';
import { validateDelayRiskInput } from '@/lib/delay-risk';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 16_384;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const UPSTREAM_TIMEOUT_MS = 15_000;

// Best-effort per-instance rate limit; the Django DRF backend also enforces ScopedRateThrottle.
const requestBuckets = new Map<string, number[]>();

function isRateLimited(clientKey: string, now: number): boolean {
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (requestBuckets.get(clientKey) ?? []).filter((ts) => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestBuckets.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  requestBuckets.set(clientKey, recent);

  // Keep memory bounded on long-lived Node instances.
  if (requestBuckets.size > 2000) {
    requestBuckets.forEach((timestamps, key) => {
      if (timestamps.every((ts) => ts <= windowStart)) {
        requestBuckets.delete(key);
      }
    });
  }
  return false;
}

function getClientKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim() || 'unknown';
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function jsonNoStore(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonNoStore(
      { error: 'Content-Type must be application/json.', code: 'unsupported_media_type' },
      415
    );
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength) {
    const parsedLength = Number(contentLength);
    if (!Number.isFinite(parsedLength) || parsedLength > MAX_BODY_BYTES) {
      return jsonNoStore(
        { error: 'Request body exceeds the maximum allowed size.', code: 'payload_too_large' },
        413
      );
    }
  }

  if (isRateLimited(getClientKey(request), Date.now())) {
    return jsonNoStore(
      {
        error: 'Too many prediction requests. Please wait a moment and try again.',
        code: 'rate_limited',
      },
      429
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonNoStore({ error: 'Unable to read request body.', code: 'invalid_request' }, 400);
  }

  if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
    return jsonNoStore(
      { error: 'Request body exceeds the maximum allowed size.', code: 'payload_too_large' },
      413
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return jsonNoStore({ error: 'Request body must be valid JSON.', code: 'invalid_json' }, 400);
  }

  const { payload, errors } = validateDelayRiskInput(parsedJson);
  if (!payload) {
    return jsonNoStore(
      {
        error: 'Please review the submitted planning fields and correct the highlighted errors.',
        code: 'validation_error',
        details: errors,
      },
      400
    );
  }

  const apiBase = (process.env.MODEL_API_URL || '').trim().replace(/\/+$/, '');
  if (!apiBase) {
    return jsonNoStore(
      {
        error:
          'The shipment-delay prediction service is not configured yet. Set the server-side MODEL_API_URL environment variable to your deployed Django REST Framework backend.',
        code: 'backend_not_configured',
      },
      503
    );
  }

  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(`${apiBase}/api/v1/predict-late-risk/`);
    if (upstreamUrl.protocol !== 'https:' && upstreamUrl.protocol !== 'http:') {
      throw new Error('Unsupported protocol');
    }
  } catch {
    return jsonNoStore(
      {
        error: 'The prediction service endpoint is misconfigured on the server.',
        code: 'backend_misconfigured',
      },
      503
    );
  }

  try {
    // Forward only the validated planning-time payload; never forward cookies, auth headers, or order logs.
    const upstreamResponse = await fetch(upstreamUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    const responseText = await upstreamResponse.text();
    let responseData: unknown;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      return jsonNoStore(
        {
          error: 'The prediction service returned an unexpected response.',
          code: 'upstream_invalid_response',
        },
        502
      );
    }

    if (!upstreamResponse.ok) {
      const safeMessage =
        responseData &&
        typeof responseData === 'object' &&
        'error' in responseData &&
        typeof (responseData as { error: unknown }).error === 'string'
          ? (responseData as { error: string }).error
          : 'Prediction service could not process this request.';
      const safeCode =
        responseData &&
        typeof responseData === 'object' &&
        'code' in responseData &&
        typeof (responseData as { code: unknown }).code === 'string'
          ? (responseData as { code: string }).code
          : 'upstream_error';
      return jsonNoStore(
        { error: safeMessage, code: safeCode },
        upstreamResponse.status >= 400 && upstreamResponse.status < 600
          ? upstreamResponse.status
          : 502
      );
    }

    return jsonNoStore(responseData, 200);
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'TimeoutError';
    return jsonNoStore(
      {
        error: isTimeout
          ? 'The prediction service timed out. Please try again in a moment.'
          : 'Unable to reach the prediction service right now. Please try again later.',
        code: isTimeout ? 'upstream_timeout' : 'upstream_unreachable',
      },
      503
    );
  }
}
