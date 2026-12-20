import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardList,
  FileText,
  Globe2,
  Search,
  Settings2,
  Sparkles,
  Users,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Araknet | Business Lead Discovery',
  description:
    'Find promising local business leads, review their digital presence, organize your pipeline, and prepare personalized proposals with Araknet.',
  alternates: { canonical: 'https://araknet.tech/' },
};

const features = [
  {
    icon: Search,
    title: 'Discover the right businesses',
    description:
      'Choose a city and industry to find real businesses from available directory providers.',
  },
  {
    icon: Globe2,
    title: 'Spot useful opportunities',
    description:
      'Review available contact details, website signals, and explainable opportunity indicators before reaching out.',
  },
  {
    icon: Users,
    title: 'Keep every lead organized',
    description:
      'Track pipeline status, add tags and private notes, revisit recent activity, and export your lead list.',
  },
  {
    icon: FileText,
    title: 'Prepare thoughtful proposals',
    description:
      'Create and edit tailored proposal drafts for a lead, then review everything before sending it yourself.',
  },
  {
    icon: Settings2,
    title: 'Make discovery fit your workflow',
    description:
      'Set your target market, manage workspace preferences, and configure scheduled discovery runs.',
  },
  {
    icon: BarChart3,
    title: 'See the pipeline clearly',
    description:
      'Follow lead activity and conversion metrics from one dashboard instead of scattered spreadsheets.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Choose a market',
    description: 'Set the location and industry you want to explore.',
  },
  {
    number: '02',
    title: 'Review discovered leads',
    description: 'Check the business details and opportunity signals before deciding what to do.',
  },
  {
    number: '03',
    title: 'Build your relationship',
    description: 'Track follow-up, prepare a proposal, and keep the final outreach in your hands.',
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
            <a href="#platform" className="transition hover:text-brand-link">Platform</a>
            <a href="#workflow" className="transition hover:text-brand-link">How it works</a>
            <Link href="/tools" className="transition hover:text-brand-link">Business tools</Link>
            <Link href="/about" className="transition hover:text-brand-link">About</Link>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/tools" className="px-2 py-2 text-sm font-semibold text-text-secondary transition hover:text-brand-link md:hidden">
              Tools
            </Link>
            <Link href="/login" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-text-secondary transition hover:text-text-primary sm:inline-flex">
              Sign in
            </Link>
            <Link href="/signup" className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold">
              <span className="sm:hidden">Start</span>
              <span className="hidden sm:inline">Open workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <section className="discovery-banner overflow-hidden border-b border-border-default">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border-default bg-card/70 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-link">
              <span className="h-2 w-2 rounded-full bg-accent-emerald" />
              Business lead discovery workspace
            </p>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Find your next client. Build a stronger pipeline.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-text-secondary">
              Araknet helps you discover local businesses, review their digital presence, organize prospects, and prepare relevant proposals—all in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 font-semibold">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/tools" className="btn-ghost inline-flex items-center gap-2 rounded-xl px-5 py-3 font-semibold">
                Explore business tools
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-sm text-text-secondary">
              {['You choose who to contact', 'Review before you reach out', 'Keep your pipeline organized'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent-emerald" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="card relative overflow-hidden p-5 shadow-2xl md:p-7">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Your prospecting workflow</p>
                <p className="mt-1 text-sm text-text-secondary">From a search to a reviewed opportunity</p>
              </div>
              <span className="brand-mark"><Bot className="h-4 w-4" /></span>
            </div>

            <div className="mt-7 space-y-3">
              <div className="rounded-xl border border-border-default bg-page/70 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-link"><Search className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Discover businesses</p>
                    <p className="mt-0.5 text-xs text-text-secondary">Set a city and target industry</p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-accent-emerald" />
                </div>
              </div>
              <div className="rounded-xl border border-border-default bg-page/70 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-link"><ClipboardList className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Review and organize</p>
                    <p className="mt-0.5 text-xs text-text-secondary">Check details, add notes, and set follow-up status</p>
                  </div>
                  <span className="rounded-full bg-badge-amber-bg px-2.5 py-1 text-[11px] font-medium text-badge-amber-text">Your review</span>
                </div>
              </div>
              <div className="rounded-xl border border-border-default bg-page/70 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-link"><FileText className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Prepare a proposal</p>
                    <p className="mt-0.5 text-xs text-text-secondary">Edit the draft and decide how to follow up</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-text-muted" />
                </div>
              </div>
            </div>
            <p className="mt-5 text-xs leading-5 text-text-muted">
              Araknet supports your research and organization. You review leads and control all outreach.
            </p>
          </div>
        </div>
      </section>

      <section id="platform" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 md:py-24">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-link">One connected workspace</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">The tools to move from prospecting to a real conversation</h2>
          <p className="mt-4 leading-7 text-text-secondary">
            Spend less time switching between directories and spreadsheets. Keep discovery, lead review, and proposal preparation connected.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="card p-6 transition hover:-translate-y-0.5 hover:border-brand-primary">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-link">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="workflow" className="scroll-mt-24 border-y border-border-default bg-card">
        <div className="mx-auto max-w-7xl px-5 py-20 md:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-link">A practical process</p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">You stay in control at every step</h2>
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

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[1fr_auto] md:items-center md:py-24">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-link">More ways to get moving</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Useful business tools, alongside your workspace</h2>
          <p className="mt-4 max-w-2xl leading-7 text-text-secondary">
            Explore practical resources for planning a website, setting a marketing budget, improving local search visibility, and checking garment order timelines.
          </p>
        </div>
        <Link href="/tools" className="btn-ghost inline-flex w-fit items-center gap-2 rounded-xl px-5 py-3 font-semibold">
          Browse business tools <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="border-t border-border-default bg-brand-soft/50">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-brand-link"><Sparkles className="h-4 w-4" /> Araknet</div>
            <h2 className="mt-2 text-2xl font-bold">Start building a more organized pipeline.</h2>
            <p className="mt-2 text-text-secondary">Find businesses worth reviewing, then make every next step your own.</p>
          </div>
          <Link href="/signup" className="btn-primary inline-flex w-fit items-center gap-2 rounded-xl px-5 py-3 font-semibold">
            Open your workspace <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
