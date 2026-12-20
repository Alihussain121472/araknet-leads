const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function loadTs(file, customRequire) {
  const fullPath = path.resolve(file);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  }).outputText;

  const mod = new Module(fullPath, module);
  mod.filename = fullPath;
  mod.paths = module.paths;
  const origRequire = mod.require.bind(mod);
  mod.require = (id) => {
    if (customRequire) {
      const overridden = customRequire(id);
      if (overridden !== undefined) return overridden;
    }
    if (id.startsWith('@/')) {
      const target = path.resolve(id.slice(2));
      if (fs.existsSync(target + '.ts')) return loadTs(target + '.ts', customRequire);
      if (fs.existsSync(target + '.tsx')) return loadTs(target + '.tsx', customRequire);
    }
    return origRequire(id);
  };
  mod._compile(transpiled, fullPath);
  return mod.exports;
}

const delayRisk = loadTs('lib/delay-risk.ts');
const { DelayRiskChecker } = loadTs('components/DelayRiskChecker.tsx');
const routeMod = loadTs('app/api/v1/predict-late-risk/route.ts', (id) => {
  if (id === 'next/server') {
    return {
      NextResponse: {
        json(body, init = {}) {
          return new Response(JSON.stringify(body), {
            status: init.status || 200,
            headers: {
              'content-type': 'application/json',
              ...(init.headers || {}),
            },
          });
        },
      },
    };
  }
  return undefined;
});

function sampleOrder(overrides = {}) {
  return {
    ...delayRisk.SAMPLE_DELAY_RISK_FORM,
    ...overrides,
  };
}

function jsonRequest(body, headers = {}) {
  return new Request('https://araknet.tech/api/v1/predict-late-risk', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.10',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('validateDelayRiskInput accepts valid planning inputs and normalizes types', () => {
  const { payload, errors } = delayRisk.validateDelayRiskInput(sampleOrder());
  assert.deepEqual(errors, {});
  assert.equal(payload.quantity, 8500);
  assert.equal(payload.target_efficiency, 0.8);
  assert.equal(payload.is_style_change, 0);
  assert.equal(payload.line_id, null);
  assert.equal('factory_id' in payload, false);
});

test('validateDelayRiskInput rejects leakage fields, factory_id, and out-of-range values', () => {
  for (const field of ['actual_ship_date', 'actual_efficiency', 'delay_days', 'late_flag', 'factory_id']) {
    const result = delayRisk.validateDelayRiskInput(sampleOrder({ [field]: 'x' }));
    assert.equal(result.payload, undefined, `Expected rejection for ${field}`);
    assert.ok(result.errors.form);
  }

  const badEff = delayRisk.validateDelayRiskInput(sampleOrder({ target_efficiency: '80' }));
  assert.match(badEff.errors.target_efficiency, /0 and 1/);

  const badAbsent = delayRisk.validateDelayRiskInput(sampleOrder({ prior_line_absent_pct: '120' }));
  assert.match(badAbsent.errors.prior_line_absent_pct, /0 to 100/);

  const badQty = delayRisk.validateDelayRiskInput(sampleOrder({ quantity: '0' }));
  assert.ok(badQty.errors.quantity);
});

test('computeDerivedDatePreview derives fabric lead days, month, and ISO week', () => {
  const preview = delayRisk.computeDerivedDatePreview('2025-07-15', '2025-08-01');
  assert.deepEqual(preview, {
    planned_fabric_lead_days: 17,
    po_month: 7,
    po_week: 29,
  });

  const boundary = delayRisk.computeDerivedDatePreview('29/12/2025', '05/01/2026');
  assert.deepEqual(boundary, {
    planned_fabric_lead_days: 7,
    po_month: 12,
    po_week: 1,
  });
});

test('buildReviewPrompts gives non-prescriptive context-aware prompts', () => {
  const { payload } = delayRisk.validateDelayRiskInput(
    sampleOrder({ is_style_change: '1', prior_line_dhu: '6', prior_line_absent_pct: '12' })
  );
  const prompts = delayRisk.buildReviewPrompts(payload, {
    late_probability: 0.62,
    late_percent: 62,
    risk_label: 'Higher estimated risk',
    flagged_for_review: true,
    review_threshold: 0.5,
    review_threshold_note: '',
    model_version: 'v1',
    factory_id_mode: 'unknown_unseen',
    derived_features: { planned_fabric_lead_days: -2, po_month: 7, po_week: 29 },
    normalized_inputs: { buyer_type: 'Export', style_type: 'T-Shirt', factory_zone: 'Epz', line_id: 'Unknown', factory_id: 'Unknown' },
    disclaimer: 'Advisory only',
  });
  assert.ok(prompts.some((p) => /fabric and trim/i.test(p)));
  assert.ok(prompts.some((p) => /style change/i.test(p)));
  assert.ok(prompts.some((p) => /DHU/i.test(p)));
  assert.ok(prompts.some((p) => /absenteeism/i.test(p)));
  assert.ok(prompts.some((p) => /earlier than the PO date/i.test(p)));
});

test('POST /api/v1/predict-late-risk returns safe 503 when MODEL_API_URL is missing', async () => {
  const prev = process.env.MODEL_API_URL;
  delete process.env.MODEL_API_URL;
  try {
    const res = await routeMod.POST(jsonRequest(sampleOrder(), { 'x-forwarded-for': '203.0.113.11' }));
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.code, 'backend_not_configured');
    assert.equal('late_probability' in body, false);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  } finally {
    if (prev !== undefined) process.env.MODEL_API_URL = prev;
  }
});

test('POST /api/v1/predict-late-risk rejects oversized bodies and leakage fields before calling upstream', async () => {
  const prevFetch = global.fetch;
  let fetchCalled = false;
  global.fetch = async () => {
    fetchCalled = true;
    throw new Error('should not be called');
  };
  try {
    const bigRes = await routeMod.POST(
      jsonRequest('x'.repeat(20_000), { 'x-forwarded-for': '203.0.113.12' })
    );
    assert.equal(bigRes.status, 413);

    const leakRes = await routeMod.POST(
      jsonRequest(sampleOrder({ actual_ship_date: '2025-09-01' }), { 'x-forwarded-for': '203.0.113.13' })
    );
    assert.equal(leakRes.status, 400);
    assert.equal(fetchCalled, false);
  } finally {
    global.fetch = prevFetch;
  }
});

test('POST /api/v1/predict-late-risk forwards validated payload to Django DRF endpoint', async () => {
  const prevUrl = process.env.MODEL_API_URL;
  const prevFetch = global.fetch;
  process.env.MODEL_API_URL = 'https://delay-api.example.run.app///';

  let capturedUrl = null;
  let capturedBody = null;
  const mockPrediction = {
    late_probability: 0.4551,
    late_percent: 45.5,
    risk_label: 'Lower estimated risk',
    flagged_for_review: false,
    review_threshold: 0.5,
    review_threshold_note: 'Configurable cutoff.',
    model_version: 'rf-late-order-v1',
    factory_id_mode: 'unknown_unseen',
    derived_features: { planned_fabric_lead_days: 17, po_month: 7, po_week: 29 },
    normalized_inputs: { buyer_type: 'Export', style_type: 'T-Shirt', factory_zone: 'Epz', line_id: 'Unknown', factory_id: 'Unknown' },
    disclaimer: 'Advisory only; not a guarantee.',
  };

  global.fetch = async (url, init) => {
    capturedUrl = String(url);
    capturedBody = JSON.parse(init.body);
    return new Response(JSON.stringify(mockPrediction), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  try {
    const res = await routeMod.POST(
      jsonRequest(sampleOrder(), { 'x-forwarded-for': '203.0.113.14' })
    );
    assert.equal(res.status, 200);
    assert.equal(capturedUrl, 'https://delay-api.example.run.app/api/v1/predict-late-risk/');
    assert.equal('factory_id' in capturedBody, false);
    assert.equal(capturedBody.quantity, 8500);
    const data = await res.json();
    assert.equal(data.late_percent, 45.5);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.MODEL_API_URL;
    else process.env.MODEL_API_URL = prevUrl;
  }
});

test('DelayRiskChecker renders accessible form, controls, and honest scope copy', () => {
  const html = renderToStaticMarkup(React.createElement(DelayRiskChecker));
  assert.match(html, /Order planning inputs/);
  assert.match(html, /Load sample data/);
  assert.match(html, /Reset \/ clear/);
  assert.match(html, /Estimate late-shipment risk/);
  assert.match(html, /PO date/);
  assert.match(html, /Planned fabric in-house/);
  assert.match(html, /Target efficiency \(0–1 decimal\)/);
  assert.match(html, /not an automatic purchasing, scheduling, or production decision/i);
  assert.doesNotMatch(html, /F01|F03|F10/);
});
