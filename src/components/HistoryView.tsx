import React, { useState } from 'react';
import { useNetwork } from '../context/NetworkContext';
import { getRatingColor } from '../services/scoringEngine';
import {
  History,
  Trash2,
  FileSpreadsheet,
  FileJson,
  ArrowDown,
  ArrowUp,
  Activity,
  Calendar,
  Sparkles,
} from 'lucide-react';

export const HistoryView: React.FC = () => {
  const { history, deleteHistoryItem, clearHistory, exportHistory } = useNetwork();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  return (
    <div className="w-full max-w-4xl mx-auto py-2 sm:py-4 space-y-6 overflow-hidden px-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Speed Test History
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Stored locally in your browser storage ({history.length} records).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportHistory('csv')}
            disabled={history.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-main)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 transition-colors min-h-[36px] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => exportHistory('json')}
            disabled={history.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-main)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 transition-colors min-h-[36px] cursor-pointer"
          >
            <FileJson className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={() => setShowClearConfirm(true)}
            disabled={history.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 disabled:opacity-40 transition-colors min-h-[36px] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-main)] text-center space-y-3 shadow-sm transition-colors duration-200">
          <History className="w-10 h-10 text-[var(--text-dim)] mx-auto" />
          <h3 className="text-base font-bold text-[var(--text-primary)]">No Speed Tests Recorded</h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-sm mx-auto">
            Run a speed test to track your bandwidth, latency, and connection score over time.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => {
            const colors = getRatingColor(item.rating);
            const date = new Date(item.timestamp);

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-main)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[var(--border-strong)] transition-colors shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {date.toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="text-[10px] text-[var(--text-dim)] font-mono">
                      · {item.connectionType}
                    </span>
                  </div>

                  {/* Throughput badges */}
                  <div className="flex items-center gap-4 text-xs pt-1">
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>{item.download.toFixed(1)} Mbps</span>
                    </span>

                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>{item.upload.toFixed(1)} Mbps</span>
                    </span>

                    <span className="font-mono text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" />
                      <span>{item.ping} ms</span>
                    </span>

                    <span className="font-mono text-[var(--text-secondary)] hidden sm:inline">
                      Jitter: {item.jitter.toFixed(1)} ms
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <div className="text-right">
                    <span className="text-[10px] text-[var(--text-muted)] block uppercase font-bold">
                      Score
                    </span>
                    <span
                      className={`text-sm font-black font-mono px-2.5 py-0.5 rounded-lg ${colors.badgeBg}`}
                    >
                      {item.score} / 100
                    </span>
                  </div>

                  <button
                    onClick={() => deleteHistoryItem(item.id)}
                    className="p-2 rounded-lg text-[var(--text-dim)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--modal-overlay)] backdrop-blur-xs"
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            className="w-full max-w-sm bg-[var(--bg-card)] rounded-3xl p-6 border border-[var(--border-main)] space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-base font-bold text-[var(--text-primary)]">Clear Test History?</h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              This will remove all stored speed test records from your browser's local storage. This action cannot be undone.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] text-[var(--text-secondary)] font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  clearHistory();
                  setShowClearConfirm(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-semibold text-xs hover:bg-rose-500 transition-colors cursor-pointer"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
