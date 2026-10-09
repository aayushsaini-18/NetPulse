import React, { useState, useEffect, useCallback } from 'react';
import { WifiOff, Wifi, X, RefreshCw } from 'lucide-react';

interface OfflineBannerProps {
  onStatusChange?: (isOnline: boolean) => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ onStatusChange }) => {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [wasOffline, setWasOffline] = useState<boolean>(false);
  const [showRestored, setShowRestored] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setIsDismissed(false);
      onStatusChange?.(true);

      // If user was previously offline, display a temporary "restored" feedback banner
      setWasOffline((prev) => {
        if (prev) {
          setShowRestored(true);
        }
        return false;
      });
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
      setShowRestored(false);
      setIsDismissed(false);
      onStatusChange?.(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [onStatusChange]);

  // Automatically dismiss the "Connection restored" badge after 3.5 seconds
  useEffect(() => {
    if (!showRestored) return;
    const timer = setTimeout(() => {
      setShowRestored(false);
    }, 3500);
    return () => clearTimeout(timer);
  }, [showRestored]);

  // Quick manual connectivity check
  const handleCheckConnection = useCallback(async () => {
    setIsChecking(true);
    try {
      // Use timestamped fetch to verify real-world network connectivity
      const endpoints = ['/api/speed/ping', 'https://speed.cloudflare.com/__down?bytes=0'];
      let isReachable = false;

      for (const ep of endpoints) {
        try {
          const res = await fetch(`${ep}${ep.includes('?') ? '&' : '?'}t=${Date.now()}`, {
            method: 'GET',
            cache: 'no-store',
          });
          if (res.ok) {
            isReachable = true;
            break;
          }
        } catch {
          // try next
        }
      }

      if (isReachable) {
        setIsOnline(true);
        setIsDismissed(false);
        setShowRestored(true);
        setWasOffline(false);
        onStatusChange?.(true);
      } else {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setIsOnline(false);
        }
      }
    } catch {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
      }
    } finally {
      setIsChecking(false);
    }
  }, [onStatusChange]);

  // If online and not showing the temporary "Connection Restored" confirmation, render nothing
  if (isOnline && !showRestored) {
    return null;
  }

  // If user explicitly dismissed the offline notification during this offline session
  if (!isOnline && isDismissed) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`w-full z-50 transition-all duration-300 ease-out border-b text-xs sm:text-sm font-medium ${
        showRestored
          ? 'bg-emerald-500/10 dark:bg-emerald-950/40 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
          : 'bg-amber-500/10 dark:bg-amber-950/45 border-amber-500/30 text-amber-900 dark:text-amber-200 shadow-xs'
      }`}
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-3">
        {/* Left: Indicator & Message */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {showRestored ? (
            <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0">
              <Wifi className="w-3.5 h-3.5 animate-pulse" />
            </div>
          ) : (
            <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <WifiOff className="w-3.5 h-3.5 animate-pulse" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            {showRestored ? (
              <div className="flex items-center gap-2">
                <span className="font-bold text-emerald-700 dark:text-emerald-400">Back Online:</span>
                <span className="truncate">Connection restored. You can now run speed tests.</span>
              </div>
            ) : (
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-extrabold tracking-wider uppercase bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                  Offline
                </span>
                <span className="truncate font-semibold text-amber-950 dark:text-amber-100">
                  Connection lost.
                </span>
                <span className="hidden sm:inline text-amber-800/80 dark:text-amber-300/80 text-xs">
                  NetPulse requires an active internet connection to test speeds.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {!showRestored && (
            <button
              onClick={handleCheckConnection}
              disabled={isChecking}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 text-amber-900 dark:text-amber-200 transition-all cursor-pointer disabled:opacity-50"
              title="Test connection"
            >
              <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
              <span className="hidden xs:inline">Check</span>
            </button>
          )}

          <button
            onClick={() => {
              if (showRestored) {
                setShowRestored(false);
              } else {
                setIsDismissed(true);
              }
            }}
            className="p-1 rounded-lg text-amber-800/70 hover:text-amber-950 dark:text-amber-300/70 dark:hover:text-amber-100 hover:bg-amber-500/20 transition-colors cursor-pointer"
            aria-label="Dismiss banner"
            title="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
