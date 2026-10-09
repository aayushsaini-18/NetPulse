export interface BrowserNetworkInfo {
  isOnline: boolean;
  effectiveType: string;
  downlinkEstimate: string;
  rttEstimate: string;
  saveData: boolean;
  connectionType: string;
  clientIp: string;
  serverLocation: string;
  protocol: string;
  httpVersion: string;
  userAgent: string;

  // Unavailable in browser sandbox
  wifiSsid: string;
  wifiSignalDbm: string;
  wifiFrequency: string;
  wifiLinkSpeed: string;
  routerGateway: string;
  dnsServers: string;
}

export class NetworkDetector {
  private listeners: Set<(info: BrowserNetworkInfo) => void> = new Set();
  private currentInfo: BrowserNetworkInfo;

  constructor() {
    this.currentInfo = this.readCurrentBrowserInfo();
    this.initListeners();
    this.fetchServerInfo();
  }

  public getInfo(): BrowserNetworkInfo {
    return { ...this.currentInfo };
  }

  public addListener(listener: (info: BrowserNetworkInfo) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private readCurrentBrowserInfo(): BrowserNetworkInfo {
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const navConn = (
      navigator as unknown as {
        connection?: {
          effectiveType?: string;
          downlink?: number;
          rtt?: number;
          saveData?: boolean;
          type?: string;
        };
      }
    ).connection;

    return {
      isOnline,
      effectiveType: navConn?.effectiveType ? navConn.effectiveType.toUpperCase() : 'Available',
      downlinkEstimate: navConn?.downlink ? `${navConn.downlink} Mbps` : 'Unavailable',
      rttEstimate: navConn?.rtt ? `${navConn.rtt} ms` : 'Unavailable',
      saveData: navConn?.saveData || false,
      connectionType: navConn?.type ? navConn.type : 'Standard Web Connection',
      clientIp: 'Detecting...',
      serverLocation: 'Detecting...',
      protocol: 'HTTPS',
      httpVersion: 'HTTP/2',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser',

      // Explicitly truthful unavailable values
      wifiSsid: 'Not available in browser',
      wifiSignalDbm: 'Not available in browser',
      wifiFrequency: 'Not available in browser',
      wifiLinkSpeed: 'Not available in browser',
      routerGateway: 'Not available in browser',
      dnsServers: 'Not available in browser',
    };
  }

  private initListeners(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', () => {
      this.currentInfo.isOnline = true;
      this.notify();
    });

    window.addEventListener('offline', () => {
      this.currentInfo.isOnline = false;
      this.notify();
    });

    const navConn = (
      navigator as unknown as {
        connection?: EventTarget & {
          effectiveType?: string;
          downlink?: number;
          rtt?: number;
          saveData?: boolean;
          type?: string;
        };
      }
    ).connection;

    if (navConn) {
      navConn.addEventListener('change', () => {
        this.currentInfo.effectiveType = navConn.effectiveType
          ? navConn.effectiveType.toUpperCase()
          : 'Available';
        this.currentInfo.downlinkEstimate = navConn.downlink
          ? `${navConn.downlink} Mbps`
          : 'Unavailable';
        this.currentInfo.rttEstimate = navConn.rtt ? `${navConn.rtt} ms` : 'Unavailable';
        this.currentInfo.saveData = !!navConn.saveData;
        if (navConn.type) {
          this.currentInfo.connectionType = navConn.type;
        }
        this.notify();
      });
    }
  }

  public async fetchServerInfo(): Promise<void> {
    try {
      const res = await fetch('/api/network/info');
      if (res.ok) {
        const data = await res.json();
        this.currentInfo.clientIp = data.ip || '127.0.0.1';
        this.currentInfo.serverLocation = data.serverLocation || 'Edge Server';
        this.currentInfo.protocol = data.protocol || 'HTTP';
        this.currentInfo.httpVersion = data.httpVersion ? `HTTP/${data.httpVersion}` : 'HTTP/1.1';
        this.notify();
        return;
      }
    } catch {
      // Fallback below
    }

    // Edge fallback for client IP and location using Cloudflare exposed edge headers
    try {
      const cfRes = await fetch('https://speed.cloudflare.com/__down?bytes=0', { cache: 'no-store' });
      const ip = cfRes.headers.get('cf-meta-ip');
      const city = cfRes.headers.get('city');
      const country = cfRes.headers.get('country');
      const colo = cfRes.headers.get('colo');

      if (ip) {
        this.currentInfo.clientIp = ip;
        this.currentInfo.serverLocation = city && country ? `${city}, ${country} (${colo || 'Edge'})` : 'Global Anycast Edge';
        this.currentInfo.protocol = typeof window !== 'undefined' ? window.location.protocol.replace(':', '').toUpperCase() : 'HTTPS';
        this.currentInfo.httpVersion = 'HTTP/2';
        this.notify();
        return;
      }
    } catch {
      // Ignore
    }

    this.currentInfo.clientIp = 'Client Connected';
    this.currentInfo.serverLocation = 'Edge Server';
    this.notify();
  }

  private notify(): void {
    const info = this.getInfo();
    this.listeners.forEach((l) => l(info));
  }
}

export const networkDetector = new NetworkDetector();
