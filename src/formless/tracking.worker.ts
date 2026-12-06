import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

// Built as a classic IIFE worker. MediaPipe's WASM loader uses importScripts,
// which is unavailable inside module workers in current browsers.
let tracker: HandLandmarker | null = null;
const worker = self as unknown as {
  onmessage: (event: MessageEvent) => void;
  postMessage: (data: unknown) => void;
};
worker.onmessage = async (event: MessageEvent) => {
  const message = event.data;
  try {
    if (message.type === 'init') {
      const vision = await FilesetResolver.forVisionTasks(`${message.origin}/vision/wasm`);
      const baseOptions = { modelAssetPath: `${message.origin}/vision/hand_landmarker.task` };
      const options = { runningMode: 'VIDEO' as const, numHands: message.numHands === 2 ? 2 : 1, minHandDetectionConfidence: .50, minHandPresenceConfidence: .45, minTrackingConfidence: .35 };
      let delegate = 'GPU';
      try {
        tracker = await HandLandmarker.createFromOptions(vision, { ...options, canvas: new OffscreenCanvas(1, 1), baseOptions: { ...baseOptions, delegate: 'GPU' } });
      } catch {
        delegate = 'CPU';
        tracker = await HandLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...baseOptions, delegate: 'CPU' } });
      }
      worker.postMessage({ type: 'ready', delegate });
    } else if (message.type === 'frame') {
      const bitmap = message.bitmap as ImageBitmap;
      try {
        if (!tracker) return;
        const started = performance.now();
        const result = tracker.detectForVideo(bitmap, message.timestamp);
        worker.postMessage({ type: 'result', capturedAt: message.timestamp, inferenceMs: performance.now() - started, hands: result.landmarks.map((points, i) => ({ points, label: result.handedness[i]?.[0]?.categoryName || String(i) })) });
      } finally { bitmap.close(); }
    }
  } catch { worker.postMessage({ type: 'error' }); }
};
