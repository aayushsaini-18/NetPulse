import React, { useState } from 'react';
import { useNetwork } from '../context/NetworkContext';
import { getRatingColor } from '../services/scoringEngine';
import { UseCaseRecommendation } from '../types/network';
import {
  Gamepad2,
  PhoneCall,
  PlaySquare,
  Film,
  Share2,
  DownloadCloud,
  CloudUpload,
  Laptop,
  CheckCircle2,
  XCircle,
  X,
  Sparkles,
} from 'lucide-react';

export const QualityAnalysisView: React.FC = () => {
  const { useCases, stage } = useNetwork();
  const [selectedCase, setSelectedCase] = useState<UseCaseRecommendation | null>(null);

  const getIcon = (iconName: string) => {
    const props = { className: 'w-5 h-5' };
    switch (iconName) {
      case 'Gamepad2':
        return <Gamepad2 {...props} />;
      case 'PhoneCall':
        return <PhoneCall {...props} />;
      case 'PlaySquare':
        return <PlaySquare {...props} />;
      case 'Film':
        return <Film {...props} />;
      case 'Share2':
        return <Share2 {...props} />;
      case 'DownloadCloud':
        return <DownloadCloud {...props} />;
      case 'CloudUpload':
        return <CloudUpload {...props} />;
      case 'Laptop':
        return <Laptop {...props} />;
      default:
        return <Sparkles {...props} />;
    }
  };

  const isCompleted = stage === 'completed';

  return (
    <div className="w-full space-y-8 py-2 sm:py-4 overflow-hidden">
      {/* Header */}
      <div className="space-y-2 border-b border-[var(--ink-faint)] pb-5">
        <div className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
          Module 02 · Suitability Matrix
        </div>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[var(--ink)] [text-wrap:balance]">
          What Is This Network Good For?
        </h2>
        <p className="text-sm text-[var(--ink-dim)] max-w-2xl leading-relaxed">
          Suitability evaluated from your actual speed test metrics: download throughput, upload throughput, HTTP latency, jitter, and connection stability.
        </p>
      </div>

      {!isCompleted && useCases.length === 0 ? (
        <div className="p-10 sm:p-14 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[var(--bg)] border border-[var(--ink-faint)] text-[var(--accent)] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-[var(--ink)]">No Test Completed Yet</h3>
          <p className="text-sm text-[var(--ink-dim)] max-w-md mx-auto leading-relaxed">
            Run a sustained speed test from the Speed Test tab to automatically benchmark your network against real thresholds for gaming, 4K streaming, remote work, and video calls.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {useCases.map((item) => {
            const colors = getRatingColor(item.rating);

            return (
              <div
                key={item.id}
                onClick={() => setSelectedCase(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedCase(item);
                  }
                }}
                className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] hover:border-[var(--ink)] transition-colors cursor-pointer group flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-lg bg-[var(--bg)] border border-[var(--ink-faint)] ${colors.text}`}>
                      {getIcon(item.iconName)}
                    </div>
                    <span className={`font-mono text-xs font-bold uppercase tracking-wider ${colors.text}`}>
                      {item.rating}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[var(--ink-dim)] mt-1.5 leading-relaxed line-clamp-3">
                      {item.explanation}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[var(--ink-faint)] flex items-center justify-between font-mono text-[11px] text-[var(--ink-muted)] group-hover:text-[var(--ink)]">
                  <span>View thresholds</span>
                  <span>&rarr;</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Threshold Modal */}
      {selectedCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--modal-overlay)] backdrop-blur-xs"
          onClick={() => setSelectedCase(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg)] rounded-xl p-6 shadow-2xl border border-[var(--ink)] space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--ink-faint)]">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--ink-faint)] ${
                    getRatingColor(selectedCase.rating).text
                  }`}
                >
                  {getIcon(selectedCase.iconName)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--ink)]">{selectedCase.title}</h3>
                  <span className={`font-mono text-xs uppercase tracking-wider ${getRatingColor(selectedCase.rating).text} font-bold`}>
                    {selectedCase.rating} Performance
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSelectedCase(null)}
                className="p-1.5 rounded-lg text-[var(--ink-dim)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[var(--ink-dim)] leading-relaxed bg-[var(--surface)] p-4 rounded-xl border border-[var(--ink-faint)]">
              {selectedCase.explanation}
            </p>

            <div className="space-y-2.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--accent)] block">
                Evaluated Parameters
              </span>
              <div className="divide-y divide-[var(--ink-faint)] rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] px-4">
                {selectedCase.detailedRequirements.map((req, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-3 text-xs gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {req.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      )}
                      <span className="font-medium text-[var(--ink)] truncate">{req.label}</span>
                    </div>

                    <div className="text-right font-mono shrink-0">
                      <span className="text-[var(--ink)] font-semibold tabular-nums">{req.actual}</span>
                      <span className="text-[var(--ink-muted)] text-[11px] ml-1.5 font-normal">
                        (min: {req.required})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <button
                onClick={() => setSelectedCase(null)}
                className="w-full py-3 rounded-full bg-[var(--ink)] hover:bg-[var(--accent)] text-[var(--bg)] hover:text-white font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
