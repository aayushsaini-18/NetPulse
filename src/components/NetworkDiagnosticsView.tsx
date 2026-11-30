import React from 'react';
import { useNetwork } from '../context/NetworkContext';
import { LiveLatencyVisualizer } from './LiveLatencyVisualizer';
import { Radio, ShieldCheck, CheckCircle2, Server } from 'lucide-react';

export const NetworkDiagnosticsView: React.FC = () => {
  const { browserInfo } = useNetwork();

  return (
    <div className="w-full space-y-8 py-2 sm:py-4 overflow-hidden">
      {/* Header */}
      <div className="space-y-2 border-b border-[var(--ink-faint)] pb-5">
        <div className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] font-semibold">
          Module 03 · Telemetry &amp; Environment
        </div>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[var(--ink)] [text-wrap:balance]">
          Browser Network Diagnostics
        </h2>
        <p className="text-sm text-[var(--ink-dim)] max-w-2xl leading-relaxed">
          Technical network parameters exposed through standard Web Standards (Network Information API, Navigator, and HTTP headers).
        </p>
      </div>

      {/* Real-Time Latency & RFC 3550 Jitter Visualizer */}
      <LiveLatencyVisualizer />

      {/* Available Web Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Connection State */}
        <div className="p-5 sm:p-6 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] space-y-3 transition-colors duration-200">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
            <Radio className="w-4 h-4" />
            <span>Connection State</span>
          </div>

          <div className="divide-y divide-[var(--ink-faint)] text-xs">
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Connectivity Status</span>
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{browserInfo.isOnline ? 'Online (Reachable)' : 'Offline'}</span>
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Effective Connection Type</span>
              <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
                {browserInfo.effectiveType}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Browser Downlink Estimate</span>
              <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
                {browserInfo.downlinkEstimate}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Round-Trip Time (RTT Estimate)</span>
              <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
                {browserInfo.rttEstimate}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Data Saver / Metered Mode</span>
              <span className="font-mono font-semibold text-[var(--ink)]">
                {browserInfo.saveData ? 'Active (Save-Data Enabled)' : 'Disabled (Unmetered)'}
              </span>
            </div>
          </div>
        </div>

        {/* Server & Protocol Telemetry */}
        <div className="p-5 sm:p-6 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] space-y-3 transition-colors duration-200">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
            <Server className="w-4 h-4" />
            <span>Edge Server &amp; Routing</span>
          </div>

          <div className="divide-y divide-[var(--ink-faint)] text-xs">
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Public IP Address</span>
              <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
                {browserInfo.clientIp}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Test Server Location</span>
              <span className="font-semibold text-[var(--ink)] text-right">
                {browserInfo.serverLocation}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Protocol</span>
              <span className="font-mono font-semibold text-[var(--ink)]">
                {browserInfo.protocol}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">HTTP Version</span>
              <span className="font-mono font-semibold text-[var(--ink)]">
                {browserInfo.httpVersion}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <span className="text-[var(--ink-dim)]">Transport Type</span>
              <span className="font-mono font-semibold text-[var(--ink)]">
                {browserInfo.connectionType}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Truthful Disclosures: Unavailable in Browser Sandbox */}
      <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--ink-faint)] space-y-4 transition-colors duration-200">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Browser Security Sandboxing &amp; Unavailable Hardware Metrics</span>
        </div>

        <p className="text-xs sm:text-sm text-[var(--ink-dim)] leading-relaxed max-w-3xl">
          Standard web browsers execute web apps inside a secure sandbox to protect user privacy. Low-level 802.11 Wi-Fi frames, hardware radio chips, and internal router gateways are <strong className="text-[var(--ink)]">not accessible</strong> via browser JavaScript APIs.
        </p>

        <div className="divide-y divide-[var(--ink-faint)] text-xs">
          {[
            { metric: 'Wi-Fi Name (SSID)', value: browserInfo.wifiSsid, reason: 'Restricted in browser to prevent physical geolocation fingerprinting.' },
            { metric: 'Wi-Fi Signal Strength (dBm)', value: browserInfo.wifiSignalDbm, reason: 'Low-level RF sensor data is not exposed to web applications.' },
            { metric: 'Wi-Fi Frequency & Channel (2.4/5/6 GHz)', value: browserInfo.wifiFrequency, reason: 'Requires native OS Wi-Fi permissions.' },
            { metric: 'Local Gateway / Router IP', value: browserInfo.routerGateway, reason: 'Local subnet scanning is blocked by browser cross-origin security.' },
            { metric: 'Configured DNS Servers', value: browserInfo.dnsServers, reason: 'System resolver configuration is internal to the host OS.' },
          ].map((item, idx) => (
            <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div>
                <span className="font-semibold text-[var(--ink)]">{item.metric}</span>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">{item.reason}</p>
              </div>
              <span className="text-xs font-mono font-semibold text-[var(--accent)] self-start sm:self-center break-words">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
