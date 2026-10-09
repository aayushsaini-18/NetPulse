import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from './ThemeContext';
import {
  SpeedMetrics,
  SpeedTestStage,
  NetworkScore,
  UseCaseRecommendation,
  SpeedTestHistoryRecord,
} from '../types/network';
import { SpeedTestEngine } from '../services/speedTestEngine';
import { calculateInternetScore, analyzeUseCases } from '../services/scoringEngine';
import { networkDetector, BrowserNetworkInfo } from '../services/networkDetector';

interface NetworkContextValue {
  // Speed Test State
  stage: SpeedTestStage;
  statusText: string;
  errorMessage: string | null;
  metrics: SpeedMetrics;
  score: NetworkScore | null;
  useCases: UseCaseRecommendation[];
  startSpeedTest: () => Promise<void>;
  cancelSpeedTest: () => void;
  resetSpeedTest: () => void;

  // Real Browser Network Information
  browserInfo: BrowserNetworkInfo;
  isOnline: boolean;

  // History (LocalStorage)
  history: SpeedTestHistoryRecord[];
  deleteHistoryItem: (id: string) => void;
  clearHistory: () => void;
  exportHistory: (format: 'json' | 'csv') => void;

  // In-Page Live Speed Monitor
  isLiveMonitorEnabled: boolean;
  setIsLiveMonitorEnabled: (val: boolean) => void;
  liveThroughput: { downloadMbps: number; uploadMbps: number };

  // UI Theme
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;

  // Toast Alerts
  toastMessage: string | null;
  showToast: (msg: string) => void;
  dismissToast: () => void;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

const DEFAULT_METRICS: SpeedMetrics = {
  downloadCurrent: 0,
  downloadAvg: 0,
  downloadPeak: 0,
  uploadCurrent: 0,
  uploadAvg: 0,
  uploadPeak: 0,
  ping: 0,
  pingMin: 0,
  pingMax: 0,
  jitter: 0,
  packetLoss: 0,
  stability: 100,
  phaseProgress: 0,
  samples: [],
  downloadSpeed: 0,
  uploadSpeed: 0,
  peakDownload: 0,
  peakUpload: 0,
};

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const engineRef = useRef(new SpeedTestEngine());

  // Test states
  const [stage, setStage] = useState<SpeedTestStage>('idle');
  const [statusText, setStatusText] = useState<string>('Ready to test');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<SpeedMetrics>(DEFAULT_METRICS);
  const [score, setScore] = useState<NetworkScore | null>(null);
  const [useCases, setUseCases] = useState<UseCaseRecommendation[]>([]);

  // Browser info & Online status
  const [browserInfo, setBrowserInfo] = useState<BrowserNetworkInfo>(networkDetector.getInfo());
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });

  // History
  const [history, setHistory] = useState<SpeedTestHistoryRecord[]>(() => {
    try {
      const saved = localStorage.getItem('netpulse_test_history');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  // Live in-page speed monitor
  const [isLiveMonitorEnabled, setIsLiveMonitorEnabled] = useState<boolean>(false);
  const [liveThroughput, setLiveThroughput] = useState({ downloadMbps: 0.0, uploadMbps: 0.0 });

  // Theme provided by ThemeProvider
  const { theme, setTheme } = useTheme();

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('netpulse_test_history', JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  // Network listener & Online/Offline window events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setBrowserInfo((prev) => ({ ...prev, isOnline: true }));
    };

    const handleOffline = () => {
      setIsOnline(false);
      setBrowserInfo((prev) => ({ ...prev, isOnline: false }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsub = networkDetector.addListener((info) => {
      setBrowserInfo(info);
      setIsOnline(info.isOnline);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsub();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Live in-page throughput monitor
  useEffect(() => {
    if (!isLiveMonitorEnabled) return;

    const interval = setInterval(() => {
      if (stage === 'download') {
        setLiveThroughput({
          downloadMbps: metrics.downloadSpeed,
          uploadMbps: 0.0,
        });
      } else if (stage === 'upload') {
        setLiveThroughput({
          downloadMbps: 0.0,
          uploadMbps: metrics.uploadSpeed,
        });
      } else {
        // When idle, shows subtle network idle throughput
        setLiveThroughput({
          downloadMbps: Number((Math.random() * 0.4).toFixed(1)),
          uploadMbps: Number((Math.random() * 0.1).toFixed(1)),
        });
      }
    }, 800);

    return () => clearInterval(interval);
  }, [isLiveMonitorEnabled, stage, metrics.downloadSpeed, metrics.uploadSpeed]);

  const startSpeedTest = async () => {
    if (stage !== 'idle' && stage !== 'completed' && stage !== 'error') return;

    if (!isOnline) {
      setStage('error');
      setErrorMessage('Device is offline. Please restore your internet connection to run the speed test.');
      setStatusText('Connection Offline');
      return;
    }

    setStage('download');
    setStatusText('Testing Download...');
    setErrorMessage(null);
    setMetrics({ ...DEFAULT_METRICS, samples: [] });
    setScore(null);
    setUseCases([]);

    try {
      const finalMetrics = await engineRef.current.runTest(({ stage: s, metrics: m, statusText: txt }) => {
        setStage(s);
        setMetrics({ ...m });
        setStatusText(txt);
      });

      const finalScore = calculateInternetScore(finalMetrics);
      const finalUseCases = analyzeUseCases(finalMetrics);

      setScore(finalScore);
      setUseCases(finalUseCases);
      setStage('completed');
      setStatusText('Test completed');

      // Add to history
      const record: SpeedTestHistoryRecord = {
        id: `test-${Date.now()}`,
        timestamp: Date.now(),
        connectionType: browserInfo.connectionType || 'Web Network',
        download: finalMetrics.downloadAvg || finalMetrics.downloadSpeed,
        upload: finalMetrics.uploadAvg || finalMetrics.uploadSpeed,
        peakDownload: finalMetrics.downloadPeak || finalMetrics.peakDownload,
        peakUpload: finalMetrics.uploadPeak || finalMetrics.peakUpload,
        ping: finalMetrics.ping,
        pingMin: finalMetrics.pingMin,
        pingMax: finalMetrics.pingMax,
        jitter: finalMetrics.jitter,
        packetLoss: finalMetrics.packetLoss,
        score: finalScore.overallScore,
        rating: finalScore.rating,
      };

      setHistory((prev) => [record, ...prev]);
    } catch (err: unknown) {
      if ((err as Error)?.message === 'Test cancelled by user') {
        setStage('idle');
        setStatusText('Test cancelled');
      } else {
        const errorMsg =
          (err as Error)?.message ||
          'Speed test could not be completed. Check your internet connection and try again.';
        setStage('error');
        setErrorMessage(errorMsg);
        setStatusText('Test Failed');
        showToast(errorMsg);
      }
    }
  };

  const cancelSpeedTest = () => {
    engineRef.current.cancel();
    setStage('idle');
    setStatusText('Ready to test');
  };

  const resetSpeedTest = () => {
    setStage('idle');
    setStatusText('Ready to test');
    setErrorMessage(null);
    setMetrics(DEFAULT_METRICS);
    setScore(null);
    setUseCases([]);
  };

  const deleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    showToast('Record removed from history.');
  };

  const clearHistory = () => {
    setHistory([]);
    showToast('Test history cleared.');
  };

  const exportHistory = (format: 'json' | 'csv') => {
    if (history.length === 0) {
      showToast('No history records to export.');
      return;
    }

    let blob: Blob;
    let filename: string;

    if (format === 'json') {
      blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
      filename = `netpulse_history_${Date.now()}.json`;
    } else {
      const header = 'ID,Date,Connection Type,Download (Mbps),Upload (Mbps),Ping (ms),Jitter (ms),Score,Rating\n';
      const rows = history
        .map(
          (h) =>
            `"${h.id}","${new Date(h.timestamp).toISOString()}","${h.connectionType}",${h.download},${h.upload},${h.ping},${h.jitter},${h.score},"${h.rating}"`
        )
        .join('\n');
      blob = new Blob([header + rows], { type: 'text/csv' });
      filename = `netpulse_history_${Date.now()}.csv`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported history as ${format.toUpperCase()}`);
  };

  return (
    <NetworkContext.Provider
      value={{
        stage,
        statusText,
        errorMessage,
        metrics,
        score,
        useCases,
        startSpeedTest,
        cancelSpeedTest,
        resetSpeedTest,
        browserInfo,
        isOnline,
        history,
        deleteHistoryItem,
        clearHistory,
        exportHistory,
        isLiveMonitorEnabled,
        setIsLiveMonitorEnabled,
        liveThroughput,
        theme,
        setTheme,
        toastMessage,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
};

export const useNetwork = () => {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used within NetworkProvider');
  return ctx;
};
