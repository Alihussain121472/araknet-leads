import type { ReactNode } from 'react';
import { Brand } from './Brand';
import { TerminalDemo } from './TerminalDemo';
import { ThemeToggle } from './ThemeToggle';

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <main className="auth-layout" id="main-content">
    <aside className="auth-story" aria-label="About Araknet">
      <Brand onDark />
      <div className="auth-story-content">
        <p className="auth-eyebrow">RESEARCH. ORGANIZE. REACH OUT.</p>
        <h2>Build a more<br className="hidden min-[1025px]:block" /> considered pipeline.</h2>
        <p className="auth-story-description">Search local businesses, review available details, and prepare outreach you can personalize.</p>
        <TerminalDemo />
      </div>
      <p className="auth-story-note">Built for freelance developers and agencies.</p>
    </aside>
    <section className="auth-form-panel" aria-labelledby="auth-title">
      <nav className="auth-toolbar" aria-label="Appearance"><ThemeToggle /></nav>
      <div className="auth-card">
        <h1 id="auth-title">{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
      </div>
    </section>
  </main>;
}
