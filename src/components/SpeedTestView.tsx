import React from 'react';
import { useNetwork } from '../context/NetworkContext';
import { getRatingColor } from '../services/scoringEngine';
import {
  ArrowDown,
  ArrowUp,
  RotateCcw,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';

interface SpeedTestViewProps {
  onViewQuality: () => void;
}

export const SpeedTestView: React.FC<SpeedTestViewProps> = ({ onViewQuality }) => {
  const {
    stage,
    errorMessage,
    metrics,
    score,
    startSpeedTest,
    cancelSpeedTest,
    resetSpeedTest,
    isLiveMonitorEnabled,
    setIsLiveMonitorEnabled,
    liveThroughput,
  } = useNetwork();

  const isTesting =
    stage === 'download' || stage === 'upload' || stage === 'latency' || stage === 'analyzing';
  const isCompleted = stage === 'completed';
  const isError = stage === 'error';
  const isIdle = stage === 'idle';

  // Dynamic hero readout values, labels, and units
  let moduleEyebrow = 'Module 01 · Sustained Test';
  let displayValue = '--';
  let displayUnit = 'Mbps';

  const currentProgress = metrics.phaseProgress || 0;

  if (stage === 'download') {
    moduleEyebrow = 'Stage 01 · Testing Download';
    displayValue =
      metrics.downloadCurrent >= 100
        ? metrics.downloadCurrent.toFixed(0)
        : metrics.downloadCurrent > 0
        ? metrics.downloadCurrent.toFixed(1)
        : '0.0';
    displayUnit = 'Mbps';
  } else if (stage === 'upload') {
    moduleEyebrow = 'Stage 02 · Testing Upload';
    displayValue =
      metrics.uploadCurrent >= 100
        ? metrics.uploadCurrent.toFixed(0)
        : metrics.uploadCurrent > 0
        ? metrics.uploadCurrent.toFixed(1)
        : '0.0';
    displayUnit = 'Mbps';
  } else if (stage === 'latency') {
    moduleEyebrow = 'Stage 03 · Testing HTTP Latency';
    displayValue = metrics.ping > 0 ? `${metrics.ping}` : '--';
    displayUnit = 'ms';
  } else if (stage === 'analyzing') {
    moduleEyebrow = 'Stage 04 · Analyzing Connection';
    const val = metrics.downloadAvg || metrics.downloadSpeed;
    displayValue = val >= 100 ? val.toFixed(0) : val > 0 ? val.toFixed(1) : '--';
    displayUnit = 'Mbps';
  } else if (isCompleted) {
    moduleEyebrow = 'Test Complete · Final Speed';
    const val = metrics.downloadAvg || metrics.downloadSpeed;
    displayValue = val >= 100 ? val.toFixed(0) : val > 0 ? val.toFixed(1) : '--';
    displayUnit = 'Mbps';
  } else if (isError) {
    moduleEyebrow = 'Diagnostic Error · Action Required';
    displayValue = '--';
    displayUnit = 'Mbps';
  }

  return (
    <div className="w-full space-y-10 sm:space-y-12 py-2 sm:py-4">
      {/* Error Alert */}
      {isError && errorMessage && (
        <div className="w-full p-4 sm:p-5 rounded-xl bg-[var(--surface)] border border-[var(--accent)] text-xs sm:text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1 min-w-0">
            <h4 className="font-bold text-[var(--ink)] text-sm">
              Speed test temporarily unavailable
            </h4>
            <p className="text-[var(--ink-dim)] text-xs leading-relaxed break-words font-mono">
              {errorMessage}
            </p>
            <button
              onClick={startSpeedTest}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--ink)] hover:bg-[var(--accent)] text-[var(--bg)] hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Test</span>
            </button>
          </div>
        </div>
      )}

      {/* Primary Asymmetric Editorial Hero Split (Variation 4 Signature Layout) */}
      <section className="grid grid-cols-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_400px] gap-8 lg:gap-14 items-center">
        {/* Left Column: Eyebrow, Oversized Headline, Live Mono Speed Readout & Primary CTA */}
        <div className="space-y-5 sm:space-y-6">
          <div className="font-mono text-[11px] sm:text-xs uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
            {moduleEyebrow}
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-[4.5rem] font-bold leading-[0.94] tracking-[-0.03em] text-[var(--ink)] [text-wrap:balance]">
            Internet Speed
            <br />
            Diagnostics
          </h1>

          {/* Giant Mono Speed Readout */}
          <div className="font-mono text-6xl sm:text-7xl lg:text-[6.5rem] font-semibold leading-none tracking-tight tabular-nums text-[var(--ink)] flex items-baseline flex-wrap pt-1">
            <span>{displayValue}</span>
            <span className="text-2xl sm:text-3xl font-normal text-[var(--ink-dim)] ml-3">
              {displayUnit}
            </span>
          </div>

          {/* Phase Progress Bar (During active test) */}
          {isTesting && (
            <div className="w-full max-w-md space-y-2 pt-1">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-[var(--ink-dim)]">
                  {stage === 'download' && 'Sustained Download Stream'}
                  {stage === 'upload' && 'Sustained Upload Stream'}
                  {stage === 'latency' && 'Measuring HTTP RTT Samples'}
                  {stage === 'analyzing' && 'Computing Suitability Score'}
                </span>
                <span className="font-semibold text-[var(--accent)] tabular-nums">
                  {stage === 'latency'
                    ? `${metrics.latencySamplesTested ?? Math.min(15, Math.max(1, Math.round((currentProgress / 100) * 15)))} / ${metrics.latencySamplesTotal ?? 15}`
                    : `${currentProgress}%`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[var(--ink-faint)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-150 ease-out rounded-full"
                  style={{ width: `${Math.min(100, Math.max(3, currentProgress))}%` }}
                />
              </div>
            </div>
          )}

          {/* Primary Action Button + Optional Reset */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {isTesting ? (
              <button
                onClick={cancelSpeedTest}
                className="px-8 sm:px-10 py-4 rounded-full border-2 border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white font-bold text-xs sm:text-sm tracking-[0.06em] uppercase transition-colors duration-200 cursor-pointer min-h-[52px] whitespace-nowrap"
              >
                Cancel Test
              </button>
            ) : (
              <button
                onClick={startSpeedTest}
                className="px-8 sm:px-10 py-4 rounded-full bg-[var(--ink)] hover:bg-[var(--accent)] text-[var(--bg)] hover:text-white font-bold text-xs sm:text-sm tracking-[0.06em] uppercase transition-colors duration-200 cursor-pointer min-h-[52px] whitespace-nowrap active:scale-[0.99]"
              >
                {isCompleted ? 'Run Test Again' : 'Start Sustained Test'}
              </button>
            )}

            {isCompleted && (
              <button
                onClick={resetSpeedTest}
                className="p-3.5 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--ink-faint)] text-[var(--ink)] transition-colors min-h-[52px] min-w-[52px] flex items-center justify-center cursor-pointer"
                title="Reset test"
                aria-label="Reset test"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quiet Mono Caption */}
          <div className="font-mono text-xs text-[var(--ink-dim)]">
            {isIdle && 'Real 7.5s sustained download & upload streams with 15 HTTP latency samples.'}
            {isTesting && 'Measuring live network throughput in your browser.'}
            {isCompleted && 'Test complete · Results saved locally in browser history.'}
          </div>
        </div>

        {/* Right Column: Stacked Stat Cards (Variation 4 Sidebar) */}
        <aside className="space-y-4 w-full">
          {/* Card 1: Download */}
          <div
            className={`rounded-xl p-5 sm:p-6 bg-[var(--surface)] border transition-colors duration-200 ${
              stage === 'download'
                ? 'border-[var(--accent)]'
                : 'border-[var(--ink-faint)]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
                Download
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-dim)]">
                {stage === 'download'
                  ? 'Testing'
                  : metrics.downloadAvg > 0
                  ? '7.5s sustained'
                  : 'Standby'}
              </span>
            </div>

            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[var(--ink)] tabular-nums">
              {stage === 'download'
                ? metrics.downloadCurrent > 0
                  ? metrics.downloadCurrent.toFixed(1)
                  : '0.0'
                : metrics.downloadAvg > 0
                ? metrics.downloadAvg.toFixed(1)
                : '--'}{' '}
              <span className="text-sm font-normal text-[var(--ink-dim)]">Mbps</span>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-[var(--ink-faint)] font-mono text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Peak
                </span>
                <b className="text-[var(--ink)] tabular-nums">
                  {metrics.downloadPeak > 0 ? `${metrics.downloadPeak.toFixed(1)} Mbps` : '--'}
                </b>
              </div>
              <div className="text-right">
                <span className="block text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Avg
                </span>
                <b className="text-[var(--ink)] tabular-nums">
                  {metrics.downloadAvg > 0 ? `${metrics.downloadAvg.toFixed(1)} Mbps` : '--'}
                </b>
              </div>
            </div>
          </div>

          {/* Card 2: Upload */}
          <div
            className={`rounded-xl p-5 sm:p-6 bg-[var(--surface)] border transition-colors duration-200 ${
              stage === 'upload'
                ? 'border-[var(--accent)]'
                : 'border-[var(--ink-faint)]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
                Upload
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-dim)]">
                {stage === 'upload'
                  ? 'Testing'
                  : metrics.uploadAvg > 0
                  ? '7.5s sustained'
                  : 'Standby'}
              </span>
            </div>

            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[var(--ink)] tabular-nums">
              {stage === 'upload'
                ? metrics.uploadCurrent > 0
                  ? metrics.uploadCurrent.toFixed(1)
                  : '0.0'
                : metrics.uploadAvg > 0
                ? metrics.uploadAvg.toFixed(1)
                : '--'}{' '}
              <span className="text-sm font-normal text-[var(--ink-dim)]">Mbps</span>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-[var(--ink-faint)] font-mono text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Peak
                </span>
                <b className="text-[var(--ink)] tabular-nums">
                  {metrics.uploadPeak > 0 ? `${metrics.uploadPeak.toFixed(1)} Mbps` : '--'}
                </b>
              </div>
              <div className="text-right">
                <span className="block text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Avg
                </span>
                <b className="text-[var(--ink)] tabular-nums">
                  {metrics.uploadAvg > 0 ? `${metrics.uploadAvg.toFixed(1)} Mbps` : '--'}
                </b>
              </div>
            </div>
          </div>

          {/* Card 3: HTTP Latency */}
          <div
            className={`rounded-xl p-5 sm:p-6 bg-[var(--surface)] border transition-colors duration-200 ${
              stage === 'latency'
                ? 'border-[var(--accent)]'
                : 'border-[var(--ink-faint)]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
                HTTP Latency
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-dim)]">
                {stage === 'latency'
                  ? 'Testing'
                  : metrics.ping > 0
                  ? '15 samples'
                  : 'Standby'}
              </span>
            </div>

            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[var(--ink)] tabular-nums">
              {metrics.ping > 0 ? metrics.ping : '--'}{' '}
              <span className="text-sm font-normal text-[var(--ink-dim)]">ms</span>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[var(--ink-faint)] font-mono text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Min
                </span>
                <b className="text-[var(--ink)] tabular-nums">
                  {metrics.pingMin > 0 ? `${metrics.pingMin}ms` : '--'}
                </b>
              </div>
              <div className="text-center">
                <span className="block text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Max
                </span>
                <b className="text-[var(--ink)] tabular-nums">
                  {metrics.pingMax > 0 ? `${metrics.pingMax}ms` : '--'}
                </b>
              </div>
              <div className="text-right">
                <span className="block text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Jitter
                </span>
                <b className="text-[var(--ink)] tabular-nums">
                  {metrics.jitter > 0 ? `${metrics.jitter.toFixed(1)}ms` : '--'}
                </b>
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* Completion Summary Score Card */}
      {isCompleted && score && (
        <section className="w-full p-6 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
                Connection Quality Score
              </div>
              <div className="flex items-baseline gap-3">
                <h3 className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-[var(--ink)]">
                  {score.overallScore}{' '}
                  <span className="text-base font-normal text-[var(--ink-dim)]">/ 100</span>
                </h3>
                <span className={`font-mono text-xs font-bold uppercase tracking-wider ${getRatingColor(score.rating).text}`}>
                  {score.rating} Connection
                </span>
              </div>
            </div>

            <button
              onClick={onViewQuality}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[var(--ink)] hover:bg-[var(--accent)] text-[var(--bg)] hover:text-white font-semibold text-xs tracking-wide transition-colors flex items-center justify-center gap-1.5 min-h-[42px] cursor-pointer whitespace-nowrap"
            >
              <span>View 8 Use-Case Recommendations</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-[var(--ink-dim)] leading-relaxed max-w-3xl">
            {score.summary}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[var(--ink-faint)] font-mono">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] block">
                Speed Score
              </span>
              <span className="text-lg font-semibold text-[var(--ink)] tabular-nums">
                {score.speedScore}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] block">
                Upload Score
              </span>
              <span className="text-lg font-semibold text-[var(--ink)] tabular-nums">
                {score.uploadScore}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] block">
                Latency Score
              </span>
              <span className="text-lg font-semibold text-[var(--ink)] tabular-nums">
                {score.latencyScore}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] block">
                Stability
              </span>
              <span className="text-lg font-semibold text-[var(--ink)] tabular-nums">
                {metrics.stability}%
              </span>
            </div>
          </div>
        </section>
      )}

      {/* In-Page Live Speed Monitor Section */}
      <section className="w-full p-5 sm:p-6 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[var(--ink)]">
              Live In-Page Speed Monitor
            </h3>
            <p className="text-xs text-[var(--ink-dim)] mt-0.5">
              Continuously displays live network throughput in the browser tab while NetPulse is open.
            </p>
          </div>

          <button
            onClick={() => setIsLiveMonitorEnabled(!isLiveMonitorEnabled)}
            className={`w-full sm:w-auto px-5 py-2.5 rounded-full font-mono text-xs font-semibold uppercase tracking-wider transition-colors min-h-[40px] flex items-center justify-center cursor-pointer whitespace-nowrap ${
              isLiveMonitorEnabled
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg)] hover:bg-[var(--ink)] text-[var(--ink)] hover:text-[var(--bg)] border border-[var(--ink-faint)]'
            }`}
          >
            {isLiveMonitorEnabled ? 'Monitor Active (ON)' : 'Enable Live Monitor'}
          </button>
        </div>

        {isLiveMonitorEnabled && (
          <div className="pt-4 border-t border-[var(--ink-faint)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[var(--ink-dim)]">Live Throughput:</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 tabular-nums">
                <ArrowDown className="w-3.5 h-3.5" />
                <span>{liveThroughput.downloadMbps.toFixed(1)} Mbps</span>
              </span>
              <span className="font-semibold text-[var(--ink)] flex items-center gap-1 tabular-nums">
                <ArrowUp className="w-3.5 h-3.5" />
                <span>{liveThroughput.uploadMbps.toFixed(1)} Mbps</span>
              </span>
            </div>

            <span className="text-[11px] text-[var(--ink-muted)]">
              Updating every 800ms
            </span>
          </div>
        )}
      </section>
    </div>
  );
};
