import React from 'react';
import { useNetwork } from '../context/NetworkContext';
import { Moon, Sun, Gauge, Sparkles, Radio, History } from 'lucide-react';

interface NavbarProps {
  activeTab: 'test' | 'quality' | 'diagnostics' | 'history';
  setActiveTab: (tab: 'test' | 'quality' | 'diagnostics' | 'history') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const { browserInfo, theme, setTheme } = useNetwork();

  const navItems = [
    { id: 'test', labelDesktop: 'Speed Test', labelMobile: 'Speed', icon: Gauge },
    { id: 'quality', labelDesktop: 'Use-Case Quality', labelMobile: 'Quality', icon: Sparkles },
    { id: 'diagnostics', labelDesktop: 'Network Info', labelMobile: 'Network', icon: Radio },
    { id: 'history', labelDesktop: 'History', labelMobile: 'History', icon: History },
  ] as const;

  return (
    <header className="sticky top-0 z-40 w-full border-b-2 border-[var(--ink)] bg-[var(--nav-bg)] backdrop-blur-md transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        {/* Three-Zone Top Bar */}
        <div className="h-16 sm:h-18 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            onClick={() => setActiveTab('test')}
            className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--ink)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            NetPulse
          </button>

          {/* Zone 2: Desktop Mono Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8">
            {navItems.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`font-mono text-xs uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                    isActive
                      ? 'text-[var(--ink)] font-semibold underline underline-offset-8 decoration-2 decoration-[var(--accent)]'
                      : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.labelDesktop}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Connectivity Readout & Theme Switch */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <span
              className={`font-mono text-[11px] uppercase tracking-wider whitespace-nowrap shrink-0 font-semibold ${
                browserInfo.isOnline
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[var(--accent)]'
              }`}
            >
              {browserInfo.isOnline ? 'Online' : 'Offline'}
            </span>

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative p-2 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-hover)] active:scale-95 border border-[var(--ink-faint)] text-[var(--ink)] transition-all duration-200 cursor-pointer overflow-hidden min-w-[38px] min-h-[38px] flex items-center justify-center"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              <div key={theme} className="animate-theme-icon flex items-center justify-center">
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-[var(--ink)]" />
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Bar (< 768px) */}
        <div className="md:hidden pb-3 pt-0.5">
          <nav className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)]">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                      : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 mb-0.5" />
                  <span className="truncate max-w-full">{tab.labelMobile}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
