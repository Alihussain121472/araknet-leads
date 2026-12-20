'use client';

import React from 'react';
import { Play, RefreshCw, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';

interface HeaderProps {
  title: string;
  subtitle: string;
  agentRunning: boolean;
  onQuickRun: () => void;
  onRefresh: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  agentRunning,
  onQuickRun,
  onRefresh,
}) => {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return (
    <header className="sticky top-0 z-30 border-b border-border-default bg-card/95 px-4 py-3 shadow-sm backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-h-12 items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-text-primary sm:text-xl">{title}</h1>
          <p className="mt-0.5 hidden max-w-2xl truncate text-xs text-text-secondary sm:block">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-border-default bg-page px-3 py-2 text-xs sm:flex">
            <span className={`h-2 w-2 rounded-full ${agentRunning ? 'animate-pulse bg-amber-400' : 'bg-emerald-500'}`} />
            <span className="font-medium text-text-secondary">
              {agentRunning ? 'Discovery running' : 'Workspace active'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="btn-ghost inline-flex h-10 w-10 items-center justify-center rounded-xl"
            title="Toggle theme"
            aria-label={mounted && resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {mounted && resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            className="btn-ghost inline-flex h-10 w-10 items-center justify-center rounded-xl"
            title="Refresh workspace data"
            aria-label="Refresh workspace data"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onQuickRun}
            disabled={agentRunning}
            className="btn-primary inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold shadow-sm transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-sm"
          >
            {agentRunning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />}
            <span className="hidden sm:inline">{agentRunning ? 'Scanning markets' : 'Quick scan'}</span>
            <span className="sm:hidden">{agentRunning ? 'Scanning' : 'Scan'}</span>
          </button>
        </div>
      </div>
      <p className="mt-2 truncate text-xs text-text-secondary sm:hidden">{subtitle}</p>
    </header>
  );
};
