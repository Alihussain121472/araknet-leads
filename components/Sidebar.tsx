'use client';

import React from 'react';
import Link from 'next/link';
import {
  Bot,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  agentRunning: boolean;
}

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'agent', label: 'Find leads', icon: Bot },
  { id: 'leads', label: 'My leads', icon: Users },
  { id: 'proposals', label: 'Proposals', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, agentRunning }) => {
  const [role, setRole] = React.useState<string>('user');

  React.useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setRole(data.user.role);
      })
      .catch(() => {});
  }, []);

  const renderNavigation = (mobile = false) => (
    <nav
      aria-label={mobile ? 'Workspace navigation' : 'Main navigation'}
      className={mobile ? `grid ${role === 'admin' ? 'grid-cols-6' : 'grid-cols-5'} gap-1` : 'space-y-1.5'}
    >
      {!mobile && <p className="px-3 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Workspace</p>}
      {navItems.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        const badge = id === 'agent' ? (agentRunning ? 'Running' : 'Ready') : null;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={mobile ? label : undefined}
            className={mobile
              ? `flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium transition ${isActive ? 'bg-brand-soft text-brand-link' : 'text-text-muted hover:bg-page hover:text-text-primary'}`
              : `flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'border border-blue-500/20 bg-brand-soft text-brand-link shadow-sm' : 'text-text-secondary hover:bg-page hover:text-text-primary'}`}
          >
            <span className={`flex min-w-0 items-center ${mobile ? 'flex-col gap-1' : 'gap-3'}`}>
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-brand-link' : ''}`} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </span>
            {badge && !mobile && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${agentRunning ? 'bg-amber-500/10 text-accent-amber' : 'bg-page text-text-muted'}`}>
                {badge}
              </span>
            )}
          </button>
        );
      })}
      {mobile && role === 'admin' && (
        <Link href="/admin" className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium text-text-muted transition hover:bg-page hover:text-text-primary">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span className="truncate">Admin</span>
        </Link>
      )}
    </nav>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border-default bg-card/95 backdrop-blur-xl lg:flex">
        <div className="flex items-center gap-3 border-b border-border-default px-5 py-5">
          <span className="brand-mark h-10 w-10 rounded-xl">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <Link href="/" className="block truncate text-base font-bold tracking-tight text-text-primary">Araknet</Link>
            <p className="mt-0.5 truncate text-xs text-text-muted">Business workspace</p>
          </div>
        </div>

        <div className="flex-1 px-3 py-3">{renderNavigation()}</div>

        <div className="space-y-3 border-t border-border-default p-4">
          {role === 'admin' && (
            <Link href="/admin" className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs font-semibold text-accent-amber transition hover:bg-amber-500/10">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin dashboard
            </Link>
          )}
          <div className="flex items-center gap-3 rounded-xl border border-border-default bg-page p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-link">
              {role === 'admin' ? 'AD' : 'AR'}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-text-primary">Araknet Workspace</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {role === 'admin' ? 'Administrator' : 'Signed in'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <nav aria-label="Workspace navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-border-default bg-card/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:hidden">
        {renderNavigation(true)}
      </nav>
    </>
  );
};
