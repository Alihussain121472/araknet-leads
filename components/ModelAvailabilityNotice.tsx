import { AlertCircle } from 'lucide-react';

export function ModelAvailabilityNotice() {
  if (process.env.MODEL_API_URL?.trim()) return null;

  return (
    <aside
      role="status"
      className="flex items-start gap-3 rounded-xl border border-border-default bg-card p-5"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--badge-amber-text)]" aria-hidden="true" />
      <div className="space-y-1 text-sm leading-6 text-text-secondary">
        <p className="font-semibold text-text-primary">Live model scoring is not connected yet.</p>
        <p>
          The checker is ready, but results will be available only after the private model service is deployed and connected.
        </p>
      </div>
    </aside>
  );
}
