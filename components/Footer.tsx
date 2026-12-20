import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border-default bg-card px-5 py-6 text-xs text-text-muted sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
        <p>&copy; {new Date().getFullYear()} Araknet. All rights reserved.</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          <Link href="/about" className="transition hover:text-text-primary">About</Link>
          <Link href="/contact" className="transition hover:text-text-primary">Contact</Link>
          <Link href="/disclaimer" className="transition hover:text-text-primary">Disclaimer</Link>
          <Link href="/privacy" className="transition hover:text-text-primary">Privacy</Link>
          <Link href="/terms" className="transition hover:text-text-primary">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
