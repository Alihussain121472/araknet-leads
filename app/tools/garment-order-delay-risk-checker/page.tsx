import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { DelayRiskChecker } from '@/components/DelayRiskChecker';
import { ModelAvailabilityNotice } from '@/components/ModelAvailabilityNotice';
import { ThemeToggle } from '@/components/ThemeToggle';

const PAGE_URL = 'https://araknet.tech/tools/garment-order-delay-risk-checker';

export const metadata: Metadata = {
  title: 'Garment Order Delay Risk Checker | Araknet',
  description:
    'Estimate shipment-delay risk for a planned garment order using planning-time dates, capacity, and line history inputs. Advisory decision support only.',
  alternates: { canonical: PAGE_URL },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Garment Order Delay Risk Checker | Araknet',
    description:
      'Estimate late-shipment risk from planning-time garment order inputs. Advisory support only—not replenishment or cash-flow advice.',
    url: PAGE_URL,
    type: 'website',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Garment Order Delay Risk Checker | Araknet',
    description: 'Advisory shipment-delay risk score from planning-time garment order details.',
    images: ['/og-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Garment Order Delay Risk Checker',
  url: PAGE_URL,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Any',
  isAccessibleForFree: true,
  description:
    'Advisory planning-time tool that estimates shipment-delay risk for garment orders using a server-side scikit-learn RandomForest pipeline.',
};

export default function GarmentOrderDelayRiskCheckerPage() {
  return (
    <main className="flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="sticky top-0 z-20 border-b border-border-default bg-page/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <span className="brand-mark">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            Araknet
          </Link>
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm text-text-secondary md:flex"
          >
            <Link href="/#how-it-works" className="hover:text-brand-link">How it works</Link>
            <Link href="/#model-details" className="hover:text-brand-link">Model details</Link>
            <Link href="/" className="font-semibold text-brand-link">Home</Link>
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-5 py-12">
        <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
          <Link href="/" className="hover:text-brand-link">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/tools" className="hover:text-brand-link">Tools</Link>
          <span className="mx-2">/</span>
          <span className="text-text-secondary">Garment Order Delay Risk Checker</span>
        </nav>

        <section className="mt-8 max-w-4xl">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-link">
            For garment factory owners and production teams · No signup required
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            Review late-shipment risk for a planned garment order
          </h1>
          <p className="mt-5 text-lg leading-8 text-text-secondary">
            Enter planning-time order details to request an advisory score from Araknet&apos;s trained model. The score is not a calibrated probability or a delivery guarantee.
          </p>
        </section>

        <div className="mt-6">
          <ModelAvailabilityNotice />
        </div>

        <section
          aria-label="Scope and limitations"
          className="mt-8 rounded-xl border border-border-default bg-card p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--badge-amber-text)]" aria-hidden="true" />
            <div className="space-y-1.5 text-sm leading-6 text-text-secondary">
              <p className="font-semibold text-text-primary">
                Honest scope: shipment delay risk only
              </p>
              <p>
                This tool predicts <strong className="text-text-primary">late-shipment probability only</strong>. It does{' '}
                <strong className="text-text-primary">not</strong> recommend how much fabric or trim to order, does{' '}
                <strong className="text-text-primary">not</strong> model factory cash flow, is{' '}
                <strong className="text-text-primary">not</strong> a cash-aware replenishment or PPO model, and does{' '}
                <strong className="text-text-primary">not</strong> guarantee any order&apos;s delivery outcome.
              </p>
              <p>
                Training used coded factory IDs rather than public visitors&apos; factories. Every public submission is scored with{' '}
                <code>factory_id = Unknown</code>, and <strong className="text-text-primary">prediction quality at a new factory has not been validated</strong>.
              </p>
              <p>
                The classifier&apos;s raw score has not been calibrated to real-world probabilities. Treat the displayed percentage as a relative model score—not the measured chance an order will be late—and validate it against comparable orders before relying on it.
              </p>
            </div>
          </div>
        </section>

        <div id="checker" className="mt-10 scroll-mt-24">
          <DelayRiskChecker />
        </div>

        <article id="model-details" className="mt-16 grid scroll-mt-24 gap-8 border-t border-border-default pt-12 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">How the model prepares your inputs</h2>
            <p className="text-sm leading-7 text-text-secondary">
              Your browser sends planning-time inputs to Araknet&apos;s server endpoint, which validates and forwards them to the Django REST Framework API hosting the trained scikit-learn RandomForest pipeline. The private model file is never sent to or loaded in your browser.
            </p>
            <p className="text-sm leading-7 text-text-secondary">
              On the server, dates are parsed to derive <code>planned_fabric_lead_days</code>,{' '}
              <code>po_month</code>, and ISO <code>po_week</code>. Post-planning outcomes such as actual sewing dates, actual shipment dates, actual efficiency, final quantity, delay days, or delay causes are strictly rejected.
            </p>
            <p className="text-sm leading-7 text-text-secondary">
              Missing or optional line IDs (including sentinel values <code>0</code> and <code>999</code>) are treated as missing/unknown to match training preprocessing. Factory ID is never selectable from the coded training IDs and is always sent as <code>Unknown</code>.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <ShieldCheck className="h-6 w-6 text-accent-emerald" aria-hidden="true" />
              Transparency &amp; validation limits
            </h2>
            <p className="text-sm leading-7 text-text-secondary">
              In the training notebook&apos;s internal time-ordered holdout split (27,959 training rows; 7,006 test rows starting 2024-10-15), the RandomForest classifier recorded <strong className="text-text-primary">59% accuracy</strong>, <strong className="text-text-primary">0.630 ROC-AUC</strong>, and <strong className="text-text-primary">0.608 PR-AUC</strong> at the default 0.50 cutoff.
            </p>
            <p className="text-sm leading-7 text-text-secondary">
              Those figures reflect an internal holdout split from the coded training dataset only—they are{' '}
              <strong className="text-text-primary">not</strong> independent external validation, real-world factory results, or proof of expected performance at your factory. The default 50% review cutoff is configurable and is not a scientifically validated threshold.
            </p>
            <p className="text-sm leading-7 text-text-secondary">
              Some training categories may not match the labels used at your factory. Categories unseen during training are ignored by the encoder, so validate the tool on current, comparable orders before using its output.
            </p>
            <p className="text-sm leading-7 text-text-secondary">
              Orders submitted here are not saved, not used to retrain the model, and not logged or sent to analytics. Treat any score as one input for human planning review—not an automatic production or purchasing decision.
            </p>
          </div>
        </article>
      </div>
    </main>
  );
}
