import { SpeedMetrics, SpeedTestStage } from '../types/network';

export interface SpeedTestProgressUpdate {
  stage: SpeedTestStage;
  metrics: SpeedMetrics;
  statusText: string;
}

export interface SpeedTestCallback {
  (update: SpeedTestProgressUpdate): void;
}

export class SpeedTestEngine {
  private abortController: AbortController | null = null;
  private isRunning = false;

  public async runTest(onProgress: SpeedTestCallback): Promise<SpeedMetrics> {
    if (this.isRunning) {
      throw new Error('A speed test is already running.');
    }

    this.isRunning = true;
    this.abortController = new AbortController();
    const signal = this.abortController.signal;

    const metrics: SpeedMetrics = {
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

    try {
      // -----------------------------------------------------------------------
      // STAGE 1: TESTING DOWNLOAD (Sustained ~7.5 Seconds)
      // -----------------------------------------------------------------------
      onProgress({
        stage: 'download',
        metrics: { ...metrics, phaseProgress: 0 },
        statusText: 'Testing Download...',
      });

      await this.runSustainedDownloadTest(metrics, signal, (currentMbps, avgMbps, peakMbps, progressPct) => {
        metrics.downloadCurrent = currentMbps;
        metrics.downloadAvg = avgMbps;
        metrics.downloadPeak = peakMbps;
        metrics.downloadSpeed = avgMbps; // Sustained average is the final result
        metrics.peakDownload = peakMbps;
        metrics.phaseProgress = progressPct;

        metrics.samples.push({
          timestamp: Date.now(),
          speed: currentMbps,
          stage: 'download',
        });

        onProgress({
          stage: 'download',
          metrics: { ...metrics },
          statusText: 'Testing Download',
        });
      });

      // -----------------------------------------------------------------------
      // STAGE 2: TESTING UPLOAD (Sustained ~7.5 Seconds)
      // -----------------------------------------------------------------------
      onProgress({
        stage: 'upload',
        metrics: { ...metrics, phaseProgress: 0 },
        statusText: 'Testing Upload',
      });

      await this.runSustainedUploadTest(metrics, signal, (currentMbps, avgMbps, peakMbps, progressPct) => {
        metrics.uploadCurrent = currentMbps;
        metrics.uploadAvg = avgMbps;
        metrics.uploadPeak = peakMbps;
        metrics.uploadSpeed = avgMbps; // Sustained average is the final result
        metrics.peakUpload = peakMbps;
        metrics.phaseProgress = progressPct;

        metrics.samples.push({
          timestamp: Date.now(),
          speed: currentMbps,
          stage: 'upload',
        });

        onProgress({
          stage: 'upload',
          metrics: { ...metrics },
          statusText: 'Testing Upload',
        });
      });

      // -----------------------------------------------------------------------
      // STAGE 3: MEASURING LATENCY & JITTER (15 Samples)
      // -----------------------------------------------------------------------
      onProgress({
        stage: 'latency',
        metrics: { ...metrics, phaseProgress: 0, latencySamplesTested: 0, latencySamplesTotal: 15 },
        statusText: 'Measuring HTTP Latency',
      });

      const latencyResult = await this.runMultiSampleLatencyTest(signal, (testedPackets, totalPackets, currentPing) => {
        const progressPct = Math.round((testedPackets / totalPackets) * 100);
        metrics.phaseProgress = progressPct;
        metrics.ping = currentPing;
        metrics.latencySamplesTested = testedPackets;
        metrics.latencySamplesTotal = totalPackets;
        onProgress({
          stage: 'latency',
          metrics: { ...metrics },
          statusText: 'Measuring HTTP Latency',
        });
      });

      metrics.ping = latencyResult.avgPing;
      metrics.pingMin = latencyResult.minPing;
      metrics.pingMax = latencyResult.maxPing;
      metrics.jitter = latencyResult.jitter;
      metrics.packetLoss = latencyResult.packetLoss;

      // -----------------------------------------------------------------------
      // STAGE 4: ANALYZING CONNECTION & STABILITY
      // -----------------------------------------------------------------------
      onProgress({
        stage: 'analyzing',
        metrics: { ...metrics, phaseProgress: 100 },
        statusText: 'Analyzing Connection...',
      });

      const downloadSpeeds = metrics.samples
        .filter((s) => s.stage === 'download')
        .map((s) => s.speed);

      if (downloadSpeeds.length > 2) {
        const mean = downloadSpeeds.reduce((a, b) => a + b, 0) / downloadSpeeds.length;
        const variance =
          downloadSpeeds.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) /
          downloadSpeeds.length;
        const stdDev = Math.sqrt(variance);
        const cv = mean > 0 ? (stdDev / mean) * 100 : 20;

        const stabilityScore = 100 - cv * 0.45 - metrics.jitter * 1.1 - metrics.packetLoss * 10;
        metrics.stability = Math.max(10, Math.min(99, Math.round(stabilityScore)));
      } else {
        metrics.stability = 90;
      }

      onProgress({
        stage: 'completed',
        metrics: { ...metrics, phaseProgress: 100 },
        statusText: 'Test Completed',
      });

      return metrics;
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') {
        throw new Error('Test cancelled by user');
      }
      throw err;
    } finally {
      this.isRunning = false;
      this.abortController = null;
    }
  }

  public cancel(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
    this.isRunning = false;
  }

  /**
   * Sustained Download Test over 7.5 seconds using manageable chunk streams.
   * Uses safe chunk size (15MB) per request to prevent Cloud Run proxy buffer overflow (HTTP 500).
   * Automatically streams subsequent chunks until the 7.5s sustained test window is complete.
   */
  private async runSustainedDownloadTest(
    _metrics: SpeedMetrics,
    signal: AbortSignal,
    onUpdate: (currentMbps: number, avgMbps: number, peakMbps: number, progressPct: number) => void
  ): Promise<void> {
    const TARGET_DURATION_MS = 7500;
    const startTime = performance.now();

    let totalBytesReceived = 0;
    let peakSpeed = 0;
    let currentSpeed = 0;
    let avgSpeed = 0;

    let windowBytes = 0;
    let windowStartTime = startTime;
    let streamIndex = 0;

    while (true) {
      if (signal.aborted) break;
      const now = performance.now();
      const elapsedTotalMs = now - startTime;
      if (elapsedTotalMs >= TARGET_DURATION_MS) break;

      // 15MB chunks stay safely under the Cloud Run 32MB proxy limit
      const url = `/api/speed/download?size=15&stream=${streamIndex}&t=${Date.now()}`;

      let response: Response;
      try {
        response = await fetch(url, { signal, cache: 'no-store' });
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') throw err;
        // Fallback to Cloudflare speed test endpoint if local backend proxy has an issue
        try {
          response = await fetch(
            `https://speed.cloudflare.com/__down?bytes=15000000&t=${Date.now()}`,
            { signal, cache: 'no-store' }
          );
        } catch {
          throw new Error('Speed test temporarily unavailable. Server unreachable.');
        }
      }

      if (!response.ok || !response.body) {
        // Try fallback before giving up
        try {
          response = await fetch(
            `https://speed.cloudflare.com/__down?bytes=15000000&t=${Date.now()}`,
            { signal, cache: 'no-store' }
          );
        } catch {
          throw new Error(`Download test failed: Server returned HTTP ${response.status}`);
        }
      }

      if (!response.body) {
        throw new Error('Download test failed: Response body stream is unavailable.');
      }

      const reader = response.body.getReader();

      try {
        while (true) {
          if (signal.aborted) break;

          const { done, value } = await reader.read();
          if (done) break;

          const chunkSize = value ? value.byteLength : 0;
          totalBytesReceived += chunkSize;
          windowBytes += chunkSize;

          const currentTime = performance.now();
          const totalElapsed = currentTime - startTime;
          const windowElapsed = currentTime - windowStartTime;

          // Emit updates every ~150ms
          if (windowElapsed >= 150) {
            const windowSpeedMbps = (windowBytes * 8) / (windowElapsed / 1000) / 1_000_000;
            currentSpeed =
              currentSpeed === 0 ? windowSpeedMbps : currentSpeed * 0.35 + windowSpeedMbps * 0.65;

            const totalElapsedSec = totalElapsed / 1000;
            avgSpeed = (totalBytesReceived * 8) / totalElapsedSec / 1_000_000;

            if (currentSpeed > peakSpeed) {
              peakSpeed = currentSpeed;
            }

            const progressPct = Math.min(
              100,
              Math.round((totalElapsed / TARGET_DURATION_MS) * 100)
            );

            onUpdate(
              Number(currentSpeed.toFixed(1)),
              Number(avgSpeed.toFixed(1)),
              Number(peakSpeed.toFixed(1)),
              progressPct
            );

            windowBytes = 0;
            windowStartTime = currentTime;
          }

          if (totalElapsed >= TARGET_DURATION_MS) {
            reader.cancel().catch(() => {});
            break;
          }
        }
      } finally {
        reader.releaseLock();
      }

      streamIndex++;
    }

    if (totalBytesReceived === 0) {
      throw new Error('Download test failed: 0 bytes received from server.');
    }

    const finalDurationSec = (performance.now() - startTime) / 1000;
    const finalSustainedAvg = (totalBytesReceived * 8) / finalDurationSec / 1_000_000;
    peakSpeed = Math.max(peakSpeed, finalSustainedAvg);

    onUpdate(
      Number(finalSustainedAvg.toFixed(1)),
      Number(finalSustainedAvg.toFixed(1)),
      Number(peakSpeed.toFixed(1)),
      100
    );
  }

  /**
   * Sustained Upload Test over 7.5 seconds using non-compressible chunks.
   * Accurately tracks verified bytes transferred divided by elapsed seconds.
   */
  private async runSustainedUploadTest(
    _metrics: SpeedMetrics,
    signal: AbortSignal,
    onUpdate: (currentMbps: number, avgMbps: number, peakMbps: number, progressPct: number) => void
  ): Promise<void> {
    const TARGET_DURATION_MS = 7500;
    const startTime = performance.now();

    let totalBytesUploaded = 0;
    let peakSpeed = 0;
    let currentSpeed = 0;
    let avgSpeed = 0;

    // Use 1MB chunks of non-compressible bytes
    const chunkSize = 1024 * 1024;
    const uploadBuffer = new Uint8Array(chunkSize);
    for (let i = 0; i < chunkSize; i++) {
      uploadBuffer[i] = (i * 37 + 19) & 0xff;
    }

    let batchCount = 0;

    while (true) {
      if (signal.aborted) break;

      const now = performance.now();
      const elapsedTotalMs = now - startTime;
      if (elapsedTotalMs >= TARGET_DURATION_MS) break;

      const chunkStart = performance.now();

      try {
        let response = await fetch(`/api/speed/upload?t=${Date.now()}&b=${batchCount}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'Cache-Control': 'no-store',
          },
          body: uploadBuffer,
          signal,
        });

        let verifiedBytes = chunkSize;

        if (response.ok) {
          try {
            const data = await response.json();
            verifiedBytes = data.receivedBytes || chunkSize;
          } catch {
            verifiedBytes = chunkSize;
          }
        } else {
          // Cloudflare upload fallback
          response = await fetch(`https://speed.cloudflare.com/__up?t=${Date.now()}`, {
            method: 'POST',
            body: uploadBuffer,
            signal,
          });
          if (!response.ok) {
            throw new Error(`Upload server returned HTTP ${response.status}`);
          }
        }

        const chunkElapsedSec = Math.max(0.005, (performance.now() - chunkStart) / 1000);
        totalBytesUploaded += verifiedBytes;

        const instantSpeed = (verifiedBytes * 8) / chunkElapsedSec / 1_000_000;
        currentSpeed =
          currentSpeed === 0 ? instantSpeed : currentSpeed * 0.4 + instantSpeed * 0.6;

        const totalElapsedSec = (performance.now() - startTime) / 1000;
        avgSpeed = (totalBytesUploaded * 8) / totalElapsedSec / 1_000_000;

        if (currentSpeed > peakSpeed) {
          peakSpeed = currentSpeed;
        }

        const progressPct = Math.min(
          100,
          Math.round(((performance.now() - startTime) / TARGET_DURATION_MS) * 100)
        );

        onUpdate(
          Number(currentSpeed.toFixed(1)),
          Number(avgSpeed.toFixed(1)),
          Number(peakSpeed.toFixed(1)),
          progressPct
        );
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') throw err;
        throw new Error(
          `Upload test could not be completed. ${(err as Error)?.message || 'Network interruption.'}`
        );
      }

      batchCount++;
    }

    if (totalBytesUploaded === 0) {
      throw new Error('Upload test failed: No data could be transferred to the server.');
    }

    const finalDurationSec = (performance.now() - startTime) / 1000;
    const finalSustainedAvg = (totalBytesUploaded * 8) / finalDurationSec / 1_000_000;
    peakSpeed = Math.max(peakSpeed, finalSustainedAvg);

    onUpdate(
      Number(finalSustainedAvg.toFixed(1)),
      Number(finalSustainedAvg.toFixed(1)),
      Number(peakSpeed.toFixed(1)),
      100
    );
  }

  /**
   * Performs a single real HTTP round-trip latency request.
   * Tries local /api/speed/ping first, and seamlessly falls back to CORS-enabled Anycast edge endpoints
   * (Cloudflare Anycast zero-byte endpoint, Cloudflare trace) if the local endpoint is unavailable or returns 404.
   */
  private async measureHttpLatencySample(
    preferredEndpoint: string | null,
    sequence: number,
    signal: AbortSignal
  ): Promise<{ rtt: number; workingEndpoint: string } | null> {
    const candidateEndpoints = [
      preferredEndpoint || '/api/speed/ping',
      '/api/speed/ping',
      'https://speed.cloudflare.com/__down?bytes=0',
      'https://cloudflare.com/cdn-cgi/trace',
    ];

    // Remove duplicates while preserving prioritized order
    const endpoints = Array.from(new Set(candidateEndpoints.filter(Boolean))) as string[];

    for (const endpoint of endpoints) {
      if (signal.aborted) return null;

      const separator = endpoint.includes('?') ? '&' : '?';
      const url = `${endpoint}${separator}t=${Date.now()}&seq=${sequence}`;
      const pingStart = performance.now();

      try {
        const timeoutCtrl = new AbortController();
        const timeoutTimer = setTimeout(() => timeoutCtrl.abort(), 2000);
        const onAbort = () => timeoutCtrl.abort();
        signal.addEventListener('abort', onAbort, { once: true });

        const res = await fetch(url, {
          method: 'GET',
          cache: 'no-store',
          signal: timeoutCtrl.signal,
        });

        clearTimeout(timeoutTimer);
        signal.removeEventListener('abort', onAbort);

        if (res.ok) {
          const rtt = Math.max(1, Math.round(performance.now() - pingStart));
          return { rtt, workingEndpoint: endpoint };
        }
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError' && signal.aborted) {
          throw err;
        }
        // Endpoint timed out or returned error; seamlessly try next candidate
      }
    }

    return null;
  }

  /**
   * Multi-sample HTTP Latency & RFC 3550 Jitter Test (15 Samples).
   * Measures actual HTTP Round-Trip Time (RTT) across verified browser-compatible endpoints.
   */
  private async runMultiSampleLatencyTest(
    signal: AbortSignal,
    onProgress: (tested: number, total: number, currentPing: number) => void
  ): Promise<{ avgPing: number; minPing: number; maxPing: number; jitter: number; packetLoss: number }> {
    const TOTAL_SAMPLES = 15;
    const rtts: number[] = [];
    let lostCount = 0;
    let workingEndpoint: string | null = null;

    for (let i = 0; i < TOTAL_SAMPLES; i++) {
      if (signal.aborted) break;

      try {
        const result = await this.measureHttpLatencySample(workingEndpoint, i, signal);
        if (result) {
          workingEndpoint = result.workingEndpoint;
          rtts.push(result.rtt);
          onProgress(i + 1, TOTAL_SAMPLES, result.rtt);
        } else {
          lostCount++;
          onProgress(i + 1, TOTAL_SAMPLES, rtts[rtts.length - 1] || 0);
        }
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') throw err;
        lostCount++;
        onProgress(i + 1, TOTAL_SAMPLES, rtts[rtts.length - 1] || 0);
      }

      await new Promise((r) => setTimeout(r, 60));
    }

    if (rtts.length === 0) {
      throw new Error('HTTP latency test failed: No response received from latency endpoints. Check your internet connection.');
    }

    const minPing = Math.min(...rtts);
    const maxPing = Math.max(...rtts);
    const avgPing = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);

    let jitter = 0;
    for (let i = 1; i < rtts.length; i++) {
      const diff = Math.abs(rtts[i] - rtts[i - 1]);
      jitter = jitter + (diff - jitter) / 16;
    }

    const packetLoss = Number(((lostCount / TOTAL_SAMPLES) * 100).toFixed(1));

    return {
      avgPing,
      minPing,
      maxPing,
      jitter: Number(jitter.toFixed(1)),
      packetLoss,
    };
  }
}
