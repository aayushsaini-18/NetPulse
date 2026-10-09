import React from 'react';
import { useNetwork } from '../context/NetworkContext';
import { Activity, Moon, Sun, Gauge, Sparkles, Radio, History } from 'lucide-react';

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
    <header className="sticky top-0 z-40 w-full border-b border-[var(--nav-border)] bg-[var(--nav-bg)] backdrop-blur-md transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        {/* Top Bar */}
        <div className="h-14 sm:h-16 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('test')}
              className="flex items-center gap-2 text-left group"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/30 group-hover:bg-blue-500 transition-colors shrink-0">
                <Activity className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
              </div>
              <div className="truncate">
                <span className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)] block leading-tight">
                  NetPulse
                </span>
                <span className="text-[10px] text-[var(--text-muted)] font-medium block leading-none hidden sm:block">
                  Internet Speed & Diagnostics
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Links (>= 640px) */}
          <nav className="hidden sm:flex items-center gap-1.5 md:gap-2">
            {navItems.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs md:text-sm font-semibold transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {tab.labelDesktop}
              </button>
            ))}
          </nav>

          {/* Right Tools (Online indicator & Theme toggle) */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-main)] text-[11px] font-medium text-[var(--text-secondary)]">
              <span
                className={`w-2 h-2 rounded-full ${
                  browserInfo.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="text-[10px] sm:text-xs">
                {browserInfo.isOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative p-1.5 sm:p-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] active:scale-95 border border-[var(--border-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all duration-200 cursor-pointer overflow-hidden shadow-xs"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              <div key={theme} className="animate-theme-icon flex items-center justify-center">
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]" />
                ) : (
                  <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 drop-shadow-[0_0_6px_rgba(79,70,229,0.25)]" />
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Segmented Control (< 640px) */}
        {/* Perfectly fits 320px–430px with 0 overflow and 0 horizontal scrolling */}
        <div className="sm:hidden pb-2.5 pt-0.5">
          <nav className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--nav-mobile-bg)] border border-[var(--border-main)]">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
