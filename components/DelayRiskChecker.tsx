'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Info,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  BUYER_TYPE_SUGGESTIONS,
  EMPTY_DELAY_RISK_FORM,
  FACTORY_ZONE_SUGGESTIONS,
  SAMPLE_DELAY_RISK_FORM,
  STYLE_TYPE_SUGGESTIONS,
  buildReviewPrompts,
  computeDerivedDatePreview,
  validateDelayRiskInput,
  type DelayRiskInput,
  type DelayRiskPredictionResponse,
  type ValidatedDelayRiskPayload,
} from '@/lib/delay-risk';

type SubmitState = {
  loading: boolean;
  error: string | null;
  fieldErrors: Record<string, string>;
  result: DelayRiskPredictionResponse | null;
  submittedPayload: ValidatedDelayRiskPayload | null;
  usedSampleData: boolean;
};

const INITIAL_SUBMIT_STATE: SubmitState = {
  loading: false,
  error: null,
  fieldErrors: {},
  result: null,
  submittedPayload: null,
  usedSampleData: false,
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-[var(--badge-red-text)]" role="alert">
      {message}
    </p>
  );
}

export function DelayRiskChecker() {
  const [form, setForm] = useState<DelayRiskInput>(EMPTY_DELAY_RISK_FORM);
  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [state, setState] = useState<SubmitState>(INITIAL_SUBMIT_STATE);

  const datePreview = useMemo(
    () => computeDerivedDatePreview(form.po_date, form.planned_fabric_inhouse),
    [form.po_date, form.planned_fabric_inhouse]
  );

  function updateField<K extends keyof DelayRiskInput>(key: K, value: DelayRiskInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setIsSampleLoaded(false);
    if (state.fieldErrors[key] || state.error) {
      setState((prev) => {
        const nextErrors = { ...prev.fieldErrors };
        delete nextErrors[key];
        return { ...prev, fieldErrors: nextErrors, error: null };
      });
    }
  }

  function loadSample() {
    setForm({ ...SAMPLE_DELAY_RISK_FORM });
    setIsSampleLoaded(true);
    setState({ ...INITIAL_SUBMIT_STATE });
  }

  function resetForm() {
    setForm({ ...EMPTY_DELAY_RISK_FORM });
    setIsSampleLoaded(false);
    setState({ ...INITIAL_SUBMIT_STATE });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { payload, errors } = validateDelayRiskInput(form);
    if (!payload) {
      setState({
        loading: false,
        error: errors.form ?? 'Please check the highlighted planning fields and try again.',
        fieldErrors: errors,
        result: null,
        submittedPayload: null,
        usedSampleData: isSampleLoaded,
      });
      return;
    }

    setState({
      loading: true,
      error: null,
      fieldErrors: {},
      result: null,
      submittedPayload: payload,
      usedSampleData: isSampleLoaded,
    });

    try {
      const response = await fetch('/api/v1/predict-late-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data || typeof data.late_probability !== 'number') {
        const message =
          data && typeof data.error === 'string'
            ? data.error
            : 'Unable to retrieve a delay-risk estimate right now. Please try again.';
        setState({
          loading: false,
          error: message,
          fieldErrors: {},
          result: null,
          submittedPayload: payload,
          usedSampleData: isSampleLoaded,
        });
        return;
      }

      setState({
        loading: false,
        error: null,
        fieldErrors: {},
        result: data as DelayRiskPredictionResponse,
        submittedPayload: payload,
        usedSampleData: isSampleLoaded,
      });
    } catch {
      setState({
        loading: false,
        error: 'Network error: unable to reach the prediction service. Check your connection and try again.',
        fieldErrors: {},
        result: null,
        submittedPayload: payload,
        usedSampleData: isSampleLoaded,
      });
    }
  }

  const reviewPrompts =
    state.result && state.submittedPayload
      ? buildReviewPrompts(state.submittedPayload, state.result)
      : [];

  return (
    <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card space-y-8 p-6 md:p-8"
        aria-busy={state.loading}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default pb-5">
          <div>
            <h2 className="text-xl font-bold">Order planning inputs</h2>
            <p className="mt-1 text-sm text-text-secondary">
              Enter details known when the order is planned. No signup, customer names, or bank details required.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadSample}
              className="btn-ghost inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold"
              disabled={state.loading}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Load sample data
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="btn-ghost inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold"
              disabled={state.loading}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset / clear
            </button>
          </div>
        </div>

        {isSampleLoaded && (
          <div className="flex items-start gap-2.5 rounded-lg bg-brand-soft p-3 text-xs text-text-secondary">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-link" aria-hidden="true" />
            <span>
              <strong className="text-text-primary">Sample data loaded:</strong> these are illustrative planning figures from the training notebook, not your factory&apos;s order. Replace them with your own planning values before reviewing results.
            </span>
          </div>
        )}

        {/* Step 1: Order & Dates */}
        <fieldset className="space-y-4">
          <legend className="text-sm font-bold uppercase tracking-[0.14em] text-brand-link">
            Step 1 · Order dates &amp; size
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                PO date <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="date"
                name="po_date"
                className="form-control w-full px-3 py-2.5"
                value={form.po_date}
                onChange={(e) => updateField('po_date', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.po_date)}
                aria-describedby={state.fieldErrors.po_date ? 'err-po_date' : 'help-po_date'}
                required
              />
              <span id="help-po_date" className="mt-1 block text-xs text-text-muted">
                Purchase order date (used on server to derive month &amp; ISO week).
              </span>
              <FieldError id="err-po_date" message={state.fieldErrors.po_date} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Planned fabric in-house <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="date"
                name="planned_fabric_inhouse"
                className="form-control w-full px-3 py-2.5"
                value={form.planned_fabric_inhouse}
                onChange={(e) => updateField('planned_fabric_inhouse', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.planned_fabric_inhouse)}
                aria-describedby={
                  state.fieldErrors.planned_fabric_inhouse
                    ? 'err-planned_fabric_inhouse'
                    : 'help-planned_fabric_inhouse'
                }
                required
              />
              <span id="help-planned_fabric_inhouse" className="mt-1 block text-xs text-text-muted">
                Expected date fabric arrives at the factory.
              </span>
              <FieldError
                id="err-planned_fabric_inhouse"
                message={state.fieldErrors.planned_fabric_inhouse}
              />
            </label>
          </div>

          {datePreview && (
            <div className="flex flex-wrap gap-4 rounded-lg border border-border-default bg-page px-4 py-2.5 text-xs text-text-secondary">
              <span>
                Derived fabric lead:{' '}
                <strong className="text-text-primary">{datePreview.planned_fabric_lead_days} days</strong>
              </span>
              <span>
                PO month: <strong className="text-text-primary">{datePreview.po_month}</strong>
              </span>
              <span>
                ISO week: <strong className="text-text-primary">{datePreview.po_week}</strong>
              </span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Order quantity (pieces) <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="quantity"
                min={1}
                max={10000000}
                step={1}
                inputMode="numeric"
                placeholder="e.g. 8500"
                className="form-control w-full px-3 py-2.5"
                value={form.quantity}
                onChange={(e) => updateField('quantity', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.quantity)}
                aria-describedby={state.fieldErrors.quantity ? 'err-quantity' : undefined}
                required
              />
              <FieldError id="err-quantity" message={state.fieldErrors.quantity} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                SMV (standard minutes/piece) <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="smv"
                min={0.1}
                max={500}
                step={0.1}
                inputMode="decimal"
                placeholder="e.g. 12.5"
                className="form-control w-full px-3 py-2.5"
                value={form.smv}
                onChange={(e) => updateField('smv', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.smv)}
                aria-describedby={state.fieldErrors.smv ? 'err-smv' : undefined}
                required
              />
              <FieldError id="err-smv" message={state.fieldErrors.smv} />
            </label>
          </div>
        </fieldset>

        {/* Step 2: Production Plan & Capacity */}
        <fieldset className="space-y-4 border-t border-border-default pt-6">
          <legend className="text-sm font-bold uppercase tracking-[0.14em] text-brand-link">
            Step 2 · Capacity &amp; schedule plan
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Planned workers <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="planned_workers"
                min={1}
                max={10000}
                step={1}
                inputMode="numeric"
                placeholder="e.g. 45"
                className="form-control w-full px-3 py-2.5"
                value={form.planned_workers}
                onChange={(e) => updateField('planned_workers', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.planned_workers)}
                aria-describedby={state.fieldErrors.planned_workers ? 'err-planned_workers' : undefined}
                required
              />
              <FieldError id="err-planned_workers" message={state.fieldErrors.planned_workers} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Target efficiency (0–1 decimal) <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="target_efficiency"
                min={0}
                max={1}
                step={0.01}
                inputMode="decimal"
                placeholder="e.g. 0.80"
                className="form-control w-full px-3 py-2.5"
                value={form.target_efficiency}
                onChange={(e) => updateField('target_efficiency', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.target_efficiency)}
                aria-describedby={
                  state.fieldErrors.target_efficiency
                    ? 'err-target_efficiency'
                    : 'help-target_efficiency'
                }
                required
              />
              <span id="help-target_efficiency" className="mt-1 block text-xs text-text-muted">
                Enter as a decimal: 0.80 means 80%.
              </span>
              <FieldError id="err-target_efficiency" message={state.fieldErrors.target_efficiency} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Planned sewing days <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="planned_sewing_days"
                min={0.5}
                max={365}
                step={0.5}
                inputMode="decimal"
                placeholder="e.g. 12"
                className="form-control w-full px-3 py-2.5"
                value={form.planned_sewing_days}
                onChange={(e) => updateField('planned_sewing_days', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.planned_sewing_days)}
                aria-describedby={
                  state.fieldErrors.planned_sewing_days ? 'err-planned_sewing_days' : undefined
                }
                required
              />
              <FieldError id="err-planned_sewing_days" message={state.fieldErrors.planned_sewing_days} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Planned lead time (days) <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="planned_lead_time_days"
                min={1}
                max={730}
                step={1}
                inputMode="numeric"
                placeholder="e.g. 42"
                className="form-control w-full px-3 py-2.5"
                value={form.planned_lead_time_days}
                onChange={(e) => updateField('planned_lead_time_days', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.planned_lead_time_days)}
                aria-describedby={
                  state.fieldErrors.planned_lead_time_days
                    ? 'err-planned_lead_time_days'
                    : 'help-planned_lead_time_days'
                }
                required
              />
              <span id="help-planned_lead_time_days" className="mt-1 block text-xs text-text-muted">
                Total calendar days from PO date to planned shipment date.
              </span>
              <FieldError
                id="err-planned_lead_time_days"
                message={state.fieldErrors.planned_lead_time_days}
              />
            </label>
          </div>
        </fieldset>

        {/* Step 3: Line History & Context */}
        <fieldset className="space-y-4 border-t border-border-default pt-6">
          <legend className="text-sm font-bold uppercase tracking-[0.14em] text-brand-link">
            Step 3 · Line history &amp; order context
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Prior line DHU (0–100) <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="prior_line_dhu"
                min={0}
                max={100}
                step={0.1}
                inputMode="decimal"
                placeholder="e.g. 3.5"
                className="form-control w-full px-3 py-2.5"
                value={form.prior_line_dhu}
                onChange={(e) => updateField('prior_line_dhu', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.prior_line_dhu)}
                aria-describedby={
                  state.fieldErrors.prior_line_dhu ? 'err-prior_line_dhu' : 'help-prior_line_dhu'
                }
                required
              />
              <span id="help-prior_line_dhu" className="mt-1 block text-xs text-text-muted">
                Recent Defects per Hundred Units before this order starts.
              </span>
              <FieldError id="err-prior_line_dhu" message={state.fieldErrors.prior_line_dhu} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Prior line absenteeism (% 0–100) <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="number"
                name="prior_line_absent_pct"
                min={0}
                max={100}
                step={0.1}
                inputMode="decimal"
                placeholder="e.g. 8.0"
                className="form-control w-full px-3 py-2.5"
                value={form.prior_line_absent_pct}
                onChange={(e) => updateField('prior_line_absent_pct', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.prior_line_absent_pct)}
                aria-describedby={
                  state.fieldErrors.prior_line_absent_pct
                    ? 'err-prior_line_absent_pct'
                    : 'help-prior_line_absent_pct'
                }
                required
              />
              <span id="help-prior_line_absent_pct" className="mt-1 block text-xs text-text-muted">
                Percentage scale: 8.0 means 8% absenteeism.
              </span>
              <FieldError
                id="err-prior_line_absent_pct"
                message={state.fieldErrors.prior_line_absent_pct}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Style change? <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <select
                name="is_style_change"
                className="form-control w-full px-3 py-2.5"
                value={form.is_style_change}
                onChange={(e) => updateField('is_style_change', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.is_style_change)}
              >
                <option value="0">No (0 — repeat/continuing style)</option>
                <option value="1">Yes (1 — new style changeover)</option>
              </select>
              <FieldError id="err-is_style_change" message={state.fieldErrors.is_style_change} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Buyer type <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="text"
                name="buyer_type"
                list="buyer-type-options"
                maxLength={50}
                placeholder="e.g. Export"
                className="form-control w-full px-3 py-2.5"
                value={form.buyer_type}
                onChange={(e) => updateField('buyer_type', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.buyer_type)}
                aria-describedby={state.fieldErrors.buyer_type ? 'err-buyer_type' : undefined}
                required
              />
              <datalist id="buyer-type-options">
                {BUYER_TYPE_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              <FieldError id="err-buyer_type" message={state.fieldErrors.buyer_type} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Style type <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="text"
                name="style_type"
                list="style-type-options"
                maxLength={50}
                placeholder="e.g. T-shirt"
                className="form-control w-full px-3 py-2.5"
                value={form.style_type}
                onChange={(e) => updateField('style_type', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.style_type)}
                aria-describedby={state.fieldErrors.style_type ? 'err-style_type' : undefined}
                required
              />
              <datalist id="style-type-options">
                {STYLE_TYPE_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              <FieldError id="err-style_type" message={state.fieldErrors.style_type} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Factory zone <span className="text-[var(--badge-red-text)]">*</span>
              </span>
              <input
                type="text"
                name="factory_zone"
                list="factory-zone-options"
                maxLength={50}
                placeholder="e.g. EPZ"
                className="form-control w-full px-3 py-2.5"
                value={form.factory_zone}
                onChange={(e) => updateField('factory_zone', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.factory_zone)}
                aria-describedby={state.fieldErrors.factory_zone ? 'err-factory_zone' : undefined}
                required
              />
              <datalist id="factory-zone-options">
                {FACTORY_ZONE_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              <FieldError id="err-factory_zone" message={state.fieldErrors.factory_zone} />
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-text-primary">
                Line ID <span className="text-xs font-normal text-text-muted">(optional — leave blank for Unknown)</span>
              </span>
              <input
                type="text"
                name="line_id"
                maxLength={12}
                placeholder="Unknown"
                className="form-control w-full px-3 py-2.5"
                value={form.line_id}
                onChange={(e) => updateField('line_id', e.target.value)}
                aria-invalid={Boolean(state.fieldErrors.line_id)}
                aria-describedby={state.fieldErrors.line_id ? 'err-line_id' : 'help-line_id'}
              />
              <span id="help-line_id" className="mt-1 block text-xs text-text-muted">
                Enter a whole number if relevant or leave blank. Values 0 and 999 are treated as Unknown to match training preprocessing. Factory ID is always handled server-side as <strong>Unknown</strong> (unseen factory).
              </span>
              <FieldError id="err-line_id" message={state.fieldErrors.line_id} />
            </label>
          </div>
        </fieldset>

        {state.error && (
          <div className="auth-error flex items-start gap-2.5" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={state.loading}
            className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
          >
            {state.loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Estimating delay risk…
              </>
            ) : (
              'Estimate late-shipment risk'
            )}
          </button>
          <p className="text-xs text-text-muted">
            Planning-time fields only. Actual shipment/sewing outcomes are never accepted.
          </p>
        </div>
      </form>

      {/* Results & Guidance Panel */}
      <aside className="card space-y-6 p-6 md:p-8 lg:sticky lg:top-24" aria-live="polite">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-link">
            Estimated result
          </p>
          <h2 className="mt-2 text-xl font-bold">Delay-risk estimate</h2>
        </div>

        {!state.result && !state.loading && (
          <div className="rounded-xl bg-brand-soft p-5 text-sm leading-6 text-text-secondary">
            <p className="font-semibold text-text-primary">Ready for planning inputs</p>
            <p className="mt-2">
              Submit your planning-time order details (or load the clearly marked sample data) to query the server-side trained model and view an estimated late-shipment probability.
            </p>
          </div>
        )}

        {state.loading && (
          <div className="flex items-center gap-3 rounded-xl bg-brand-soft p-5 text-sm text-text-secondary">
            <Loader2 className="h-5 w-5 animate-spin text-brand-link" aria-hidden="true" />
            Running server-side model inference…
          </div>
        )}

        {state.result && state.submittedPayload && (
          <div className="space-y-6">
            {state.usedSampleData && (
              <p className="rounded-lg border border-border-default bg-page px-3 py-2 text-xs text-text-secondary">
                Result generated from <strong className="text-text-primary">sample demo data</strong>, not a live order.
              </p>
            )}

            <div className="rounded-2xl bg-brand-soft p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-text-secondary">Raw model score (not calibrated probability)</span>
                <span
                  className={
                    state.result.flagged_for_review ? 'badge-amber' : 'badge-green'
                  }
                >
                  {state.result.risk_label}
                </span>
              </div>

              <p className="mt-3 text-5xl font-bold tracking-tight text-brand-link">
                {state.result.late_percent.toFixed(1)}%
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Model output probability: {state.result.late_probability.toFixed(4)} (0–1 scale) · Version:{' '}
                <code>{state.result.model_version}</code>
              </p>

              <div
                className="mt-4 h-3 w-full overflow-hidden rounded-full bg-page"
                role="progressbar"
                aria-valuenow={Math.round(state.result.late_percent)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Estimated late shipment probability"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(0, state.result.late_percent))}%`,
                    background: state.result.flagged_for_review
                      ? 'var(--badge-amber-text)'
                      : 'var(--badge-green-text)',
                  }}
                />
              </div>

              <p className="mt-4 text-xs leading-5 text-text-secondary">
                This percentage is the classifier&apos;s raw score and is <strong className="text-text-primary">not calibrated to a real-world probability</strong>. Compare it against your team&apos;s own planning context. Configured review cutoff:{' '}
                <strong>{Math.round(state.result.review_threshold * 100)}%</strong> (not a scientifically validated threshold).
              </p>
            </div>

            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-text-primary">
                <ClipboardList className="h-4 w-4 text-brand-link" aria-hidden="true" />
                Review prompts (non-prescriptive)
              </h3>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-text-secondary">
                {reviewPrompts.map((prompt) => (
                  <li key={prompt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-accent-emerald" aria-hidden="true" />
                    <span>{prompt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-border-default pt-5">
              <h3 className="text-sm font-bold text-text-primary">Submitted &amp; derived inputs</h3>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-text-muted">PO / fabric date</dt>
                  <dd className="font-medium text-text-primary">
                    {state.submittedPayload.po_date} → {state.submittedPayload.planned_fabric_inhouse}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Derived fabric lead</dt>
                  <dd className="font-medium text-text-primary">
                    {state.result.derived_features.planned_fabric_lead_days} days (M{state.result.derived_features.po_month}, W{state.result.derived_features.po_week})
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Qty / SMV</dt>
                  <dd className="font-medium text-text-primary">
                    {state.submittedPayload.quantity.toLocaleString()} pcs · {state.submittedPayload.smv} min
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Workers / target eff.</dt>
                  <dd className="font-medium text-text-primary">
                    {state.submittedPayload.planned_workers} · {state.submittedPayload.target_efficiency.toFixed(2)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Sewing / lead days</dt>
                  <dd className="font-medium text-text-primary">
                    {state.submittedPayload.planned_sewing_days} / {state.submittedPayload.planned_lead_time_days} days
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Prior DHU / absent %</dt>
                  <dd className="font-medium text-text-primary">
                    {state.submittedPayload.prior_line_dhu} / {state.submittedPayload.prior_line_absent_pct}%
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Buyer / style / zone</dt>
                  <dd className="font-medium text-text-primary">
                    {state.result.normalized_inputs.buyer_type} · {state.result.normalized_inputs.style_type} · {state.result.normalized_inputs.factory_zone}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Factory / Line ID</dt>
                  <dd className="font-medium text-text-primary">
                    {state.result.normalized_inputs.factory_id} (unseen) · {state.result.normalized_inputs.line_id}
                  </dd>
                </div>
              </dl>
            </div>

            <p className="rounded-lg border border-border-default bg-page p-3 text-xs leading-5 text-text-muted">
              {state.result.disclaimer}
            </p>
          </div>
        )}

        <div className="border-t border-border-default pt-4 text-xs leading-5 text-text-muted">
          <p className="font-semibold text-text-secondary">Privacy &amp; educational scope</p>
          <p className="mt-1">
            Submitted planning values are sent only to score this request and are not saved to a database, logged by the application, or sent to analytics. This tool is educational decision support—not an automatic purchasing, scheduling, or production decision.
          </p>
        </div>
      </aside>
    </section>
  );
}
