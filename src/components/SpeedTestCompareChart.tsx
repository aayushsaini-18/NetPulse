import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { SpeedTestHistoryRecord } from '../types/network';
import { getRatingColor } from '../services/scoringEngine';
import {
  ArrowDown,
  ArrowUp,
  Activity,
  Zap,
  TrendingUp,
  TrendingDown,
  Minus,
  ArrowLeftRight,
  Sparkles,
  Calendar,
  Layers,
  Award,
} from 'lucide-react';

interface SpeedTestCompareChartProps {
  testA: SpeedTestHistoryRecord;
  testB: SpeedTestHistoryRecord;
  onSwap: () => void;
  history: SpeedTestHistoryRecord[];
  onSelectA: (id: string) => void;
  onSelectB: (id: string) => void;
}

type MetricView = 'all' | 'throughput' | 'latency' | 'score';

interface MetricItem {
  id: string;
  name: string;
  unit: string;
  valA: number;
  valB: number;
  lowerIsBetter?: boolean;
}

interface HoverInfo {
  metric: MetricItem;
  x: number;
  y: number;
  activeBar?: 'A' | 'B';
}

export const SpeedTestCompareChart: React.FC<SpeedTestCompareChartProps> = ({
  testA,
  testB,
  onSwap,
  history,
  onSelectA,
  onSelectB,
}) => {
  const [metricView, setMetricView] = useState<MetricView>('all');
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 680, height: 280 });

  // Observe container resizing
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        if (width > 0) {
          setDimensions({
            width: Math.max(320, width),
            height: width < 480 ? 250 : 280,
          });
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const dateA = useMemo(() => new Date(testA.timestamp), [testA.timestamp]);
  const dateB = useMemo(() => new Date(testB.timestamp), [testB.timestamp]);
  const ratingAColors = useMemo(() => getRatingColor(testA.rating), [testA.rating]);
  const ratingBColors = useMemo(() => getRatingColor(testB.rating), [testB.rating]);

  // Define metrics list based on view
  const metrics = useMemo<MetricItem[]>(() => {
    const allMetrics: MetricItem[] = [
      {
        id: 'download',
        name: 'Download',
        unit: 'Mbps',
        valA: testA.download,
        valB: testB.download,
      },
      {
        id: 'upload',
        name: 'Upload',
        unit: 'Mbps',
        valA: testA.upload,
        valB: testB.upload,
      },
      {
        id: 'ping',
        name: 'Latency',
        unit: 'ms',
        valA: testA.ping,
        valB: testB.ping,
        lowerIsBetter: true,
      },
      {
        id: 'jitter',
        name: 'Jitter',
        unit: 'ms',
        valA: testA.jitter,
        valB: testB.jitter,
        lowerIsBetter: true,
      },
      {
        id: 'score',
        name: 'Score',
        unit: 'pts',
        valA: testA.score,
        valB: testB.score,
      },
    ];

    switch (metricView) {
      case 'throughput':
        return allMetrics.filter((m) => m.id === 'download' || m.id === 'upload');
      case 'latency':
        return allMetrics.filter((m) => m.id === 'ping' || m.id === 'jitter');
      case 'score':
        return allMetrics.filter((m) => m.id === 'score');
      case 'all':
      default:
        return allMetrics;
    }
  }, [testA, testB, metricView]);

  // D3 Chart Rendering
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const { width, height } = dimensions;
    const margin = {
      top: 36,
      right: 20,
      bottom: 40,
      left: width < 480 ? 42 : 55,
    };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    if (innerWidth <= 0 || innerHeight <= 0) return;

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Defs for gradients & shadow filters
    const defs = svg.append('defs');

    // Bar A Gradient (Sky / Blue)
    const gradA = defs
      .append('linearGradient')
      .attr('id', 'grad-bar-a')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    gradA.append('stop').attr('offset', '0%').attr('stop-color', '#38bdf8');
    gradA.append('stop').attr('offset', '100%').attr('stop-color', '#0284c7');

    // Bar B Gradient (Purple / Violet)
    const gradB = defs
      .append('linearGradient')
      .attr('id', 'grad-bar-b')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    gradB.append('stop').attr('offset', '0%').attr('stop-color', '#c084fc');
    gradB.append('stop').attr('offset', '100%').attr('stop-color', '#7c3aed');

    // X Scale: Groups of metrics
    const x0 = d3
      .scaleBand()
      .domain(metrics.map((m) => m.name))
      .range([0, innerWidth])
      .paddingInner(0.28)
      .paddingOuter(0.12);

    // X Sub-Scale: Test A vs Test B
    const x1 = d3
      .scaleBand()
      .domain(['Test A', 'Test B'])
      .range([0, x0.bandwidth()])
      .padding(0.12);

    // Y Scale: max value across visible metrics
    const maxVal = d3.max(metrics, (d) => Math.max(d.valA, d.valB, 1)) ?? 10;
    const y = d3
      .scaleLinear()
      .domain([0, maxVal * 1.18]) // 18% head room for bar values
      .nice()
      .range([innerHeight, 0]);

    // Grid lines (horizontal)
    const yAxisTicks = y.ticks(width < 480 ? 4 : 5);
    g.append('g')
      .attr('class', 'grid-lines')
      .selectAll('line')
      .data(yAxisTicks)
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => y(d))
      .attr('y2', (d) => y(d))
      .attr('stroke', 'currentColor')
      .attr('stroke-opacity', 0.08)
      .attr('stroke-dasharray', '3,3');

    // Y Axis labels
    const yAxisG = g
      .append('g')
      .attr('class', 'y-axis text-[10px] font-mono')
      .call(
        d3
          .axisLeft(y)
          .ticks(width < 480 ? 4 : 5)
          .tickSize(0)
          .tickPadding(8)
          .tickFormat((d) => `${d}`)
      );
    yAxisG.select('.domain').remove();
    yAxisG.selectAll('text').attr('fill', 'var(--text-muted)');

    // X Axis labels
    const xAxisG = g
      .append('g')
      .attr('class', 'x-axis text-xs font-semibold')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(x0).tickSize(0).tickPadding(10));
    xAxisG.select('.domain').attr('stroke', 'var(--border-main)');
    xAxisG
      .selectAll('text')
      .attr('fill', 'var(--text-secondary)')
      .attr('font-size', width < 480 ? '10px' : '11px');

    // Groups for each metric
    const metricGroups = g
      .selectAll('.metric-group')
      .data(metrics)
      .join('g')
      .attr('class', 'metric-group')
      .attr('transform', (d) => `translate(${x0(d.name)},0)`);

    // Interactive hover backdrop over each category group
    metricGroups
      .append('rect')
      .attr('x', -4)
      .attr('y', 0)
      .attr('width', x0.bandwidth() + 8)
      .attr('height', innerHeight)
      .attr('fill', 'currentColor')
      .attr('opacity', 0)
      .attr('rx', 8)
      .attr('class', 'transition-opacity duration-150 cursor-pointer')
      .on('mouseenter', (event, d) => {
        d3.select(event.currentTarget as SVGRectElement).attr('opacity', 0.035);
        const [mx, my] = d3.pointer(event, svgRef.current);
        setHoverInfo({ metric: d, x: mx, y: my });
      })
      .on('mousemove', (event, d) => {
        const [mx, my] = d3.pointer(event, svgRef.current);
        setHoverInfo({ metric: d, x: mx, y: my });
      })
      .on('mouseleave', (event) => {
        d3.select(event.currentTarget as SVGRectElement).attr('opacity', 0);
        setHoverInfo(null);
      });

    // Bar A (Test A)
    metricGroups
      .append('rect')
      .attr('class', 'bar-a transition-all duration-300')
      .attr('x', () => x1('Test A') ?? 0)
      .attr('y', (d) => y(d.valA))
      .attr('width', x1.bandwidth())
      .attr('height', (d) => Math.max(2, innerHeight - y(d.valA)))
      .attr('fill', 'url(#grad-bar-a)')
      .attr('rx', 5)
      .attr('ry', 5)
      .style('cursor', 'pointer')
      .on('mouseenter', (event, d) => {
        const [mx, my] = d3.pointer(event, svgRef.current);
        setHoverInfo({ metric: d, x: mx, y: my, activeBar: 'A' });
      })
      .on('mousemove', (event, d) => {
        const [mx, my] = d3.pointer(event, svgRef.current);
        setHoverInfo({ metric: d, x: mx, y: my, activeBar: 'A' });
      })
      .on('mouseleave', () => setHoverInfo(null));

    // Bar B (Test B)
    metricGroups
      .append('rect')
      .attr('class', 'bar-b transition-all duration-300')
      .attr('x', () => x1('Test B') ?? 0)
      .attr('y', (d) => y(d.valB))
      .attr('width', x1.bandwidth())
      .attr('height', (d) => Math.max(2, innerHeight - y(d.valB)))
      .attr('fill', 'url(#grad-bar-b)')
      .attr('rx', 5)
      .attr('ry', 5)
      .style('cursor', 'pointer')
      .on('mouseenter', (event, d) => {
        const [mx, my] = d3.pointer(event, svgRef.current);
        setHoverInfo({ metric: d, x: mx, y: my, activeBar: 'B' });
      })
      .on('mousemove', (event, d) => {
        const [mx, my] = d3.pointer(event, svgRef.current);
        setHoverInfo({ metric: d, x: mx, y: my, activeBar: 'B' });
      })
      .on('mouseleave', () => setHoverInfo(null));

    // Value Labels on top of Bar A
    metricGroups
      .append('text')
      .attr('x', () => (x1('Test A') ?? 0) + x1.bandwidth() / 2)
      .attr('y', (d) => y(d.valA) - 6)
      .attr('text-anchor', 'middle')
      .attr('class', 'fill-sky-700 dark:fill-sky-400')
      .attr('font-size', width < 480 ? '9px' : '10px')
      .attr('font-weight', '700')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .text((d) => (d.valA >= 100 ? Math.round(d.valA) : d.valA.toFixed(1)));

    // Value Labels on top of Bar B
    metricGroups
      .append('text')
      .attr('x', () => (x1('Test B') ?? 0) + x1.bandwidth() / 2)
      .attr('y', (d) => y(d.valB) - 6)
      .attr('text-anchor', 'middle')
      .attr('class', 'fill-purple-700 dark:fill-purple-400')
      .attr('font-size', width < 480 ? '9px' : '10px')
      .attr('font-weight', '700')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .text((d) => (d.valB >= 100 ? Math.round(d.valB) : d.valB.toFixed(1)));
  }, [dimensions, metrics]);

  // Delta calculation helper
  const calcDelta = (valA: number, valB: number, lowerIsBetter = false) => {
    const diff = valB - valA;
    const pct = valA > 0 ? (diff / valA) * 100 : 0;
    const isImproved = lowerIsBetter ? diff < 0 : diff > 0;
    const isNeutral = Math.abs(diff) < 0.01;

    return {
      diff,
      pct,
      isImproved,
      isNeutral,
    };
  };

  // Summary differences
  const dlDelta = calcDelta(testA.download, testB.download);
  const ulDelta = calcDelta(testA.upload, testB.upload);
  const pingDelta = calcDelta(testA.ping, testB.ping, true);
  const scoreDelta = calcDelta(testA.score, testB.score);

  return (
    <div className="w-full rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] p-5 sm:p-6 space-y-5 transition-all duration-200">
      {/* Top Header & Selectors */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-[var(--ink-faint)]">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="text-base sm:text-lg font-bold text-[var(--ink)]">
              Side-by-Side Comparison
            </h3>
          </div>
          <p className="text-xs text-[var(--ink-dim)] mt-0.5">
            Plotting two speed test records together on the same comparative axis.
          </p>
        </div>

        {/* View mode tabs */}
        <div className="flex items-center p-1 rounded-lg bg-[var(--bg)] border border-[var(--ink-faint)] font-mono text-xs">
          <button
            onClick={() => setMetricView('all')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              metricView === 'all'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            All Metrics
          </button>
          <button
            onClick={() => setMetricView('throughput')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              metricView === 'throughput'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            Bandwidth
          </button>
          <button
            onClick={() => setMetricView('latency')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              metricView === 'latency'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            Latency
          </button>
          <button
            onClick={() => setMetricView('score')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              metricView === 'score'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            Score
          </button>
        </div>
      </div>

      {/* Test A and Test B Selector Banners */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] items-center gap-3">
        {/* Test A Card */}
        <div className="p-4 rounded-xl bg-[var(--bg)] border border-sky-600/35 dark:border-sky-400/35 space-y-2.5">
          <div className="flex items-center justify-between gap-2 font-mono">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
              Test A · Base
            </span>
            <span className={`text-xs font-bold tabular-nums ${ratingAColors.text}`}>
              {testA.score}/100
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={testA.id}
              onChange={(e) => onSelectA(e.target.value)}
              className="text-xs font-mono bg-[var(--surface)] text-[var(--ink)] border border-[var(--ink-faint)] rounded-lg px-2.5 py-1.5 cursor-pointer max-w-[220px] truncate"
            >
              {history.map((h, idx) => (
                <option key={h.id} value={h.id}>
                  #{history.length - idx} · {new Date(h.timestamp).toLocaleDateString()} {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({h.download.toFixed(1)}M)
                </option>
              ))}
            </select>

            <span className="text-[11px] text-[var(--ink-muted)] font-mono">
              {dateA.toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
              {dateA.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {testA.connectionType}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs pt-1 font-mono tabular-nums">
            <span className="text-sky-700 dark:text-sky-400 font-semibold flex items-center gap-1">
              <ArrowDown className="w-3 h-3" />
              {testA.download.toFixed(1)} Mbps
            </span>
            <span className="text-[var(--ink)] flex items-center gap-1">
              <ArrowUp className="w-3 h-3" />
              {testA.upload.toFixed(1)} Mbps
            </span>
            <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
              <Activity className="w-3 h-3" />
              {testA.ping} ms
            </span>
          </div>
        </div>

        {/* Swap Button */}
        <div className="flex justify-center">
          <button
            onClick={onSwap}
            title="Swap Test A and Test B"
            className="p-2.5 rounded-full bg-[var(--bg)] hover:bg-[var(--ink)] border border-[var(--ink-faint)] text-[var(--ink)] hover:text-[var(--bg)] transition-colors cursor-pointer active:scale-95"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* Test B Card */}
        <div className="p-4 rounded-xl bg-[var(--bg)] border border-purple-600/35 dark:border-purple-400/35 space-y-2.5">
          <div className="flex items-center justify-between gap-2 font-mono">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
              Test B · Compare
            </span>
            <span className={`text-xs font-bold tabular-nums ${ratingBColors.text}`}>
              {testB.score}/100
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={testB.id}
              onChange={(e) => onSelectB(e.target.value)}
              className="text-xs font-mono bg-[var(--surface)] text-[var(--ink)] border border-[var(--ink-faint)] rounded-lg px-2.5 py-1.5 cursor-pointer max-w-[220px] truncate"
            >
              {history.map((h, idx) => (
                <option key={h.id} value={h.id}>
                  #{history.length - idx} · {new Date(h.timestamp).toLocaleDateString()} {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({h.download.toFixed(1)}M)
                </option>
              ))}
            </select>

            <span className="text-[11px] text-[var(--ink-muted)] font-mono">
              {dateB.toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
              {dateB.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {testB.connectionType}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs pt-1 font-mono tabular-nums">
            <span className="text-sky-700 dark:text-sky-400 flex items-center gap-1">
              <ArrowDown className="w-3 h-3" />
              {testB.download.toFixed(1)} Mbps
            </span>
            <span className="text-purple-700 dark:text-purple-400 font-semibold flex items-center gap-1">
              <ArrowUp className="w-3 h-3" />
              {testB.upload.toFixed(1)} Mbps
            </span>
            <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
              <Activity className="w-3 h-3" />
              {testB.ping} ms
            </span>
          </div>
        </div>
      </div>

      {/* Delta Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-[var(--ink-faint)] font-mono">
        {/* Download Delta */}
        <div>
          <span className="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider block">
            Download Diff
          </span>
          <div className="flex items-baseline gap-1 mt-1 tabular-nums">
            <span
              className={`text-sm font-bold flex items-center gap-0.5 ${
                dlDelta.isImproved
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : dlDelta.isNeutral
                  ? 'text-[var(--ink-dim)]'
                  : 'text-[var(--accent)]'
              }`}
            >
              {dlDelta.isImproved ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : dlDelta.isNeutral ? (
                <Minus className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {dlDelta.diff >= 0 ? `+${dlDelta.diff.toFixed(1)}` : dlDelta.diff.toFixed(1)} Mbps
            </span>
            <span className="text-[10px] text-[var(--ink-muted)]">
              ({dlDelta.pct >= 0 ? `+${dlDelta.pct.toFixed(0)}%` : `${dlDelta.pct.toFixed(0)}%`})
            </span>
          </div>
        </div>

        {/* Upload Delta */}
        <div>
          <span className="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider block">
            Upload Diff
          </span>
          <div className="flex items-baseline gap-1 mt-1 tabular-nums">
            <span
              className={`text-sm font-bold flex items-center gap-0.5 ${
                ulDelta.isImproved
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : ulDelta.isNeutral
                  ? 'text-[var(--ink-dim)]'
                  : 'text-[var(--accent)]'
              }`}
            >
              {ulDelta.isImproved ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : ulDelta.isNeutral ? (
                <Minus className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {ulDelta.diff >= 0 ? `+${ulDelta.diff.toFixed(1)}` : ulDelta.diff.toFixed(1)} Mbps
            </span>
            <span className="text-[10px] text-[var(--ink-muted)]">
              ({ulDelta.pct >= 0 ? `+${ulDelta.pct.toFixed(0)}%` : `${ulDelta.pct.toFixed(0)}%`})
            </span>
          </div>
        </div>

        {/* Latency Delta */}
        <div>
          <span className="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider block">
            Latency Diff
          </span>
          <div className="flex items-baseline gap-1 mt-1 tabular-nums">
            <span
              className={`text-sm font-bold flex items-center gap-0.5 ${
                pingDelta.isImproved
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : pingDelta.isNeutral
                  ? 'text-[var(--ink-dim)]'
                  : 'text-[var(--accent)]'
              }`}
            >
              {pingDelta.isImproved ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : pingDelta.isNeutral ? (
                <Minus className="w-3.5 h-3.5" />
              ) : (
                <TrendingUp className="w-3.5 h-3.5" />
              )}
              {pingDelta.diff > 0 ? `+${pingDelta.diff} ms` : `${pingDelta.diff} ms`}
            </span>
            <span className="text-[10px] text-[var(--ink-muted)]">
              ({pingDelta.isImproved ? 'faster' : pingDelta.isNeutral ? 'same' : 'slower'})
            </span>
          </div>
        </div>

        {/* Score Delta */}
        <div>
          <span className="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider block">
            Score Diff
          </span>
          <div className="flex items-baseline gap-1 mt-1 tabular-nums">
            <span
              className={`text-sm font-bold flex items-center gap-0.5 ${
                scoreDelta.isImproved
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : scoreDelta.isNeutral
                  ? 'text-[var(--ink-dim)]'
                  : 'text-[var(--accent)]'
              }`}
            >
              {scoreDelta.isImproved ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : scoreDelta.isNeutral ? (
                <Minus className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {scoreDelta.diff >= 0 ? `+${scoreDelta.diff}` : scoreDelta.diff} pts
            </span>
            <span className="text-[10px] text-[var(--ink-muted)]">
              ({testA.score} → {testB.score})
            </span>
          </div>
        </div>
      </div>

      {/* SVG Comparative Chart Container */}
      <div
        ref={containerRef}
        className="relative w-full rounded-xl bg-[var(--bg)] border border-[var(--ink-faint)] overflow-hidden"
      >
        {/* Chart Legend */}
        <div className="flex items-center justify-between px-3 pt-2.5 font-mono text-[11px]">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-b from-sky-400 to-sky-600 inline-block"></span>
              <span>Test A ({dateA.toLocaleDateString([], { month: 'short', day: 'numeric' })})</span>
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-purple-700 dark:text-purple-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-b from-purple-400 to-purple-600 inline-block"></span>
              <span>Test B ({dateB.toLocaleDateString([], { month: 'short', day: 'numeric' })})</span>
            </div>
          </div>
          <span className="text-[10px] text-[var(--ink-muted)] hidden sm:inline">
            Hover bars for detailed deltas
          </span>
        </div>

        {/* Dynamic Tooltip on Hover */}
        {hoverInfo && (
          <div
            className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-2 bg-[var(--bg)] border border-[var(--ink)] rounded-xl shadow-xl px-3 py-2 text-xs space-y-1"
            style={{
              left: `${Math.min(Math.max(hoverInfo.x, 80), dimensions.width - 80)}px`,
              top: `${Math.max(hoverInfo.y - 12, 10)}px`,
            }}
          >
            <div className="font-bold text-[var(--ink)] flex items-center justify-between gap-3 border-b border-[var(--ink-faint)] pb-1">
              <span>{hoverInfo.metric.name}</span>
              <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                {hoverInfo.metric.unit}
              </span>
            </div>
            <div className="space-y-0.5 text-[11px] font-mono pt-0.5 tabular-nums">
              <div className="flex justify-between gap-4 text-sky-700 dark:text-sky-400">
                <span>Test A:</span>
                <span className="font-bold">
                  {hoverInfo.metric.valA.toFixed(1)} {hoverInfo.metric.unit}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-purple-700 dark:text-purple-400">
                <span>Test B:</span>
                <span className="font-bold">
                  {hoverInfo.metric.valB.toFixed(1)} {hoverInfo.metric.unit}
                </span>
              </div>
              {/* Difference */}
              {(() => {
                const d = calcDelta(
                  hoverInfo.metric.valA,
                  hoverInfo.metric.valB,
                  hoverInfo.metric.lowerIsBetter
                );
                return (
                  <div
                    className={`flex justify-between gap-4 pt-1 border-t border-[var(--ink-faint)] font-bold ${
                      d.isImproved
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : d.isNeutral
                        ? 'text-[var(--ink-dim)]'
                        : 'text-[var(--accent)]'
                    }`}
                  >
                    <span>Difference:</span>
                    <span>
                      {d.diff >= 0 ? `+${d.diff.toFixed(1)}` : d.diff.toFixed(1)}{' '}
                      {hoverInfo.metric.unit} ({d.pct >= 0 ? `+${d.pct.toFixed(0)}%` : `${d.pct.toFixed(0)}%`})
                    </span>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="w-full block"
        />
      </div>
    </div>
  );
};
