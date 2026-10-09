import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import { useNetwork } from '../context/NetworkContext';
import { useTheme } from '../context/ThemeContext';
import {
  Activity,
  Play,
  Pause,
  RotateCcw,
  Zap,
  Clock,
  TrendingDown,
  Info,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

export interface LatencyDataPoint {
  id: number;
  timestamp: number;
  timeLabel: string;
  ping: number; // in ms
  jitter: number; // in ms
}

export interface HoveredPointInfo {
  point: LatencyDataPoint;
  index: number;
  x: number; // pixel X in container
  y: number; // pixel Y in container (ping)
  jitterY: number; // pixel Y in container (jitter)
  containerWidth: number;
  containerHeight: number;
}

const MAX_SAMPLES = 30; // Rolling window of 30 samples

export const LiveLatencyVisualizer: React.FC = () => {
  const { isOnline } = useNetwork();
  const { theme } = useTheme();

  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [data, setData] = useState<LatencyDataPoint[]>([]);
  const [activeMetric, setActiveMetric] = useState<'both' | 'ping' | 'jitter'>('both');
  const [hoveredPointInfo, setHoveredPointInfo] = useState<HoveredPointInfo | null>(null);

  // Statistics
  const [stats, setStats] = useState({
    currentPing: 0,
    minPing: 0,
    maxPing: 0,
    avgPing: 0,
    currentJitter: 0,
    maxJitter: 0,
    sampleCount: 0,
  });

  const [streamError, setStreamError] = useState<string | null>(null);
  const sampleIdRef = useRef<number>(1);
  const prevPingRef = useRef<number | null>(null);
  const currentJitterRef = useRef<number>(0);
  const workingEndpointRef = useRef<string | null>(null);
  const consecutiveFailuresRef = useRef<number>(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Fetch a single live HTTP latency sample with resilient multi-endpoint fallback
  const measurePing = useCallback(async () => {
    if (!isOnline) return;

    const candidateEndpoints = [
      workingEndpointRef.current || '/api/speed/ping',
      '/api/speed/ping',
      'https://speed.cloudflare.com/__down?bytes=0',
      'https://cloudflare.com/cdn-cgi/trace',
    ];
    const endpoints = Array.from(new Set(candidateEndpoints.filter(Boolean))) as string[];

    let sampleObtained = false;

    for (const endpoint of endpoints) {
      const separator = endpoint.includes('?') ? '&' : '?';
      const url = `${endpoint}${separator}t=${Date.now()}`;
      const startTime = performance.now();

      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 2000);

        const res = await fetch(url, {
          method: 'GET',
          cache: 'no-store',
          signal: ctrl.signal,
        });

        clearTimeout(timer);

        if (!res.ok) continue;

        const rtt = Math.max(1, Math.round(performance.now() - startTime));
        workingEndpointRef.current = endpoint;
        consecutiveFailuresRef.current = 0;
        setStreamError(null);
        sampleObtained = true;

        // Calculate RFC 3550 Jitter: J = J + (|D(i-1, i)| - J) / 16
        let jitter = 0;
        if (prevPingRef.current !== null) {
          const delta = Math.abs(rtt - prevPingRef.current);
          currentJitterRef.current = currentJitterRef.current + (delta - currentJitterRef.current) / 16;
          jitter = Number(currentJitterRef.current.toFixed(1));
        }
        prevPingRef.current = rtt;

        const now = new Date();
        const timeLabel = `${now.getHours().toString().padStart(2, '0')}:${now
          .getMinutes()
          .toString()
          .padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

        const newPoint: LatencyDataPoint = {
          id: sampleIdRef.current++,
          timestamp: Date.now(),
          timeLabel,
          ping: rtt,
          jitter,
        };

        setData((prev) => {
          const updated = [...prev, newPoint];
          if (updated.length > MAX_SAMPLES) {
            return updated.slice(updated.length - MAX_SAMPLES);
          }
          return updated;
        });

        break; // Successfully recorded sample from working endpoint
      } catch {
        // Try next fallback endpoint
      }
    }

    if (!sampleObtained) {
      consecutiveFailuresRef.current += 1;
      if (consecutiveFailuresRef.current >= 3) {
        setStreamError('Unable to sample live HTTP latency. Check network connectivity.');
      }
    }
  }, [isOnline]);

  // Recalculate summary stats on data update
  useEffect(() => {
    if (data.length === 0) {
      setStats({
        currentPing: 0,
        minPing: 0,
        maxPing: 0,
        avgPing: 0,
        currentJitter: 0,
        maxJitter: 0,
        sampleCount: 0,
      });
      return;
    }

    const pings = data.map((d) => d.ping);
    const jitters = data.map((d) => d.jitter);
    const current = data[data.length - 1];

    const minPing = Math.min(...pings);
    const maxPing = Math.max(...pings);
    const avgPing = Math.round(pings.reduce((a, b) => a + b, 0) / pings.length);
    const maxJitter = Number(Math.max(...jitters).toFixed(1));

    setStats({
      currentPing: current.ping,
      minPing,
      maxPing,
      avgPing,
      currentJitter: current.jitter,
      maxJitter,
      sampleCount: data.length,
    });
  }, [data]);

  // Interval timer for live ping sampling
  useEffect(() => {
    if (!isRunning || !isOnline) return;

    // Immediately trigger initial measurement
    measurePing();

    const interval = setInterval(() => {
      measurePing();
    }, 1200);

    return () => clearInterval(interval);
  }, [isRunning, isOnline, measurePing]);

  const handleReset = () => {
    setData([]);
    prevPingRef.current = null;
    currentJitterRef.current = 0;
    setHoveredPointInfo(null);
    consecutiveFailuresRef.current = 0;
    setStreamError(null);
  };

  const handleRetry = () => {
    consecutiveFailuresRef.current = 0;
    setStreamError(null);
    measurePing();
  };

  // -------------------------------------------------------------
  // D3 CHART RENDERING
  // -------------------------------------------------------------
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const containerWidth = containerRef.current.clientWidth || 600;
    const height = 240;
    const margin = { top: 24, right: 24, bottom: 32, left: 42 };
    const width = containerWidth - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    svg.attr('viewBox', `0 0 ${containerWidth} ${height}`);

    if (data.length === 0) {
      // Empty state inside SVG
      const gEmpty = svg
        .append('g')
        .attr('transform', `translate(${containerWidth / 2}, ${height / 2})`);

      const emptyText = streamError
        ? 'Telemetry stream failed. Click "Retry Stream" to reconnect.'
        : !isOnline
        ? 'Device is offline. Connect to network to resume stream.'
        : !isRunning
        ? 'Stream paused. Press Play to start telemetry.'
        : 'Connecting to HTTP latency telemetry stream...';

      gEmpty
        .append('text')
        .attr('text-anchor', 'middle')
        .attr('fill', streamError ? '#f43f5e' : theme === 'dark' ? '#64748b' : '#94a3b8')
        .attr('font-size', '12px')
        .attr('font-weight', '500')
        .text(emptyText);
      return;
    }

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // X Scale: Index or Timestamp
    const xScale = d3
      .scaleLinear()
      .domain([0, Math.max(data.length - 1, 1)])
      .range([0, width]);

    // Y Scale: Min 0 to Max (maxPing or maxJitter + headroom)
    const maxVal = Math.max(
      d3.max(data, (d) => d.ping) || 40,
      d3.max(data, (d) => d.jitter) || 10,
      30
    );
    const yScale = d3
      .scaleLinear()
      .domain([0, maxVal * 1.25])
      .range([chartHeight, 0])
      .nice();

    // Define Gradients
    const defs = svg.append('defs');

    // Ping Area Gradient
    const pingGradient = defs
      .append('linearGradient')
      .attr('id', 'pingAreaGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    pingGradient
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', theme === 'dark' ? 0.35 : 0.2);

    pingGradient
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', 0.0);

    // Jitter Area Gradient
    const jitterGradient = defs
      .append('linearGradient')
      .attr('id', 'jitterAreaGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    jitterGradient
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#f59e0b')
      .attr('stop-opacity', theme === 'dark' ? 0.25 : 0.15);

    jitterGradient
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#f59e0b')
      .attr('stop-opacity', 0.0);

    // Horizontal Grid Lines
    const yTicks = yScale.ticks(5);
    g.append('g')
      .attr('class', 'grid')
      .selectAll('line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', theme === 'dark' ? '#1e293b' : '#e2e8f0')
      .attr('stroke-dasharray', '3 3')
      .attr('stroke-width', 1);

    // Y Axis
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(5)
      .tickFormat((d) => `${d}ms`);

    const yAxisGroup = g.append('g').call(yAxis);
    yAxisGroup.select('.domain').remove();
    yAxisGroup.selectAll('.tick line').remove();
    yAxisGroup
      .selectAll('.tick text')
      .attr('fill', theme === 'dark' ? '#94a3b8' : '#64748b')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    // X Axis
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(Math.min(data.length, 6))
      .tickFormat((d) => {
        const idx = Math.round(Number(d));
        return data[idx] ? data[idx].timeLabel : '';
      });

    const xAxisGroup = g
      .append('g')
      .attr('transform', `translate(0, ${chartHeight})`)
      .call(xAxis);

    xAxisGroup.select('.domain').attr('stroke', theme === 'dark' ? '#334155' : '#cbd5e1');
    xAxisGroup.selectAll('.tick line').remove();
    xAxisGroup
      .selectAll('.tick text')
      .attr('fill', theme === 'dark' ? '#94a3b8' : '#64748b')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace')
      .attr('dy', '1em');

    // D3 Line & Area Generators
    const pingLineGenerator = d3
      .line<LatencyDataPoint>()
      .x((_, i) => xScale(i))
      .y((d) => yScale(d.ping))
      .curve(d3.curveMonotoneX);

    const pingAreaGenerator = d3
      .area<LatencyDataPoint>()
      .x((_, i) => xScale(i))
      .y0(chartHeight)
      .y1((d) => yScale(d.ping))
      .curve(d3.curveMonotoneX);

    const jitterLineGenerator = d3
      .line<LatencyDataPoint>()
      .x((_, i) => xScale(i))
      .y((d) => yScale(d.jitter))
      .curve(d3.curveMonotoneX);

    const jitterAreaGenerator = d3
      .area<LatencyDataPoint>()
      .x((_, i) => xScale(i))
      .y0(chartHeight)
      .y1((d) => yScale(d.jitter))
      .curve(d3.curveMonotoneX);

    // 1. Draw Ping Area & Line
    if (activeMetric === 'both' || activeMetric === 'ping') {
      g.append('path')
        .datum(data)
        .attr('fill', 'url(#pingAreaGradient)')
        .attr('d', pingAreaGenerator);

      g.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#3b82f6')
        .attr('stroke-width', 2.5)
        .attr('stroke-linecap', 'round')
        .attr('d', pingLineGenerator);

      // Distinct visible circular markers on every ping data point
      g.selectAll('.ping-data-point')
        .data(data)
        .enter()
        .append('circle')
        .attr('class', 'ping-data-point')
        .attr('cx', (_, i) => xScale(i))
        .attr('cy', (d) => yScale(d.ping))
        .attr('r', 3)
        .attr('fill', '#3b82f6')
        .attr('stroke', theme === 'dark' ? '#0f172a' : '#ffffff')
        .attr('stroke-width', 1.5)
        .style('pointer-events', 'none');
    }

    // 2. Draw Jitter Area & Line
    if (activeMetric === 'both' || activeMetric === 'jitter') {
      g.append('path')
        .datum(data)
        .attr('fill', 'url(#jitterAreaGradient)')
        .attr('d', jitterAreaGenerator);

      g.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#f59e0b')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', activeMetric === 'both' ? '4 2' : 'none')
        .attr('stroke-linecap', 'round')
        .attr('d', jitterLineGenerator);

      // Distinct markers on jitter data points
      g.selectAll('.jitter-data-point')
        .data(data)
        .enter()
        .append('circle')
        .attr('class', 'jitter-data-point')
        .attr('cx', (_, i) => xScale(i))
        .attr('cy', (d) => yScale(d.jitter))
        .attr('r', 2.5)
        .attr('fill', '#f59e0b')
        .attr('stroke', theme === 'dark' ? '#0f172a' : '#ffffff')
        .attr('stroke-width', 1)
        .style('pointer-events', 'none');
    }

    // 3. Highlight Last Point with Glowing Pulses
    if (data.length > 0) {
      const lastIdx = data.length - 1;
      const lastPoint = data[lastIdx];

      if (activeMetric === 'both' || activeMetric === 'ping') {
        const cx = xScale(lastIdx);
        const cy = yScale(lastPoint.ping);

        g.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', 6)
          .attr('fill', '#3b82f6')
          .attr('opacity', 0.4)
          .attr('class', 'animate-ping')
          .style('pointer-events', 'none');

        g.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', 4.5)
          .attr('fill', '#3b82f6')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5)
          .style('pointer-events', 'none');
      }

      if (activeMetric === 'both' || activeMetric === 'jitter') {
        const cx = xScale(lastIdx);
        const cy = yScale(lastPoint.jitter);

        g.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', 4)
          .attr('fill', '#f59e0b')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.2)
          .style('pointer-events', 'none');
      }
    }

    // 4. Interactive Hover Focus Elements (Vertical guide + Highlight markers)
    const hoverLine = g
      .append('line')
      .attr('y1', 0)
      .attr('y2', chartHeight)
      .attr('stroke', theme === 'dark' ? '#60a5fa' : '#3b82f6')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '3 3')
      .style('opacity', 0)
      .style('pointer-events', 'none');

    // Ping highlight circle on the exact data point
    const hoverPingGlow = g
      .append('circle')
      .attr('r', 10)
      .attr('fill', '#3b82f6')
      .attr('opacity', 0.25)
      .style('opacity', 0)
      .style('pointer-events', 'none');

    const hoverPingCircle = g
      .append('circle')
      .attr('r', 5.5)
      .attr('fill', '#2563eb')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .style('opacity', 0)
      .style('pointer-events', 'none');

    // Jitter highlight circle
    const hoverJitterCircle = g
      .append('circle')
      .attr('r', 4.5)
      .attr('fill', '#f59e0b')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5)
      .style('opacity', 0)
      .style('pointer-events', 'none');

    // 5. Interactive Scrubber Overlay across data points
    const overlay = g
      .append('rect')
      .attr('width', width)
      .attr('height', chartHeight)
      .attr('fill', 'transparent')
      .style('cursor', 'pointer');

    const handleHover = (mouseX: number) => {
      const index = Math.max(0, Math.min(data.length - 1, Math.round(xScale.invert(mouseX))));
      const pt = data[index];
      if (!pt) return;

      const ptX = xScale(index);
      const ptY = yScale(pt.ping);
      const jitterY = yScale(pt.jitter);

      // Update SVG visual guides
      hoverLine
        .attr('x1', ptX)
        .attr('x2', ptX)
        .style('opacity', 1);

      if (activeMetric === 'both' || activeMetric === 'ping') {
        hoverPingGlow
          .attr('cx', ptX)
          .attr('cy', ptY)
          .style('opacity', 0.35);

        hoverPingCircle
          .attr('cx', ptX)
          .attr('cy', ptY)
          .style('opacity', 1);
      } else {
        hoverPingGlow.style('opacity', 0);
        hoverPingCircle.style('opacity', 0);
      }

      if (activeMetric === 'both' || activeMetric === 'jitter') {
        hoverJitterCircle
          .attr('cx', ptX)
          .attr('cy', jitterY)
          .style('opacity', 1);
      } else {
        hoverJitterCircle.style('opacity', 0);
      }

      // Set state with container-relative pixel coordinates for the tooltip
      setHoveredPointInfo({
        point: pt,
        index,
        x: ptX + margin.left,
        y: ptY + margin.top,
        jitterY: jitterY + margin.top,
        containerWidth,
        containerHeight: height,
      });
    };

    const handleLeave = () => {
      setHoveredPointInfo(null);
      hoverLine.style('opacity', 0);
      hoverPingGlow.style('opacity', 0);
      hoverPingCircle.style('opacity', 0);
      hoverJitterCircle.style('opacity', 0);
    };

    overlay
      .on('mousemove pointermove touchmove', (event) => {
        const [mouseX] = d3.pointer(event, g.node());
        handleHover(mouseX);
      })
      .on('mouseleave pointerleave touchend touchcancel', () => {
        handleLeave();
      });
  }, [data, theme, activeMetric, streamError, isRunning, isOnline]);

  return (
    <div className="w-full rounded-2xl sm:rounded-3xl bg-[var(--bg-card)] border border-[var(--border-main)] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-sm transition-colors duration-200">
      {/* Visualizer Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Activity className="w-4 h-4 animate-pulse" />
            </div>
            <h3 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)]">
              Live Latency & Jitter Visualizer
            </h3>
            {isRunning && isOnline && !streamError && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                Live
              </span>
            )}
            {streamError && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                Connection Failed
              </span>
            )}
            {!isOnline && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                Paused (Offline)
              </span>
            )}
            {!isRunning && isOnline && !streamError && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-500/10 text-slate-500 dark:text-slate-400 border border-slate-500/20">
                Paused
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Continuous real-time RFC 3550 round-trip latency & packet delay variation (jitter) stream.
          </p>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          {/* Metric Selector Tabs */}
          <div className="flex items-center p-0.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)] text-xs font-semibold">
            <button
              onClick={() => setActiveMetric('both')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                activeMetric === 'both'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Both
            </button>
            <button
              onClick={() => setActiveMetric('ping')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                activeMetric === 'ping'
                  ? 'bg-[var(--bg-card)] text-blue-600 dark:text-blue-400 shadow-xs font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Ping
            </button>
            <button
              onClick={() => setActiveMetric('jitter')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                activeMetric === 'jitter'
                  ? 'bg-[var(--bg-card)] text-amber-600 dark:text-amber-400 shadow-xs font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Jitter
            </button>
          </div>

          {/* Pause / Resume Button */}
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`p-2 rounded-xl border border-[var(--border-main)] transition-all cursor-pointer ${
              isRunning
                ? 'bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400'
                : 'bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] text-[var(--text-secondary)]'
            }`}
            title={isRunning ? 'Pause telemetry stream' : 'Resume telemetry stream'}
            aria-label={isRunning ? 'Pause telemetry stream' : 'Resume telemetry stream'}
          >
            {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          {/* Reset Button */}
          <button
            onClick={handleReset}
            className="p-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] border border-[var(--border-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            title="Reset telemetry points"
            aria-label="Reset telemetry points"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Stream Error Alert with Retry Action */}
      {streamError && (
        <div className="w-full p-3 sm:p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="font-medium">{streamError}</span>
          </div>
          <button
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry Stream</span>
          </button>
        </div>
      )}

      {/* Real-Time Metrics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Current Latency */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
            <span className="font-semibold">Current Ping</span>
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black font-mono text-[var(--text-primary)]">
              {stats.currentPing > 0 ? stats.currentPing : '--'}
            </span>
            <span className="text-xs font-bold text-[var(--text-muted)]">ms</span>
          </div>
          <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
            Avg: {stats.avgPing > 0 ? `${stats.avgPing} ms` : '--'}
          </div>
        </div>

        {/* Min / Max Range */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
            <span className="font-semibold">Ping Bounds</span>
            <TrendingDown className="w-3 h-3 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
              {stats.minPing > 0 ? stats.minPing : '--'}
            </span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="text-sm font-bold font-mono text-rose-500">
              {stats.maxPing > 0 ? `${stats.maxPing}ms` : '--'}
            </span>
          </div>
          <div className="text-[10px] text-[var(--text-muted)] mt-0.5">Min / Max observed</div>
        </div>

        {/* Current Jitter */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
            <span className="font-semibold">RFC 3550 Jitter</span>
            <span className="w-2 h-2 rounded-full bg-amber-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
              {stats.currentJitter > 0 ? stats.currentJitter : '--'}
            </span>
            <span className="text-xs font-bold text-[var(--text-muted)]">ms</span>
          </div>
          <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
            Peak: {stats.maxJitter > 0 ? `${stats.maxJitter} ms` : '--'}
          </div>
        </div>

        {/* Telemetry Health */}
        <div className="p-3 sm:p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-main)]">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
            <span className="font-semibold">Stream Stability</span>
            <Zap className="w-3 h-3 text-purple-500" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-black text-purple-600 dark:text-purple-400">
              {stats.currentJitter <= 3 && stats.currentPing > 0
                ? 'Ultra Stable'
                : stats.currentJitter <= 8 && stats.currentPing > 0
                ? 'Good'
                : stats.currentPing > 0
                ? 'Varied'
                : 'Standby'}
            </span>
          </div>
          <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
            {stats.sampleCount} packets sampled
          </div>
        </div>
      </div>

      {/* D3 Line Chart Canvas */}
      <div className="relative rounded-2xl bg-[var(--bg-page)] border border-[var(--border-main)] p-2 sm:p-3 overflow-hidden">
        {/* Floating Tooltip anchored to hovered data point */}
        {hoveredPointInfo && (() => {
          const { x, y, point, containerWidth } = hoveredPointInfo;
          // Calculate clamped horizontal position
          const tooltipWidth = 210;
          const halfWidth = tooltipWidth / 2;
          const clampedX = Math.min(Math.max(x, halfWidth + 8), containerWidth - halfWidth - 8);
          const isNearTop = y < 115;
          const tooltipY = isNearTop ? y + 16 : y - 14;
          const arrowOffset = Math.max(-halfWidth + 12, Math.min(halfWidth - 12, x - clampedX));

          const dateObj = new Date(point.timestamp);
          const exactTimeStr = `${dateObj.toTimeString().split(' ')[0]}.${String(dateObj.getMilliseconds()).padStart(3, '0')}`;
          const dateStr = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

          const pingQuality =
            point.ping <= 30
              ? { label: 'Optimal', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' }
              : point.ping <= 70
              ? { label: 'Normal', color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' }
              : { label: 'Elevated', color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' };

          return (
            <div
              className="absolute z-30 pointer-events-none transition-all duration-75 ease-out select-none"
              style={{
                left: `${clampedX}px`,
                top: `${tooltipY}px`,
                transform: isNearTop ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
              }}
            >
              <div className="relative px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-main)] shadow-xl text-xs space-y-2 backdrop-blur-md min-w-[200px]">
                {/* Header: Exact Timestamp & Packet ID */}
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-main)] pb-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-secondary)]">
                    <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span className="font-semibold text-[var(--text-primary)]">{exactTimeStr}</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-main)]">
                    #{point.id}
                  </span>
                </div>

                {/* Subtitle date */}
                <div className="text-[10px] text-[var(--text-muted)] font-mono -mt-1">
                  {dateStr}
                </div>

                {/* Exact Ping Metric */}
                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                    <span className="font-semibold text-xs">Ping:</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black font-mono text-blue-600 dark:text-blue-400">
                      {point.ping} ms
                    </span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${pingQuality.color}`}>
                      {pingQuality.label}
                    </span>
                  </div>
                </div>

                {/* RFC 3550 Jitter Metric */}
                {(activeMetric === 'both' || activeMetric === 'jitter') && (
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      <span className="font-semibold">Jitter:</span>
                    </div>
                    <span className="font-bold font-mono text-amber-600 dark:text-amber-400">
                      {point.jitter} ms
                    </span>
                  </div>
                )}

                {/* Arrow Pointer */}
                <div
                  className={`absolute left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[var(--bg-card)] border-[var(--border-main)] ${
                    isNearTop
                      ? '-top-1.5 border-t border-l'
                      : '-bottom-1.5 border-b border-r'
                  }`}
                  style={{ marginLeft: `${arrowOffset}px` }}
                />
              </div>
            </div>
          );
        })()}

        <div ref={containerRef} className="w-full">
          <svg
            ref={svgRef}
            className="w-full h-[220px] sm:h-[250px] overflow-visible select-none"
          />
        </div>

        {/* Legend */}
        <div className="mt-2 pt-2 border-t border-[var(--border-main)] flex items-center justify-between text-[11px] px-2 text-[var(--text-secondary)]">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-0.5 bg-blue-500 rounded-full" />
              <span>Ping (RTT ms)</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-0.5 bg-amber-500 border-dashed rounded-full" />
              <span>Jitter (Delay Variance ms)</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
            <Info className="w-3 h-3" />
            <span>Hover chart to inspect individual packets</span>
          </div>
        </div>
      </div>
    </div>
  );
};
