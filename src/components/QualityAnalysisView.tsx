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
  HelpCircle,
  X,
  Sparkles,
} from 'lucide-react';

export const QualityAnalysisView: React.FC = () => {
  const { useCases, metrics, stage } = useNetwork();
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
    <div className="w-full max-w-5xl mx-auto py-2 sm:py-4 space-y-6 overflow-hidden">
      {/* Header */}
      <div className="px-1">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          What Is This Network Good For?
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl leading-relaxed">
          Suitability evaluated from your actual speed test metrics: download throughput, upload throughput, ping, jitter, and connection stability.
        </p>
      </div>

      {!isCompleted && useCases.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-main)] text-center space-y-3 shadow-sm transition-colors duration-200">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-500 dark:text-blue-400 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">No Test Completed Yet</h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Run a speed test from the main tab to automatically benchmark your network against real thresholds for gaming, 4K streaming, remote work, and video calls.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {useCases.map((item) => {
            const colors = getRatingColor(item.rating);

            return (
              <div
                key={item.id}
                onClick={() => setSelectedCase(item)}
                role="button"
                tabIndex={0}
                className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-main)] hover:border-[var(--border-strong)] transition-all cursor-pointer group flex flex-col justify-between shadow-sm hover:shadow-lg active:scale-[0.99]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div
                      className={`p-2.5 rounded-xl ${colors.bg} ${colors.text} transition-transform group-hover:scale-105`}
                    >
                      {getIcon(item.iconName)}
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${colors.badgeBg}`}
                    >
                      {item.rating}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed line-clamp-3">
                      {item.explanation}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-[var(--border-main)] flex items-center justify-between text-[11px] text-[var(--text-muted)] font-medium">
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
            className="w-full max-w-md bg-[var(--bg-card)] rounded-3xl p-6 shadow-2xl border border-[var(--border-main)] space-y-4 animate-in fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-main)]">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-2xl ${getRatingColor(selectedCase.rating).bg} ${
                    getRatingColor(selectedCase.rating).text
                  }`}
                >
                  {getIcon(selectedCase.iconName)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{selectedCase.title}</h3>
                  <span className={`text-xs ${getRatingColor(selectedCase.rating).text} font-bold`}>
                    {selectedCase.rating} Performance
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSelectedCase(null)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-subtle)] p-4 rounded-2xl border border-[var(--border-main)]">
              {selectedCase.explanation}
            </p>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Evaluated Parameters
              </span>
              <div className="space-y-2">
                {selectedCase.detailedRequirements.map((req, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)] text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {req.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                      )}
                      <span className="font-medium text-[var(--text-primary)]">{req.label}</span>
                    </div>

                    <div className="text-right font-mono">
                      <span className="text-[var(--text-primary)] font-bold">{req.actual}</span>
                      <span className="text-[var(--text-muted)] text-[11px] ml-1.5 font-normal">
                        (target: {req.required})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedCase(null)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer transition-colors"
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
