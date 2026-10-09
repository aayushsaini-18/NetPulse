export type SpeedTestStage =
  | 'idle'
  | 'download'
  | 'upload'
  | 'latency'
  | 'analyzing'
  | 'completed'
  | 'error';

export type QualityRating = 'Excellent' | 'Good' | 'Fair' | 'Poor';

export interface SpeedMetrics {
  downloadCurrent: number; // Current instantaneous Mbps
  downloadAvg: number; // Sustained average Mbps
  downloadPeak: number; // Peak Mbps
  uploadCurrent: number; // Current instantaneous Mbps
  uploadAvg: number; // Sustained average Mbps
  uploadPeak: number; // Peak Mbps
  ping: number; // Average latency ms
  pingMin: number; // Lowest latency ms
  pingMax: number; // Highest latency ms
  jitter: number; // Jitter ms
  packetLoss: number; // Packet loss %
  stability: number; // Stability % (0-100)
  phaseProgress: number; // 0-100% of the active phase
  latencySamplesTested?: number;
  latencySamplesTotal?: number;
  samples: {
    timestamp: number;
    speed: number;
    stage: 'download' | 'upload';
  }[];
  // Backwards-compatible aliases:
  downloadSpeed: number;
  uploadSpeed: number;
  peakDownload: number;
  peakUpload: number;
}

export interface NetworkScore {
  overallScore: number; // 0-100
  speedScore: number;
  latencyScore: number;
  stabilityScore: number;
  uploadScore: number;
  rating: QualityRating;
  summary: string;
}

export interface UseCaseRecommendation {
  id: string;
  title: string;
  iconName: string;
  rating: QualityRating;
  explanation: string;
  detailedRequirements: {
    label: string;
    actual: string;
    required: string;
    passed: boolean;
  }[];
}

export interface SpeedTestHistoryRecord {
  id: string;
  timestamp: number;
  connectionType: string;
  download: number;
  upload: number;
  peakDownload: number;
  peakUpload: number;
  ping: number;
  pingMin?: number;
  pingMax?: number;
  jitter: number;
  packetLoss: number;
  score: number;
  rating: QualityRating;
}
