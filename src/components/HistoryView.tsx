import React, { useState, useEffect } from 'react';
import { useNetwork } from '../context/NetworkContext';
import { getRatingColor } from '../services/scoringEngine';
import { SpeedTestCompareChart } from './SpeedTestCompareChart';
import { HistorySpeedChart } from './HistorySpeedChart';
import {
  History,
  Trash2,
  FileSpreadsheet,
  FileJson,
  ArrowDown,
  ArrowUp,
  Activity,
  ArrowLeftRight,
  Info,
} from 'lucide-react';

export const HistoryView: React.FC = () => {
  const { history, deleteHistoryItem, clearHistory, exportHistory } = useNetwork();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [selectedIdA, setSelectedIdA] = useState<string>('');
  const [selectedIdB, setSelectedIdB] = useState<string>('');

  // Keep selected IDs in sync with history
  useEffect(() => {
    if (history.length >= 1) {
      if (!selectedIdA || !history.some((h) => h.id === selectedIdA)) {
        setSelectedIdA(history[0].id);
      }
    }
    if (history.length >= 2) {
      if (
        !selectedIdB ||
        !history.some((h) => h.id === selectedIdB) ||
        (selectedIdB === selectedIdA && history.length > 1)
      ) {
        const alternative = history.find((h) => h.id !== selectedIdA) || history[1];
        setSelectedIdB(alternative.id);
      }
    }
  }, [history, selectedIdA, selectedIdB]);

  const itemA = history.find((h) => h.id === selectedIdA) || history[0];
  const itemB =
    history.find((h) => h.id === selectedIdB) ||
    history.find((h) => h.id !== itemA?.id) ||
    history[1] ||
    history[0];

  const handleSwap = () => {
    const temp = selectedIdA;
    setSelectedIdA(selectedIdB);
    setSelectedIdB(temp);
  };

  return (
    <div className="w-full py-2 sm:py-4 space-y-8 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 border-b border-[var(--ink-faint)] pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
            Module 04 · Local Archive
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[var(--ink)]">
            Speed Test History
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ink-dim)] font-mono">
            Stored locally in browser storage · {history.length} records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Comparison Mode Toggle */}
          <button
            onClick={() => setIsCompareMode(!isCompareMode)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full border font-mono text-xs font-semibold transition-colors min-h-[38px] cursor-pointer whitespace-nowrap ${
              isCompareMode
                ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]'
                : 'bg-[var(--surface)] border-[var(--ink-faint)] text-[var(--ink)] hover:border-[var(--ink)]'
            }`}
            title="Toggle side-by-side test comparison chart"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Compare</span>
            {history.length >= 2 && (
              <span className="opacity-70 tabular-nums">({history.length})</span>
            )}
          </button>

          <button
            onClick={() => exportHistory('csv')}
            disabled={history.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--surface)] border border-[var(--ink-faint)] font-mono text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-40 transition-colors min-h-[38px] cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>CSV</span>
          </button>
          <button
            onClick={() => exportHistory('json')}
            disabled={history.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--surface)] border border-[var(--ink-faint)] font-mono text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-40 transition-colors min-h-[38px] cursor-pointer whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span>JSON</span>
          </button>
          <button
            onClick={() => setShowClearConfirm(true)}
            disabled={history.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--accent)]/40 font-mono text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:opacity-40 transition-colors min-h-[38px] cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Section */}
      {isCompareMode && (
        <>
          {history.length < 2 ? (
            <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] flex items-start gap-3">
              <Info className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[var(--ink)]">
                  Need at least 2 speed tests to compare
                </h4>
                <p className="text-xs text-[var(--ink-dim)] leading-relaxed">
                  You currently have {history.length} test recorded. Run another speed test to unlock side-by-side comparative charting across bandwidth, latency, jitter, and connection scores.
                </p>
              </div>
            </div>
          ) : (
            itemA &&
            itemB && (
              <SpeedTestCompareChart
                testA={itemA}
                testB={itemB}
                onSwap={handleSwap}
                history={history}
                onSelectA={(id) => setSelectedIdA(id)}
                onSelectB={(id) => setSelectedIdB(id)}
              />
            )
          )}
        </>
      )}

      {history.length === 0 ? (
        <div className="p-12 rounded-xl bg-[var(--surface)] border border-dashed border-[var(--ink-faint)] text-center space-y-3 transition-colors duration-200">
          <History className="w-10 h-10 text-[var(--ink-muted)] mx-auto" />
          <h3 className="text-base font-bold text-[var(--ink)]">No Speed Tests Recorded</h3>
          <p className="text-xs sm:text-sm text-[var(--ink-dim)] max-w-sm mx-auto">
            Run a sustained speed test to track your bandwidth, latency, and connection score over time.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Recharts Bandwidth Trend Line Chart */}
          <HistorySpeedChart history={history} />

          <div className="space-y-3">
          {history.map((item) => {
            const colors = getRatingColor(item.rating);
            const date = new Date(item.timestamp);

            const isSelectedA = isCompareMode && item.id === selectedIdA;
            const isSelectedB = isCompareMode && item.id === selectedIdB;

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 rounded-xl bg-[var(--surface)] border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isSelectedA
                    ? 'border-sky-600 dark:border-sky-400'
                    : isSelectedB
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--ink-faint)] hover:border-[var(--ink-muted)]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    {isSelectedA && (
                      <span className="font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                        [Test A]
                      </span>
                    )}
                    {isSelectedB && (
                      <span className="font-bold uppercase tracking-wider text-[var(--accent)]">
                        [Test B]
                      </span>
                    )}

                    <span className="font-semibold text-[var(--ink)]">
                      {date.toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-dim)]">
                      {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-dim)]">{item.connectionType}</span>
                  </div>

                  {/* Throughput readouts */}
                  <div className="flex flex-wrap items-center gap-4 text-xs pt-0.5 font-mono tabular-nums">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>{item.download.toFixed(1)} Mbps</span>
                    </span>

                    <span className="font-semibold text-[var(--ink)] flex items-center gap-1">
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>{item.upload.toFixed(1)} Mbps</span>
                    </span>

                    <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" />
                      <span>{item.ping} ms</span>
                    </span>

                    <span className="text-[var(--ink-dim)] hidden sm:inline">
                      Jitter: {item.jitter.toFixed(1)} ms
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  {/* Compare Quick Assignment Buttons */}
                  {isCompareMode && !isSelectedA && !isSelectedB && (
                    <div className="flex items-center gap-1.5 mr-1 font-mono">
                      <button
                        onClick={() => setSelectedIdA(item.id)}
                        className="px-2.5 py-1 rounded-full border border-sky-600/40 text-sky-700 dark:text-sky-400 hover:bg-sky-600/10 text-[11px] font-semibold transition-colors cursor-pointer"
                        title="Assign as Test A"
                      >
                        Set A
                      </button>
                      <button
                        onClick={() => setSelectedIdB(item.id)}
                        className="px-2.5 py-1 rounded-full border border-[var(--accent)]/40 text-[var(--accent)] hover:bg-[var(--accent)]/10 text-[11px] font-semibold transition-colors cursor-pointer"
                        title="Assign as Test B"
                      >
                        Set B
                      </button>
                    </div>
                  )}

                  <div className="text-right font-mono">
                    <span className="text-[10px] text-[var(--ink-muted)] block uppercase tracking-wider">
                      Score
                    </span>
                    <span className={`text-sm font-bold tabular-nums ${colors.text}`}>
                      {item.score} / 100
                    </span>
                  </div>

                  <button
                    onClick={() => deleteHistoryItem(item.id)}
                    className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg)] transition-colors cursor-pointer"
                    title="Delete record"
                    aria-label="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--modal-overlay)] backdrop-blur-xs"
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            className="w-full max-w-sm bg-[var(--bg)] rounded-xl p-6 border border-[var(--ink)] space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-base font-bold text-[var(--ink)]">Clear Test History?</h4>
            <p className="text-xs text-[var(--ink-dim)] leading-relaxed">
              This will remove all stored speed test records from your browser's local storage. This action cannot be undone.
            </p>
            <div className="flex gap-2.5 pt-2 font-mono">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--ink)] font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  clearHistory();
                  setShowClearConfirm(false);
                }}
                className="flex-1 py-2.5 rounded-full bg-[var(--accent)] text-white font-semibold text-xs hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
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
