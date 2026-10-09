import React from 'react';
import { useNetwork } from '../context/NetworkContext';
import { LiveLatencyVisualizer } from './LiveLatencyVisualizer';
import {
  Globe,
  Radio,
  Cpu,
  Info,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Server,
} from 'lucide-react';

export const NetworkDiagnosticsView: React.FC = () => {
  const { browserInfo } = useNetwork();

  return (
    <div className="w-full max-w-4xl mx-auto py-2 sm:py-4 space-y-6 overflow-hidden">
      {/* Header */}
      <div className="px-1">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Browser Network Diagnostics
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
          Technical network parameters exposed through standard Web Standards (Network Information API, Navigator, and HTTP headers).
        </p>
      </div>

      {/* Real-Time Latency & RFC 3550 Jitter Visualizer */}
      <LiveLatencyVisualizer />

      {/* Available Web Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Connection State */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-main)] space-y-3 shadow-sm transition-colors duration-200">
          <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-wider">
            <Radio className="w-4 h-4" />
            <span>Connection State</span>
          </div>

          <div className="divide-y divide-[var(--border-main)] text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Connectivity Status</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{browserInfo.isOnline ? 'Online (Internet Reachable)' : 'Offline'}</span>
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Effective Connection Type</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {browserInfo.effectiveType}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Browser Downlink Estimate</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {browserInfo.downlinkEstimate}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Round-Trip Time (RTT Estimate)</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {browserInfo.rttEstimate}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Data Saver / Metered Mode</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {browserInfo.saveData ? 'Active (Save-Data Enabled)' : 'Disabled (Unmetered)'}
              </span>
            </div>
          </div>
        </div>

        {/* Server & Protocol Telemetry */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-main)] space-y-3 shadow-sm transition-colors duration-200">
          <div className="flex items-center gap-2.5 text-purple-600 dark:text-purple-400 font-bold text-xs uppercase tracking-wider">
            <Server className="w-4 h-4" />
            <span>Edge Server & Routing</span>
          </div>

          <div className="divide-y divide-[var(--border-main)] text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Public IP Address</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {browserInfo.clientIp}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Test Server Location</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {browserInfo.serverLocation}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Protocol</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {browserInfo.protocol}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">HTTP Version</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {browserInfo.httpVersion}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Transport Type</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {browserInfo.connectionType}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Truthful Disclosures: Unavailable in Browser Sandbox */}
      <div className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-main)] space-y-4 shadow-sm transition-colors duration-200">
        <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 font-bold text-sm">
          <ShieldCheck className="w-5 h-5 shrink-0" />
          <span>Browser Security Sandboxing & Unavailable Hardware Metrics</span>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Standard web browsers (Chrome, Safari, Firefox, Edge) execute web apps inside a secure sandbox to protect user privacy. Low-level 802.11 Wi-Fi frames, hardware radio chips, and internal router gateways are <strong>not accessible</strong> via browser JavaScript APIs.
        </p>

        <div className="divide-y divide-[var(--border-main)] rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-main)] p-4 text-xs space-y-0.5">
          {[
            { metric: 'Wi-Fi Name (SSID)', value: browserInfo.wifiSsid, reason: 'Restricted in browser to prevent physical geolocation fingerprinting.' },
            { metric: 'Wi-Fi Signal Strength (dBm)', value: browserInfo.wifiSignalDbm, reason: 'Low-level RF sensor data is not exposed to web applications.' },
            { metric: 'Wi-Fi Frequency & Channel (2.4/5/6 GHz)', value: browserInfo.wifiFrequency, reason: 'Requires native Android WifiManager OS permissions.' },
            { metric: 'Local Gateway / Router IP', value: browserInfo.routerGateway, reason: 'Local subnet scanning is blocked by browser cross-origin security.' },
            { metric: 'Configured DNS Servers', value: browserInfo.dnsServers, reason: 'System resolver configuration is internal to the host OS.' },
          ].map((item, idx) => (
            <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <span className="font-semibold text-[var(--text-primary)]">{item.metric}</span>
                <p className="text-[11px] text-[var(--text-muted)]">{item.reason}</p>
              </div>
              <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 self-start sm:self-center break-words">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
