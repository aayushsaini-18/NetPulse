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
    <div className="w-full max-w-full overflow-x-hidden min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] transition-colors duration-200 flex flex-col font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Non-intrusive, theme-aware offline detection banner at the top of the UI */}
      <OfflineBanner />

      {/* Responsive Web Navbar */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          onClick={dismissToast}
          className="fixed top-16 sm:top-20 right-3 sm:right-6 z-50 max-w-[90vw] sm:max-w-md p-3.5 sm:p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-main)] shadow-2xl text-xs text-[var(--text-primary)] flex items-center justify-between cursor-pointer animate-in fade-in slide-in-from-top-2"
        >
          <span className="break-words pr-2">{toastMessage}</span>
          <span className="text-[10px] text-[var(--text-muted)] underline shrink-0">Dismiss</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 overflow-hidden box-border">
        {activeTab === 'test' && (
          <SpeedTestView onViewQuality={() => setActiveTab('quality')} />
        )}
        {activeTab === 'quality' && <QualityAnalysisView />}
        {activeTab === 'diagnostics' && <NetworkDiagnosticsView />}
        {activeTab === 'history' && <HistoryView />}
      </main>

      {/* Polished Minimal Footer & Credit */}
      <footer className="w-full border-t border-[var(--footer-border)] bg-[var(--footer-bg)] py-8 sm:py-10 px-4 text-center transition-colors duration-200">
        <div className="max-w-2xl mx-auto flex flex-col items-center justify-center space-y-2">
          {/* Credit with Subtle Premium Animation */}
          <div className="text-xs sm:text-sm text-[var(--text-secondary)] font-medium">
            <span>Designed & Developed by</span>{' '}
            <a
              href="https://instagram.com/built.by.aayush"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-1 font-bold text-[var(--text-primary)] transition-all duration-300 hover:text-blue-500 ml-0.5"
            >
              <span className="relative z-10 bg-gradient-to-r from-blue-500 via-indigo-400 to-blue-500 bg-clip-text text-transparent group-hover:from-blue-600 group-hover:to-indigo-500 transition-all font-extrabold tracking-tight">
                Aayush Saini
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-blue-500 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 inline-block opacity-80" />
              <span className="absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-gradient-to-r from-blue-500 to-indigo-500 transition-transform duration-300 ease-out group-hover:scale-x-100" />
            </a>
          </div>

          {/* Subtitle / Title */}
          <div className="text-[11px] sm:text-xs text-[var(--text-muted)] tracking-wide font-medium">
            NetPulse • Internet Speed & Diagnostics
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
