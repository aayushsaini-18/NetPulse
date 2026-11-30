import React, { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { NetworkProvider, useNetwork } from './context/NetworkContext';
import { Navbar } from './components/Navbar';
import { OfflineBanner } from './components/OfflineBanner';
import { SpeedTestView } from './components/SpeedTestView';
import { QualityAnalysisView } from './components/QualityAnalysisView';
import { NetworkDiagnosticsView } from './components/NetworkDiagnosticsView';
import { HistoryView } from './components/HistoryView';
import { ArrowUpRight } from 'lucide-react';

function WebApp() {
  const [activeTab, setActiveTab] = useState<'test' | 'quality' | 'diagnostics' | 'history'>('test');
  const { toastMessage, dismissToast } = useNetwork();
  const { theme } = useTheme();

  // Ensure theme-transition is toggled on document root for smooth animated transition
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-transition');
    const timer = setTimeout(() => {
      root.classList.remove('theme-transition');
    }, 400);
    return () => {
      clearTimeout(timer);
    };
  }, [theme]);

  return (
    <div className="w-full max-w-full overflow-x-hidden min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors duration-200 flex flex-col antialiased selection:bg-[var(--accent)] selection:text-white">
      {/* Non-intrusive, theme-aware offline detection banner at the top of the UI */}
      <OfflineBanner />

      {/* Editorial Top Header */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          onClick={dismissToast}
          className="fixed top-16 sm:top-20 right-3 sm:right-6 z-50 max-w-[90vw] sm:max-w-md p-3.5 sm:p-4 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] shadow-lg text-xs font-mono text-[var(--ink)] flex items-center justify-between gap-3 cursor-pointer"
        >
          <span className="break-words">{toastMessage}</span>
          <span className="text-[11px] text-[var(--accent)] underline shrink-0 font-semibold">Dismiss</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 overflow-hidden box-border flex flex-col justify-center">
        {activeTab === 'test' && (
          <SpeedTestView onViewQuality={() => setActiveTab('quality')} />
        )}
        {activeTab === 'quality' && <QualityAnalysisView />}
        {activeTab === 'diagnostics' && <NetworkDiagnosticsView />}
        {activeTab === 'history' && <HistoryView />}
      </main>

      {/* Editorial Footer */}
      <footer className="w-full border-t border-[var(--ink-faint)] bg-[var(--bg)] py-5 sm:py-6 px-4 sm:px-8 transition-colors duration-200">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-xs text-[var(--ink-dim)]">
          <div>NetPulse • Internet Speed &amp; Diagnostics</div>

          <div>
            <span>Designed &amp; Developed by</span>{' '}
            <a
              href="https://instagram.com/built.by.aayush"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-1 font-semibold text-[var(--ink)] transition-colors duration-200 hover:text-[var(--accent)] ml-0.5"
            >
              <span>Aayush Saini</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 inline-block" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export { ThemeProvider, useTheme };

export default function App() {
  return (
    <ThemeProvider>
      <NetworkProvider>
        <WebApp />
      </NetworkProvider>
    </ThemeProvider>
  );
}
