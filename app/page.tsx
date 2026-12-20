import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ModelAvailabilityNotice } from '@/components/ModelAvailabilityNotice';

const checkerUrl = '/tools/garment-order-delay-risk-checker';

export const metadata: Metadata = {
  title: 'Araknet | Garment Order Delay Risk for Factory Owners',
  description:
    'Review late-shipment risk for garment orders using planning-time inputs and Araknet’s trained model. Advisory support for factory owners and production teams.',
  alternates: { canonical: 'https://araknet.tech/' },
  openGraph: {
    title: 'Araknet | Garment Order Delay Risk',
    description:
      'A model-backed planning tool for garment factory owners. Review order inputs and late-shipment risk before production.',
    images: ['/og-image.png'],
  },
};

const features = [
  {
    icon: ClipboardList,
    title: 'Use information available during planning',
    description:
      'Enter order dates, quantities, efficiency targets, line history, buyer, style, and factory-zone details.',
  },
  {
    icon: ShieldCheck,
    title: 'Keep the model on the server',
    description:
      'The app validates planning inputs and forwards them to the private Django API. The model artifact is never sent to the browser.',
  },
  {
    icon: Clock,
    title: 'Review risk before shipment',
    description:
      'Use the model score as a prompt for your production team—not as a delivery promise or an automatic decision.',
  },
];

const modelFlow = [
  {
    title: 'Planning inputs',
    detail: 'Dates, quantity, efficiency, and line history',
    icon: ClipboardList,
  },
  {
    title: 'Private model service',
    detail: 'Validated request sent to the Django API',
    icon: ShieldCheck,
  },
  {
    title: 'Team review',
    detail: 'A score to consider alongside factory experience',
    icon: FileText,
  },
];

const steps = [
  {
    number: '01',
    title: 'Enter the planned order details',
    description:
      'Use only information known at planning time, such as dates, quantity, capacity, and line history.',
  },
  {
    number: '02',
    title: 'Send a secure prediction request',
    description:
      'The Next.js API validates the form and passes the approved fields to the Django model service.',
  },
  {
    number: '03',
    title: 'Review the model output',
    description:
      'Discuss the result with your team and compare it with your own factory records and experience.',
  },
];

export default function HomePage() {
  return (
    <main>
      <header className="sticky top-0 z-20 border-b border-border-default bg-page/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4">
          <Link href="/" className="flex shrink-0 items-center gap-2 text-lg font-bold" aria-label="Araknet home">
            <span className="brand-mark"><Sparkles className="h-4 w-4" /></span>
            Araknet
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm text-text-secondary md:flex">
            <a href="#how-it-works" className="transition hover:text-brand-link">How it works</a>
            <a href="#model-details" className="transition hover:text-brand-link">Model details</a>
            <Link href="/about" className="transition hover:text-brand-link">About</Link>
          </nav>
          <Link href={`${checkerUrl}#checker`} className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold">
            <span className="hidden sm:inline">Open the risk checker</span>
            <span className="sm:hidden">Open checker</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="discovery-banner overflow-hidden border-b border-border-default">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border-default bg-card/70 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-link">
              <span className="h-2 w-2 rounded-full bg-accent-emerald" />
              For garment factory owners and production teams
            </p>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Review late-shipment risk while there is still time to plan.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-text-secondary">
              Enter planning-time order and production details to request a score from Araknet&apos;s trained model. Use the result as decision support—not a delivery guarantee.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`${checkerUrl}#checker`} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 font-semibold">
                Check an order <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={`${checkerUrl}#model-details`} className="btn-ghost inline-flex items-center gap-2 rounded-xl px-5 py-3 font-semibold">
                See model details
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-sm text-text-secondary">
              {['Planning-time inputs only', 'No sign-up required', 'Your team makes the decision'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent-emerald" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="card relative overflow-hidden p-5 shadow-2xl md:p-7">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400" />
            <div>
              <p className="text-sm font-semibold">Order-planning review</p>
              <p className="mt-1 text-sm text-text-secondary">A server-side model workflow for factory teams</p>
            </div>
            <div className="mt-7 space-y-3">
              {modelFlow.map(({ title, detail, icon: Icon }) => (
                <div key={title} className="rounded-xl border border-border-default bg-page/70 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-link">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{title}</p>
                      <p className="mt-0.5 text-xs leading-5 text-text-secondary">{detail}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-xs leading-5 text-text-muted">
              The model score is not calibrated to real-world probability. Validate it against comparable orders before relying on it.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 pt-8">
        <ModelAvailabilityNotice />
      </div>

      <section className="mx-auto max-w-7xl px-5 py-20 md:py-24">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-link">Built around your planning workflow</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">A focused tool for garment order planning</h2>
          <p className="mt-4 leading-7 text-text-secondary">
            Araknet is designed to help factory teams review one specific risk: whether a planned garment order may ship late.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="card p-6">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-link">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 border-y border-border-default bg-card">
        <div className="mx-auto max-w-7xl px-5 py-20 md:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-link">How it works</p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">From order plan to model review</h2>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="border-t border-border-default pt-5">
                <span className="text-sm font-bold text-brand-link">{step.number}</span>
                <h3 className="mt-3 text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 leading-7 text-text-secondary">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="model-details" className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[1fr_auto] md:items-center md:py-24">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-link">Model scope and limitations</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">A useful signal, not a promise</h2>
          <p className="mt-4 leading-7 text-text-secondary">
            The trained RandomForest model estimates late-shipment risk from planning-time inputs. Its score is uncalibrated, and public requests treat factory ID as unknown. Performance at a new factory has not been validated; compare it with your own recent order history and keep production decisions with your team.
          </p>
        </div>
        <Link href={`${checkerUrl}#model-details`} className="btn-ghost inline-flex w-fit items-center gap-2 rounded-xl px-5 py-3 font-semibold">
          Read the model notes <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="border-t border-border-default bg-brand-soft/50">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-brand-link"><Sparkles className="h-4 w-4" /> Araknet</div>
            <h2 className="mt-2 text-2xl font-bold">Review your next planned order.</h2>
            <p className="mt-2 text-text-secondary">Enter planning-time details and discuss the result with your production team.</p>
          </div>
          <Link href={`${checkerUrl}#checker`} className="btn-primary inline-flex w-fit items-center gap-2 rounded-xl px-5 py-3 font-semibold">
            Open the order checker <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
