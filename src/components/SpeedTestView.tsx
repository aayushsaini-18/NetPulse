import React from 'react';
import { useNetwork } from '../context/NetworkContext';
import { getRatingColor } from '../services/scoringEngine';
import {
  ArrowDown,
  ArrowUp,
  Activity,
  Zap,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';

interface SpeedTestViewProps {
  onViewQuality: () => void;
}

export const SpeedTestView: React.FC<SpeedTestViewProps> = ({ onViewQuality }) => {
  const {
    stage,
    statusText,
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

  // Dynamic gauge values, labels, units, and progress
  let stageEyebrow = 'READY';
  let gaugeValue = '--';
  let gaugeUnit = 'Mbps';
  let gaugeColor = '#3B82F6';
  let gaugeTrackRatio = 0;

  const currentProgress = metrics.phaseProgress || 0;

  if (stage === 'download') {
    stageEyebrow = 'TESTING DOWNLOAD';
    gaugeValue =
      metrics.downloadCurrent >= 100
        ? metrics.downloadCurrent.toFixed(0)
        : metrics.downloadCurrent > 0
        ? metrics.downloadCurrent.toFixed(1)
        : '0.0';
    gaugeUnit = 'Mbps';
    gaugeColor = '#10B981'; // emerald
    gaugeTrackRatio = Math.min(1, Math.max(0.02, metrics.downloadCurrent / 250));
  } else if (stage === 'upload') {
    stageEyebrow = 'TESTING UPLOAD';
    gaugeValue =
      metrics.uploadCurrent >= 100
        ? metrics.uploadCurrent.toFixed(0)
        : metrics.uploadCurrent > 0
        ? metrics.uploadCurrent.toFixed(1)
        : '0.0';
    gaugeUnit = 'Mbps';
    gaugeColor = '#8B5CF6'; // purple
    gaugeTrackRatio = Math.min(1, Math.max(0.02, metrics.uploadCurrent / 250));
  } else if (stage === 'latency') {
    stageEyebrow = 'TESTING HTTP LATENCY';
    gaugeValue = metrics.ping > 0 ? `${metrics.ping}` : '--';
    gaugeUnit = 'ms';
    gaugeColor = '#F59E0B'; // amber
    gaugeTrackRatio = Math.min(1, Math.max(0.05, currentProgress / 100));
  } else if (stage === 'analyzing') {
    stageEyebrow = 'ANALYZING';
    const val = metrics.downloadAvg || metrics.downloadSpeed;
    gaugeValue = val >= 100 ? val.toFixed(0) : val > 0 ? val.toFixed(1) : '--';
    gaugeUnit = 'Mbps';
    gaugeColor = '#3B82F6'; // blue
    gaugeTrackRatio = 1;
  } else if (isCompleted) {
    stageEyebrow = 'FINAL SPEED';
    const val = metrics.downloadAvg || metrics.downloadSpeed;
    gaugeValue = val >= 100 ? val.toFixed(0) : val > 0 ? val.toFixed(1) : '--';
    gaugeUnit = 'Mbps';
    gaugeColor = score ? getRatingColor(score.rating).hex : '#3B82F6';
    gaugeTrackRatio = 0.8;
  } else if (isError) {
    stageEyebrow = 'ERROR';
    gaugeValue = '--';
    gaugeUnit = 'Mbps';
    gaugeColor = '#F43F5E';
    gaugeTrackRatio = 0;
  }

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4 sm:space-y-6 pt-1 sm:pt-4 pb-8 overflow-hidden">
      {/* 1. Header & Short Description (Compact on Mobile to guarantee above-fold CTA) */}
      <div className="text-center space-y-1 px-2">
        <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
          Internet Speed Test
        </h1>
        <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] max-w-sm sm:max-w-md mx-auto leading-normal">
          Real sustained bandwidth streaming, live throughput, and multi-sample latency telemetry.
        </p>
      </div>

      {/* Error Alert */}
      {isError && errorMessage && (
        <div className="w-full p-3.5 sm:p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-300 text-xs sm:text-sm flex items-start gap-3 animate-in fade-in">
          <AlertTriangle className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5 flex-1 min-w-0">
            <h4 className="font-bold text-rose-600 dark:text-rose-200 text-xs sm:text-sm">
              Speed test temporarily unavailable
            </h4>
            <p className="text-rose-600/90 dark:text-rose-300/90 text-xs leading-relaxed break-words">{errorMessage}</p>
            <button
              onClick={startSpeedTest}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-bold transition-colors mt-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Test</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Primary Speed Section: Gauge + IMMEDIATE Start Button (Above the Fold) */}
      <div className="w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--border-main)] p-4 sm:p-8 shadow-xl flex flex-col items-center box-border relative overflow-hidden transition-colors duration-200">
        {/* Subtle glow */}
        <div className="absolute w-48 h-48 sm:w-60 sm:h-60 rounded-full bg-[var(--gauge-glow)] blur-3xl pointer-events-none" />

        {/* Speed Gauge (Sized strictly to keep START TEST above fold on 360x800 & 375x812) */}
        <div className="relative w-44 h-44 sm:w-56 sm:h-56 max-w-full flex items-center justify-center select-none my-1">
          <svg
            className="w-full h-full transform -rotate-90 overflow-visible"
            viewBox="0 0 100 100"
          >
            {/* Background track */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="var(--gauge-bg-circle)"
              strokeWidth="6"
            />
            {/* Active progress track */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke={gaugeColor}
              strokeWidth="6.5"
              strokeDasharray={2 * Math.PI * 40}
              strokeDashoffset={2 * Math.PI * 40 * (1 - gaugeTrackRatio)}
              strokeLinecap="round"
              className="transition-all duration-150 ease-out"
            />
          </svg>

          {/* Center Speed Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2 select-none">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-0.5">
              {stageEyebrow}
            </span>

            <div className="text-3xl sm:text-5xl font-black font-mono tracking-tight text-[var(--text-primary)] tabular-nums leading-none">
              {gaugeValue}
            </div>

            <span className="text-[10px] sm:text-xs font-semibold text-[var(--text-muted)] mt-1 uppercase tracking-wider">
              {gaugeUnit}
            </span>
          </div>
        </div>

        {/* Phase Progress Bar (During active test) */}
        {isTesting && (
          <div className="w-full max-w-xs sm:max-w-sm mt-2 mb-1 px-2 space-y-1.5 animate-in fade-in">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[var(--text-secondary)] font-medium">
                {stage === 'download' && 'Testing Download'}
                {stage === 'upload' && 'Testing Upload'}
                {stage === 'latency' && 'Measuring Latency'}
                {stage === 'analyzing' && 'Analyzing Connection'}
              </span>
              <span className="font-mono text-xs font-bold text-blue-500 dark:text-blue-400">
                {stage === 'latency'
                  ? `${metrics.latencySamplesTested ?? Math.min(15, Math.max(1, Math.round((currentProgress / 100) * 15)))} / ${metrics.latencySamplesTotal ?? 15}`
                  : `${currentProgress}%`}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden p-0.5 border border-[var(--border-main)]">
              <div
                className={`h-full rounded-full transition-all duration-150 ease-out ${
                  stage === 'download'
                    ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                    : stage === 'upload'
                    ? 'bg-purple-500 shadow-sm shadow-purple-500/50'
                    : stage === 'latency'
                    ? 'bg-amber-500 shadow-sm shadow-amber-500/50'
                    : 'bg-blue-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(3, currentProgress))}%` }}
              />
            </div>
          </div>
        )}

        {/* 3. PRIMARY ACTION BUTTON — PLACED IMMEDIATELY UNDER GAUGE (ABOVE THE FOLD) */}
        <div className="mt-3 w-full max-w-xs flex items-center gap-2">
          {isTesting ? (
            <button
              onClick={cancelSpeedTest}
              className="w-full py-3 sm:py-3.5 px-6 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 dark:text-rose-400 font-bold text-xs sm:text-sm tracking-wider border border-rose-500/30 flex items-center justify-center gap-2 transition-all active:scale-[0.98] min-h-[48px] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>TESTING... (CANCEL)</span>
            </button>
          ) : (
            <button
              onClick={startSpeedTest}
              className="w-full py-3 sm:py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-extrabold text-sm sm:text-base tracking-wider shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all active:scale-[0.98] min-h-[48px] cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>{isCompleted ? '⚡ TEST AGAIN' : '⚡ START TEST'}</span>
            </button>
          )}

          {isCompleted && (
            <button
              onClick={resetSpeedTest}
              className="p-3 sm:p-3.5 rounded-2xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] border border-[var(--border-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors min-h-[48px] min-w-[48px] flex items-center justify-center shrink-0 cursor-pointer"
              title="Reset"
              aria-label="Reset test"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Test status text below the button */}
        <div className="text-center mt-2">
          <span className="text-[11px] text-[var(--text-muted)] font-medium">
            {isIdle && 'Tap START TEST to run real 7.5s sustained measurement'}
            {isTesting && 'Measuring network throughput live in browser'}
            {isCompleted && 'Test finished · Results saved locally'}
          </span>
        </div>

        {/* 4. RESULT CARDS — Consistently structured, easy to read, visible in all states */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl mt-5 pt-5 border-t border-[var(--border-main)]">
          {/* Card 1: DOWNLOAD */}
          <div
            className={`p-4 rounded-2xl transition-all duration-200 text-left space-y-2 border ${
              stage === 'download'
                ? 'bg-[var(--bg-card)] border-emerald-500/50 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/20'
                : 'bg-[var(--bg-subtle)]/70 border-[var(--border-main)]'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>DOWNLOAD</span>
              </span>
              {stage === 'download' ? (
                <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                  Testing
                </span>
              ) : (
                <span className="text-[10px] text-[var(--text-muted)] font-mono">
                  {metrics.downloadAvg > 0 ? '7.5s sustained' : '--'}
                </span>
              )}
            </div>

            {/* Primary Value */}
            <div className="flex items-baseline justify-between pt-0.5">
              <span className="text-xs text-[var(--text-secondary)] font-medium">
                {stage === 'download' ? 'Current Speed:' : 'Final (Avg):'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-xl sm:text-2xl font-black text-[var(--text-primary)] tabular-nums">
                  {stage === 'download'
                    ? metrics.downloadCurrent > 0
                      ? metrics.downloadCurrent.toFixed(1)
                      : '0.0'
                    : metrics.downloadAvg > 0
                    ? metrics.downloadAvg.toFixed(1)
                    : '--'}
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-[var(--text-muted)]">Mbps</span>
              </div>
            </div>

            {/* Sub-Metrics Footer */}
            <div className="pt-2 border-t border-[var(--border-main)] grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="bg-[var(--bg-card)] px-2 py-1 rounded-lg border border-[var(--border-main)]">
                <span className="text-[var(--text-muted)] block text-[9px] uppercase tracking-wider">Current</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {stage === 'download'
                    ? `${metrics.downloadCurrent.toFixed(1)} Mbps`
                    : metrics.downloadAvg > 0
                    ? `${metrics.downloadAvg.toFixed(1)} Mbps`
                    : '--'}
                </span>
              </div>
              <div className="bg-[var(--bg-card)] px-2 py-1 rounded-lg border border-[var(--border-main)] text-right">
                <span className="text-[var(--text-muted)] block text-[9px] uppercase tracking-wider">Peak</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {metrics.downloadPeak > 0 ? `${metrics.downloadPeak.toFixed(1)} Mbps` : '--'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: UPLOAD */}
          <div
            className={`p-4 rounded-2xl transition-all duration-200 text-left space-y-2 border ${
              stage === 'upload'
                ? 'bg-[var(--bg-card)] border-purple-500/50 shadow-lg shadow-purple-500/10 ring-1 ring-purple-500/20'
                : 'bg-[var(--bg-subtle)]/70 border-[var(--border-main)]'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5 uppercase tracking-wider">
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>UPLOAD</span>
              </span>
              {stage === 'upload' ? (
                <span className="flex items-center gap-1 text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 dark:bg-purple-400 animate-pulse" />
                  Testing
                </span>
              ) : (
                <span className="text-[10px] text-[var(--text-muted)] font-mono">
                  {metrics.uploadAvg > 0 ? '7.5s sustained' : '--'}
                </span>
              )}
            </div>

            {/* Primary Value */}
            <div className="flex items-baseline justify-between pt-0.5">
              <span className="text-xs text-[var(--text-secondary)] font-medium">
                {stage === 'upload' ? 'Current Speed:' : 'Final (Avg):'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-xl sm:text-2xl font-black text-[var(--text-primary)] tabular-nums">
                  {stage === 'upload'
                    ? metrics.uploadCurrent > 0
                      ? metrics.uploadCurrent.toFixed(1)
                      : '0.0'
                    : metrics.uploadAvg > 0
                    ? metrics.uploadAvg.toFixed(1)
                    : '--'}
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-[var(--text-muted)]">Mbps</span>
              </div>
            </div>

            {/* Sub-Metrics Footer */}
            <div className="pt-2 border-t border-[var(--border-main)] grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="bg-[var(--bg-card)] px-2 py-1 rounded-lg border border-[var(--border-main)]">
                <span className="text-[var(--text-muted)] block text-[9px] uppercase tracking-wider">Current</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {stage === 'upload'
                    ? `${metrics.uploadCurrent.toFixed(1)} Mbps`
                    : metrics.uploadAvg > 0
                    ? `${metrics.uploadAvg.toFixed(1)} Mbps`
                    : '--'}
                </span>
              </div>
              <div className="bg-[var(--bg-card)] px-2 py-1 rounded-lg border border-[var(--border-main)] text-right">
                <span className="text-[var(--text-muted)] block text-[9px] uppercase tracking-wider">Peak</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {metrics.uploadPeak > 0 ? `${metrics.uploadPeak.toFixed(1)} Mbps` : '--'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: LATENCY */}
          <div
            className={`p-4 rounded-2xl transition-all duration-200 text-left space-y-2 border ${
              stage === 'latency'
                ? 'bg-[var(--bg-card)] border-amber-500/50 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/20'
                : 'bg-[var(--bg-subtle)]/70 border-[var(--border-main)]'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                <Activity className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>HTTP LATENCY</span>
              </span>
              {stage === 'latency' ? (
                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
                  Testing
                </span>
              ) : (
                <span className="text-[10px] text-[var(--text-muted)] font-mono">
                  {metrics.ping > 0 ? '15 samples' : '--'}
                </span>
              )}
            </div>

            {/* Primary Value */}
            <div className="flex items-baseline justify-between pt-0.5">
              <span className="text-xs text-[var(--text-secondary)] font-medium">HTTP RTT (Avg):</span>
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-xl sm:text-2xl font-black text-[var(--text-primary)] tabular-nums">
                  {metrics.ping > 0
                    ? `${metrics.ping}`
                    : stage === 'latency'
                    ? 'Measuring...'
                    : '--'}
                </span>
                {metrics.ping > 0 && (
                  <span className="text-[10px] sm:text-xs font-bold text-[var(--text-muted)]">ms</span>
                )}
              </div>
            </div>

            {/* Sub-Metrics Footer */}
            <div className="pt-2 border-t border-[var(--border-main)] grid grid-cols-3 gap-1.5 text-[11px] font-mono text-center">
              <div className="bg-[var(--bg-card)] px-1.5 py-1 rounded-lg border border-[var(--border-main)]">
                <span className="text-[var(--text-muted)] block text-[9px] uppercase tracking-wider">Min</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {metrics.pingMin > 0 ? `${metrics.pingMin}ms` : '--'}
                </span>
              </div>
              <div className="bg-[var(--bg-card)] px-1.5 py-1 rounded-lg border border-[var(--border-main)]">
                <span className="text-[var(--text-muted)] block text-[9px] uppercase tracking-wider">Max</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {metrics.pingMax > 0 ? `${metrics.pingMax}ms` : '--'}
                </span>
              </div>
              <div className="bg-[var(--bg-card)] px-1.5 py-1 rounded-lg border border-[var(--border-main)]">
                <span className="text-[var(--text-muted)] block text-[9px] uppercase tracking-wider">Jitter</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {metrics.jitter > 0 ? `${metrics.jitter.toFixed(1)}ms` : '--'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Completion Summary Score Card (Shown when test completes) */}
      {isCompleted && score && (
        <div className="w-full p-4 sm:p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-main)] space-y-4 shadow-xl animate-in fade-in transition-colors duration-200">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  getRatingColor(score.rating).bg
                } ${getRatingColor(score.rating).text}`}
              >
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Connection Score
                </span>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-2xl sm:text-3xl font-black font-mono text-[var(--text-primary)]">
                    {score.overallScore}{' '}
                    <span className="text-sm font-normal text-[var(--text-muted)]">/ 100</span>
                  </h3>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full ${
                      getRatingColor(score.rating).badgeBg
                    }`}
                  >
                    {score.rating} Connection
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onViewQuality}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs tracking-wide transition-colors flex items-center justify-center gap-1.5 min-h-[40px] cursor-pointer"
            >
              <span>View 8 Use-Case Recommendations</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-subtle)] p-3 sm:p-3.5 rounded-2xl border border-[var(--border-main)]">
            {score.summary}
          </p>

          {/* Sub-score grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
              <span className="text-[var(--text-muted)] text-[10px] font-medium block">Speed Score</span>
              <span className="font-mono font-bold text-[var(--text-primary)] text-sm sm:text-base">
                {score.speedScore}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
              <span className="text-[var(--text-muted)] text-[10px] font-medium block">Upload Score</span>
              <span className="font-mono font-bold text-[var(--text-primary)] text-sm sm:text-base">
                {score.uploadScore}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
              <span className="text-[var(--text-muted)] text-[10px] font-medium block">Latency Score</span>
              <span className="font-mono font-bold text-[var(--text-primary)] text-sm sm:text-base">
                {score.latencyScore}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
              <span className="text-[var(--text-muted)] text-[10px] font-medium block">Stability</span>
              <span className="font-mono font-bold text-[var(--text-primary)] text-sm sm:text-base">
                {metrics.stability}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 6. In-Page Live Speed Monitor Section (Placed safely BELOW the main speed test) */}
      <div className="w-full p-4 sm:p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-main)] space-y-3.5 shadow-sm transition-colors duration-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              Live In-Page Speed Monitor
            </h3>
            <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5">
              Continuously displays live network throughput in the browser tab while NetPulse is open.
            </p>
          </div>

          <button
            onClick={() => setIsLiveMonitorEnabled(!isLiveMonitorEnabled)}
            className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] flex items-center justify-center cursor-pointer ${
              isLiveMonitorEnabled
                ? 'bg-emerald-500 text-white dark:text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-main)]'
            }`}
          >
            {isLiveMonitorEnabled ? 'Monitor Active (ON)' : 'Enable Live Monitor'}
          </button>
        </div>

        {isLiveMonitorEnabled && (
          <div className="p-3 sm:p-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-main)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-in fade-in">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                <span className="text-xs text-[var(--text-secondary)] font-medium">Throughput:</span>
              </div>
              <div className="flex items-center gap-3 sm:gap-4 text-xs font-mono font-bold">
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>{liveThroughput.downloadMbps.toFixed(1)} Mbps</span>
                </span>
                <span className="text-purple-600 dark:text-purple-400 flex items-center gap-1">
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>{liveThroughput.uploadMbps.toFixed(1)} Mbps</span>
                </span>
              </div>
            </div>

            <span className="text-[10px] sm:text-[11px] text-[var(--text-muted)] self-end sm:self-auto">
              Updating every 800ms
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
