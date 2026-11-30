import { QualityRating, NetworkScore, UseCaseRecommendation, SpeedMetrics } from '../types/network';

export function getRatingColor(rating: QualityRating) {
  switch (rating) {
    case 'Excellent':
      return {
        text: 'text-emerald-700 dark:text-emerald-400',
        bg: 'bg-emerald-500/12',
        border: 'border-emerald-600/30 dark:border-emerald-500/30',
        badgeBg: 'bg-emerald-600 text-white font-bold',
        hex: '#10B981',
      };
    case 'Good':
      return {
        text: 'text-blue-700 dark:text-blue-400',
        bg: 'bg-blue-500/12',
        border: 'border-blue-600/30 dark:border-blue-500/30',
        badgeBg: 'bg-blue-600 text-white font-bold',
        hex: '#2563EB',
      };
    case 'Fair':
      return {
        text: 'text-amber-700 dark:text-amber-400',
        bg: 'bg-amber-500/12',
        border: 'border-amber-600/30 dark:border-amber-500/30',
        badgeBg: 'bg-amber-600 text-white font-bold',
        hex: '#D97706',
      };
    case 'Poor':
      return {
        text: 'text-rose-700 dark:text-rose-400',
        bg: 'bg-rose-500/12',
        border: 'border-rose-600/30 dark:border-rose-500/30',
        badgeBg: 'bg-rose-600 text-white font-bold',
        hex: '#E63946',
      };
  }
}

/**
 * Calculates a technically grounded 0-100 Connection Score.
 * Real weighted model based on:
 * - Download Throughput (30%)
 * - Upload Throughput (25%)
 * - Latency / Ping (20%)
 * - Jitter (15%)
 * - Stability (10%)
 */
export function calculateInternetScore(metrics: SpeedMetrics): NetworkScore {
  const downloadSpeed = metrics.downloadAvg || metrics.downloadSpeed;
  const uploadSpeed = metrics.uploadAvg || metrics.uploadSpeed;
  const { ping, jitter, packetLoss, stability } = metrics;

  // 1. Download Score (0-100)
  let speedScore = 0;
  if (downloadSpeed <= 0) speedScore = 0;
  else if (downloadSpeed < 5) speedScore = Math.min(35, downloadSpeed * 7);
  else if (downloadSpeed < 25) speedScore = 35 + ((downloadSpeed - 5) / 20) * 35; // 35-70
  else if (downloadSpeed < 100) speedScore = 70 + ((downloadSpeed - 25) / 75) * 22; // 70-92
  else speedScore = Math.min(100, 92 + ((downloadSpeed - 100) / 400) * 8);

  // 2. Upload Score (0-100)
  let uploadScore = 0;
  if (uploadSpeed <= 0) uploadScore = 0;
  else if (uploadSpeed < 3) uploadScore = Math.min(35, uploadSpeed * 11);
  else if (uploadSpeed < 15) uploadScore = 35 + ((uploadSpeed - 3) / 12) * 35;
  else if (uploadSpeed < 50) uploadScore = 70 + ((uploadSpeed - 15) / 35) * 22;
  else uploadScore = Math.min(100, 92 + ((uploadSpeed - 50) / 150) * 8);

  // 3. Latency Score (0-100): Lower is better
  let latencyScore = 0;
  if (ping <= 10) latencyScore = 100;
  else if (ping <= 25) latencyScore = 95 - ((ping - 10) / 15) * 10;
  else if (ping <= 50) latencyScore = 85 - ((ping - 25) / 25) * 15;
  else if (ping <= 100) latencyScore = 70 - ((ping - 50) / 50) * 25;
  else if (ping <= 200) latencyScore = 45 - ((ping - 100) / 100) * 25;
  else latencyScore = Math.max(5, 20 - ((ping - 200) / 200) * 15);

  // 4. Jitter Score (0-100): Lower is better
  let jitterScore = 0;
  if (jitter <= 2) jitterScore = 100;
  else if (jitter <= 8) jitterScore = 95 - ((jitter - 2) / 6) * 15;
  else if (jitter <= 20) jitterScore = 80 - ((jitter - 8) / 12) * 25;
  else jitterScore = Math.max(10, 55 - ((jitter - 20) / 40) * 40);

  // 5. Stability & Packet Loss
  const packetPenalty = packetLoss * 15;
  const stabilityScore = Math.max(0, Math.min(100, stability - packetPenalty));

  // Weighted overall calculation
  const overallRaw =
    speedScore * 0.30 +
    uploadScore * 0.25 +
    latencyScore * 0.20 +
    jitterScore * 0.15 +
    stabilityScore * 0.10;

  const overallScore = Math.round(Math.max(0, Math.min(100, overallRaw)));

  let rating: QualityRating = 'Poor';
  let summary = 'Connection exhibits high latency or low throughput.';

  if (overallScore >= 85) {
    rating = 'Excellent';
    summary = `High sustained bandwidth (${downloadSpeed.toFixed(0)} Mbps) and low latency (${Math.round(ping)} ms) suitable for demanding real-time applications.`;
  } else if (overallScore >= 70) {
    rating = 'Good';
    summary = `Reliable performance across HD streaming, remote productivity, and calls with ${Math.round(ping)} ms ping.`;
  } else if (overallScore >= 50) {
    rating = 'Fair';
    summary = `Adequate for standard web browsing, but may experience buffering during simultaneous high-bandwidth tasks.`;
  } else {
    rating = 'Poor';
    summary = `Connection shows high latency (${Math.round(ping)} ms) or restricted bandwidth (${downloadSpeed.toFixed(1)} Mbps).`;
  }

  return {
    overallScore,
    speedScore: Math.round(speedScore),
    latencyScore: Math.round(latencyScore),
    stabilityScore: Math.round(stabilityScore),
    uploadScore: Math.round(uploadScore),
    rating,
    summary,
  };
}

/**
 * Evaluates the 8 exact use cases specified by the prompt:
 * 1. 🎮 Gaming (strongly considers latency, jitter, packet loss)
 * 2. 📞 Video Calls (considers upload, download, latency, stability)
 * 3. ▶️ YouTube (considers download speed, stability)
 * 4. 🎬 4K Streaming (primarily download speed, stability)
 * 5. 📱 Social Media (download speed, ping)
 * 6. 📥 Large Downloads (download speed)
 * 7. ☁️ Cloud Backup (upload speed, stability)
 * 8. 💻 Work / Study (balanced download, upload, latency, stability)
 */
export function analyzeUseCases(metrics: SpeedMetrics): UseCaseRecommendation[] {
  const downloadSpeed = metrics.downloadAvg || metrics.downloadSpeed;
  const uploadSpeed = metrics.uploadAvg || metrics.uploadSpeed;
  const { ping, jitter, packetLoss, stability } = metrics;

  return [
    // 1. 🎮 Gaming (Latency, Jitter, Packet Loss critical!)
    (() => {
      const pingGood = ping <= 35;
      const pingFair = ping <= 70;
      const jitterGood = jitter <= 8;
      const jitterFair = jitter <= 18;
      const packetGood = packetLoss <= 1;
      const speedAdequate = downloadSpeed >= 15 && uploadSpeed >= 4;

      let rating: QualityRating = 'Poor';
      let explanation = '';

      if (pingGood && jitterGood && packetGood && speedAdequate) {
        rating = 'Excellent';
        explanation = `${Math.round(ping)} ms latency and ${jitter.toFixed(1)} ms jitter provide crisp, competitive responsiveness with no perceptible input delay.`;
      } else if (pingFair && jitterFair && downloadSpeed >= 8) {
        rating = 'Good';
        explanation = `${Math.round(ping)} ms latency is playable for most online games, though slight input delay may occur in fast-paced shooters.`;
      } else if (ping <= 110 && packetLoss <= 4) {
        rating = 'Fair';
        explanation = `${Math.round(ping)} ms latency or ${jitter.toFixed(1)} ms jitter may cause occasional rubberbanding and input delay during multiplayer matches.`;
      } else {
        rating = 'Poor';
        explanation = `${Math.round(ping)} ms latency is likely to cause noticeable input delay, rubberbanding, or disconnects in multiplayer gaming.`;
      }

      return {
        id: 'gaming',
        title: 'Gaming',
        iconName: 'Gamepad2',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Latency (Ping)', actual: `${Math.round(ping)} ms`, required: '< 35 ms', passed: pingGood },
          { label: 'Jitter', actual: `${jitter.toFixed(1)} ms`, required: '< 8 ms', passed: jitterGood },
          { label: 'Packet Loss', actual: `${packetLoss.toFixed(1)}%`, required: '< 1%', passed: packetGood },
          { label: 'Download Speed', actual: `${downloadSpeed.toFixed(1)} Mbps`, required: '> 15 Mbps', passed: downloadSpeed >= 15 },
        ],
      };
    })(),

    // 2. 📞 Video Calls (Upload, Download, Latency, Stability)
    (() => {
      const uploadGood = uploadSpeed >= 6;
      const downloadGood = downloadSpeed >= 12;
      const pingGood = ping <= 55;
      const stabilityGood = stability >= 75;

      let rating: QualityRating = 'Poor';
      let explanation = '';

      if (uploadGood && downloadGood && pingGood && stabilityGood) {
        rating = 'Excellent';
        explanation = `With ${uploadSpeed.toFixed(1)} Mbps upload and ${Math.round(ping)} ms ping, HD video calls on Zoom and Meet will be crystal clear with zero stutter.`;
      } else if (uploadSpeed >= 3 && downloadSpeed >= 6 && ping <= 95) {
        rating = 'Good';
        explanation = `Reliable 720p/1080p video calls with ${uploadSpeed.toFixed(1)} Mbps upload, maintaining smooth conversational flow.`;
      } else if (uploadSpeed >= 1.5 && downloadSpeed >= 3 && ping <= 140) {
        rating = 'Fair';
        explanation = `${uploadSpeed.toFixed(1)} Mbps upload will support standard definition calls, but video may intermittently freeze or pixelate.`;
      } else {
        rating = 'Poor';
        explanation = `${uploadSpeed.toFixed(1)} Mbps upload or ${Math.round(ping)} ms ping is insufficient for stable two-way video calls.`;
      }

      return {
        id: 'video_calls',
        title: 'Video Calls',
        iconName: 'PhoneCall',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Upload Speed', actual: `${uploadSpeed.toFixed(1)} Mbps`, required: '> 6 Mbps', passed: uploadGood },
          { label: 'Download Speed', actual: `${downloadSpeed.toFixed(1)} Mbps`, required: '> 12 Mbps', passed: downloadGood },
          { label: 'Latency', actual: `${Math.round(ping)} ms`, required: '< 55 ms', passed: pingGood },
          { label: 'Stability', actual: `${stability}%`, required: '> 75%', passed: stabilityGood },
        ],
      };
    })(),

    // 3. ▶️ YouTube (Download speed, Stability)
    (() => {
      let rating: QualityRating = 'Poor';
      let explanation = '';

      if (downloadSpeed >= 20 && stability >= 80) {
        rating = 'Excellent';
        explanation = `${downloadSpeed.toFixed(1)} Mbps allows instantaneous 1080p60 and 1440p playback with zero initial buffering.`;
      } else if (downloadSpeed >= 10 && stability >= 65) {
        rating = 'Good';
        explanation = `${downloadSpeed.toFixed(1)} Mbps supports smooth 1080p HD streaming with brief pre-buffering.`;
      } else if (downloadSpeed >= 4) {
        rating = 'Fair';
        explanation = `${downloadSpeed.toFixed(1)} Mbps is adequate for 720p; high bitrate videos may pause intermittently.`;
      } else {
        rating = 'Poor';
        explanation = `${downloadSpeed.toFixed(1)} Mbps is too low for HD streaming and will trigger frequent buffering stops.`;
      }

      return {
        id: 'youtube',
        title: 'YouTube',
        iconName: 'PlaySquare',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Download Speed', actual: `${downloadSpeed.toFixed(1)} Mbps`, required: '> 20 Mbps', passed: downloadSpeed >= 20 },
          { label: 'Stability', actual: `${stability}%`, required: '> 80%', passed: stability >= 80 },
        ],
      };
    })(),

    // 4. 🎬 4K Streaming (Download speed, Stability, Packet Loss)
    (() => {
      let rating: QualityRating = 'Poor';
      let explanation = '';

      if (downloadSpeed >= 35 && stability >= 80 && packetLoss <= 1.5) {
        rating = 'Excellent';
        explanation = `${downloadSpeed.toFixed(1)} Mbps download exceeds the 25 Mbps requirement for 4K UHD streaming on Netflix, Prime Video, and Disney+.`;
      } else if (downloadSpeed >= 25 && stability >= 70) {
        rating = 'Good';
        explanation = `${downloadSpeed.toFixed(1)} Mbps meets the baseline threshold for 4K streaming with brief buffer lead times.`;
      } else if (downloadSpeed >= 15) {
        rating = 'Fair';
        explanation = `${downloadSpeed.toFixed(1)} Mbps is marginal for 4K; streams will likely downscale to 1080p during congestion.`;
      } else {
        rating = 'Poor';
        explanation = `${downloadSpeed.toFixed(1)} Mbps is below the recommended 25 Mbps required for 4K UHD video playback.`;
      }

      return {
        id: '4k_streaming',
        title: '4K Streaming',
        iconName: 'Film',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Download Speed', actual: `${downloadSpeed.toFixed(1)} Mbps`, required: '> 35 Mbps', passed: downloadSpeed >= 35 },
          { label: 'Stability', actual: `${stability}%`, required: '> 80%', passed: stability >= 80 },
        ],
      };
    })(),

    // 5. 📱 Social Media (Download speed, Ping)
    (() => {
      let rating: QualityRating = 'Poor';
      let explanation = '';

      if (downloadSpeed >= 15 && ping <= 75) {
        rating = 'Excellent';
        explanation = `Instant feed scrolling, snappy video reel playback, and quick image uploads across Instagram, TikTok, and X.`;
      } else if (downloadSpeed >= 8 && ping <= 120) {
        rating = 'Good';
        explanation = `Smooth social scrolling with brief preloading pauses on high-bitrate video clips.`;
      } else if (downloadSpeed >= 3) {
        rating = 'Fair';
        explanation = `High-resolution photos and stories may take 1–2 seconds to render.`;
      } else {
        rating = 'Poor';
        explanation = `Feed refreshes and video carousels will experience slow loading times.`;
      }

      return {
        id: 'social_media',
        title: 'Social Media',
        iconName: 'Share2',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Download Speed', actual: `${downloadSpeed.toFixed(1)} Mbps`, required: '> 15 Mbps', passed: downloadSpeed >= 15 },
          { label: 'Latency (Ping)', actual: `${Math.round(ping)} ms`, required: '< 75 ms', passed: ping <= 75 },
        ],
      };
    })(),

    // 6. 📥 Large Downloads (Download speed)
    (() => {
      let rating: QualityRating = 'Poor';
      let explanation = '';

      const est5GbMin = downloadSpeed > 0 ? (5 * 1024 * 8) / downloadSpeed / 60 : 0;

      if (downloadSpeed >= 80) {
        rating = 'Excellent';
        explanation = `Fast ${downloadSpeed.toFixed(1)} Mbps throughput downloads a 5 GB file in approximately ${est5GbMin.toFixed(1)} minutes.`;
      } else if (downloadSpeed >= 35) {
        rating = 'Good';
        explanation = `Comfortable ${downloadSpeed.toFixed(1)} Mbps download rate for large games and OS updates (5 GB ~ ${est5GbMin.toFixed(1)} min).`;
      } else if (downloadSpeed >= 15) {
        rating = 'Fair';
        explanation = `Moderate ${downloadSpeed.toFixed(1)} Mbps rate; multi-gigabyte downloads will require patience (~${est5GbMin.toFixed(0)} min for 5 GB).`;
      } else {
        rating = 'Poor';
        explanation = `${downloadSpeed.toFixed(1)} Mbps is very slow for large downloads; consider scheduling large file transfers overnight.`;
      }

      return {
        id: 'large_downloads',
        title: 'Large Downloads',
        iconName: 'DownloadCloud',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Download Speed', actual: `${downloadSpeed.toFixed(1)} Mbps`, required: '> 80 Mbps', passed: downloadSpeed >= 80 },
          { label: '5GB Download Estimate', actual: est5GbMin > 0 ? `${est5GbMin.toFixed(1)} min` : 'N/A', required: '< 10 min', passed: downloadSpeed >= 70 },
        ],
      };
    })(),

    // 7. ☁️ Cloud Backup (Upload speed, Stability)
    (() => {
      let rating: QualityRating = 'Poor';
      let explanation = '';

      if (uploadSpeed >= 20 && stability >= 80) {
        rating = 'Excellent';
        explanation = `Outbound speed of ${uploadSpeed.toFixed(1)} Mbps quickly syncs Google Drive, OneDrive, and raw photo backups.`;
      } else if (uploadSpeed >= 10 && stability >= 65) {
        rating = 'Good';
        explanation = `${uploadSpeed.toFixed(1)} Mbps provides smooth background synchronization for photos and documents.`;
      } else if (uploadSpeed >= 3) {
        rating = 'Fair';
        explanation = `${uploadSpeed.toFixed(1)} Mbps is adequate for text and documents, but video uploads will take significant time.`;
      } else {
        rating = 'Poor';
        explanation = `${uploadSpeed.toFixed(1)} Mbps upload will cause cloud sync backups to crawl or stall.`;
      }

      return {
        id: 'cloud_backup',
        title: 'Cloud Backup',
        iconName: 'CloudUpload',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Upload Speed', actual: `${uploadSpeed.toFixed(1)} Mbps`, required: '> 20 Mbps', passed: uploadSpeed >= 20 },
          { label: 'Stability', actual: `${stability}%`, required: '> 80%', passed: stability >= 80 },
        ],
      };
    })(),

    // 8. 💻 Work / Study (Balanced Download, Upload, Latency, Stability)
    (() => {
      const balanced = downloadSpeed >= 25 && uploadSpeed >= 8 && ping <= 65;

      let rating: QualityRating = 'Poor';
      let explanation = '';

      if (balanced && stability >= 80) {
        rating = 'Excellent';
        explanation = `Reliable combination of ${downloadSpeed.toFixed(1)} Mbps down, ${uploadSpeed.toFixed(1)} Mbps up, and ${Math.round(ping)} ms ping handles simultaneous Slack, VPN, and screen sharing.`;
      } else if (downloadSpeed >= 15 && uploadSpeed >= 4 && ping <= 95) {
        rating = 'Good';
        explanation = `Dependable performance for remote meetings, cloud spreadsheets, and collaborative editing.`;
      } else if (downloadSpeed >= 8 && uploadSpeed >= 2) {
        rating = 'Fair';
        explanation = `Acceptable for email and reading, but heavy VPN traffic or simultaneous video calls may encounter latency.`;
      } else {
        rating = 'Poor';
        explanation = `Bandwidth or latency limits may disrupt VPN tunnels and cause dropped connections during remote work.`;
      }

      return {
        id: 'work_study',
        title: 'Work / Study',
        iconName: 'Laptop',
        rating,
        explanation,
        detailedRequirements: [
          { label: 'Download Speed', actual: `${downloadSpeed.toFixed(1)} Mbps`, required: '> 25 Mbps', passed: downloadSpeed >= 25 },
          { label: 'Upload Speed', actual: `${uploadSpeed.toFixed(1)} Mbps`, required: '> 8 Mbps', passed: uploadSpeed >= 8 },
          { label: 'Latency', actual: `${Math.round(ping)} ms`, required: '< 65 ms', passed: ping <= 65 },
        ],
      };
    })(),
  ];
}
