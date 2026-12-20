import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Factory Planning Tool | Araknet',
  description: 'Review late-shipment risk for planned garment orders with Araknet’s model-backed factory planning tool.',
  alternates: { canonical: 'https://araknet.tech/tools' },
};

export default function ToolsPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-16">
      <Link href="/" className="text-sm text-brand-link">← Araknet home</Link>
      <p className="mt-8 text-sm font-bold uppercase tracking-[0.16em] text-brand-link">For garment factory owners</p>
      <h1 className="mt-3 text-4xl font-bold">Factory order planning</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-text-secondary">
        Use planning-time order details to review an advisory late-shipment risk score from Araknet’s trained model.
      </p>
      <Link href="/tools/garment-order-delay-risk-checker" className="card mt-12 flex max-w-3xl gap-5 p-7 transition hover:border-brand-primary">
        <Clock className="mt-1 h-7 w-7 shrink-0 text-brand-link" />
        <span>
          <h2 className="text-xl font-semibold">Garment Order Delay Risk Checker</h2>
          <p className="mt-2 leading-6 text-text-secondary">
            Review late-shipment risk from planned order dates, production capacity, and line history. The score is advisory, uncalibrated, and not a delivery guarantee.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-link">
            Open the checker <ArrowRight className="h-4 w-4" />
          </span>
        </span>
      </Link>
    </main>
  );
}
