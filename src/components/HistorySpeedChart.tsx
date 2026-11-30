import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { SpeedTestHistoryRecord } from '../types/network';
import { TrendingUp, ArrowDown, ArrowUp } from 'lucide-react';

interface HistorySpeedChartProps {
  history: SpeedTestHistoryRecord[];
}

type SeriesFilter = 'both' | 'download' | 'upload';

interface ChartDatum {
  id: string;
  timestamp: number;
  label: string;
  fullDate: string;
  fullTime: string;
  download: number;
  upload: number;
  ping: number;
  connectionType: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: ChartDatum;
  }>;
}

const CustomChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0].payload;

  return (
    <div className="rounded-xl bg-[var(--bg)] border border-[var(--ink)] px-3.5 py-2.5 shadow-xl text-xs space-y-2 min-w-[190px]">
      <div className="border-b border-[var(--ink-faint)] pb-1.5 font-mono">
        <div className="font-bold text-[var(--ink)]">{point.fullDate}</div>
        <div className="text-[11px] text-[var(--ink-dim)]">
          {point.fullTime} · {point.connectionType}
        </div>
      </div>

      <div className="space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--ink-dim)]">
            <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            Download:
          </span>
          <span className="font-bold text-emerald-700 dark:text-emerald-400">
            {point.download.toFixed(1)} Mbps
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--ink-dim)]">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
            Upload:
          </span>
          <span className="font-bold text-[var(--accent)]">
            {point.upload.toFixed(1)} Mbps
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1 border-t border-[var(--ink-faint)] text-[11px]">
          <span className="text-[var(--ink-muted)]">HTTP Latency:</span>
          <span className="font-semibold text-[var(--ink)]">{point.ping} ms</span>
        </div>
      </div>
    </div>
  );
};

export const HistorySpeedChart: React.FC<HistorySpeedChartProps> = ({ history }) => {
  const [seriesFilter, setSeriesFilter] = useState<SeriesFilter>('both');

  // Sort chronologically (oldest -> newest) for left-to-right time series
  const chartData = useMemo<ChartDatum[]>(() => {
    const sorted = [...history].sort((a, b) => a.timestamp - b.timestamp);
    return sorted.map((item) => {
      const date = new Date(item.timestamp);
      return {
        id: item.id,
        timestamp: item.timestamp,
        label: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        fullDate: date.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        fullTime: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        download: Number(item.download.toFixed(1)),
        upload: Number(item.upload.toFixed(1)),
        ping: item.ping,
        connectionType: item.connectionType,
      };
    });
  }, [history]);

  const summary = useMemo(() => {
    if (chartData.length === 0) {
      return { avgDownload: 0, avgUpload: 0, peakDownload: 0 };
    }
    const sumDl = chartData.reduce((acc, d) => acc + d.download, 0);
    const sumUl = chartData.reduce((acc, d) => acc + d.upload, 0);
    const peakDl = Math.max(...chartData.map((d) => d.download));
    return {
      avgDownload: sumDl / chartData.length,
      avgUpload: sumUl / chartData.length,
      peakDownload: peakDl,
    };
  }, [chartData]);

  if (chartData.length === 0) {
    return null;
  }

  return (
    <section className="w-full rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] p-5 sm:p-6 space-y-5 transition-colors duration-200">
      {/* Header & Series Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--ink-faint)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-[var(--ink)]">
              Bandwidth Trend Over Time
            </h3>
          </div>
          <p className="text-xs text-[var(--ink-dim)]">
            Historical download and upload throughput across {chartData.length} recorded{' '}
            {chartData.length === 1 ? 'test' : 'tests'}.
          </p>
        </div>

        {/* Series Visibility Controls */}
        <div className="flex items-center p-1 rounded-lg bg-[var(--bg)] border border-[var(--ink-faint)] font-mono text-xs self-start sm:self-center">
          <button
            onClick={() => setSeriesFilter('both')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              seriesFilter === 'both'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            Both
          </button>
          <button
            onClick={() => setSeriesFilter('download')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              seriesFilter === 'download'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            Download
          </button>
          <button
            onClick={() => setSeriesFilter('upload')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              seriesFilter === 'upload'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            Upload
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-4 font-mono">
        <div>
          <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)] block">
            Avg Download
          </span>
          <span className="text-base sm:text-lg font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums flex items-center gap-1 mt-0.5">
            <ArrowDown className="w-3.5 h-3.5 shrink-0" />
            {summary.avgDownload.toFixed(1)} Mbps
          </span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)] block">
            Avg Upload
          </span>
          <span className="text-base sm:text-lg font-semibold text-[var(--accent)] tabular-nums flex items-center gap-1 mt-0.5">
            <ArrowUp className="w-3.5 h-3.5 shrink-0" />
            {summary.avgUpload.toFixed(1)} Mbps
          </span>
        </div>

        <div className="text-right sm:text-left">
          <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)] block">
            Peak Download
          </span>
          <span className="text-base sm:text-lg font-semibold text-[var(--ink)] tabular-nums block mt-0.5">
            {summary.peakDownload.toFixed(1)} Mbps
          </span>
        </div>
      </div>

      {/* Recharts Line Chart Container */}
      <div className="rounded-xl bg-[var(--bg)] border border-[var(--ink-faint)] p-3 sm:p-4">
        <div className="w-full h-[240px] sm:h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 12, right: 16, left: -8, bottom: 4 }}
            >
              <CartesianGrid
                stroke="var(--ink-faint)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{
                  fill: 'var(--ink-muted)',
                  fontSize: 11,
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
                axisLine={{ stroke: 'var(--ink-faint)' }}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                tick={{
                  fill: 'var(--ink-muted)',
                  fontSize: 11,
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
                axisLine={false}
                tickLine={false}
                unit="M"
                width={48}
              />
              <Tooltip
                content={<CustomChartTooltip />}
                cursor={{ stroke: 'var(--ink-muted)', strokeDasharray: '4 4' }}
              />

              {(seriesFilter === 'both' || seriesFilter === 'download') && (
                <Line
                  type="monotone"
                  dataKey="download"
                  name="Download (Mbps)"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: 'var(--bg)' }}
                  activeDot={{ r: 6, fill: '#10B981', stroke: 'var(--ink)', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )}

              {(seriesFilter === 'both' || seriesFilter === 'upload') && (
                <Line
                  type="monotone"
                  dataKey="upload"
                  name="Upload (Mbps)"
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: 'var(--accent)', strokeWidth: 2, stroke: 'var(--bg)' }}
                  activeDot={{ r: 6, fill: 'var(--accent)', stroke: 'var(--ink)', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Legend & Guidance */}
        <div className="mt-3 pt-2.5 border-t border-[var(--ink-faint)] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--ink-dim)]">
          <div className="flex items-center gap-4">
            {(seriesFilter === 'both' || seriesFilter === 'download') && (
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-emerald-500 rounded-full" />
                <span>Download (Mbps)</span>
              </div>
            )}
            {(seriesFilter === 'both' || seriesFilter === 'upload') && (
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[var(--accent)] rounded-full" />
                <span>Upload (Mbps)</span>
              </div>
            )}
          </div>

          <span className="text-[10px] text-[var(--ink-muted)]">
            {chartData.length === 1
              ? 'Run another test to plot a trend line'
              : 'Hover points to inspect recorded results'}
          </span>
        </div>
      </div>
    </section>
  );
};
