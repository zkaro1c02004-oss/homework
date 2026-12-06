import { CameraController, cameraMessage } from './formless/camera';
import { FingertipSource, HandSlots, fingerPose, type DetectedHand, type FlowImpulse, type LiquidState, type Point } from './formless/fingertips';
import { clamp, coverPoint } from './formless/gestures';
import { GlassRenderer } from './formless/renderer';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const experiment = byId('liquid-flow');
const pool = experiment.querySelector<HTMLElement>('.pool')!;
const fluidView = byId('fluid-view');
const canvas = byId<HTMLCanvasElement>('fluid-canvas');
const video = byId<HTMLVideoElement>('fluid-camera');
const slider = byId<HTMLInputElement>('fluid-intensity');
const reading = byId<HTMLOutputElement>('fluid-reading');
const status = byId('fluid-state');
const help = byId('fluid-help');
const pauseButton = byId<HTMLButtonElement>('fluid-pause');
const clearButton = byId<HTMLButtonElement>('fluid-clear');
const cameraButton = byId<HTMLButtonElement>('fluid-camera-toggle');
const injectButton = byId<HTMLButtonElement>('fluid-inject');
const saveButton = byId<HTMLButtonElement>('fluid-save');
const fullscreenButton = byId<HTMLButtonElement>('fluid-fullscreen');
const handCount = byId<HTMLSelectElement>('hand-count');
const handLabel = byId('hand-count-label');
const markers = [...fluidView.querySelectorAll<HTMLElement>('.fluid-markers span')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const state: LiquidState = { time: 0, revision: 0, impulses: [] };
const fingers = [new FingertipSource(), new FingertipSource()];
const hands = new HandSlots();
const pointerIds = new Map<number, number>();
const mouseHint = '按住水面拖动，松开后观察液流渐渐消散。';
const gestureHint = '伸出食指牵引液流，收回食指停止注入。镜像和识别在本机处理。';
const camera = new CameraController(video, () => stopCamera('摄像头已断开，可以继续用鼠标或触屏操作。'));

let renderer: GlassRenderer | undefined;
let worker: Worker | undefined;
let visible = false;
let cameraState: 'off' | 'requesting' | 'loading' | 'ready' = 'off';
let cameraSequence = 0;
let trackerTimer = 0;
let frameBusy = false;
let lastCapture = 0;
let lastVideoFrame = -1;
let frame = 0;
let lastTick = 0;
let settlingUntil = 0;
let paused = reduce.matches;
let unavailable = false;

const strength = () => Number(slider.value) / 100;
const radius = () => (canvas.clientWidth < 700 ? 0.064 : 0.081) * (0.56 + strength() * 0.83);
const ready = () => !!renderer && !unavailable;
const inView = () => visible || document.fullscreenElement === pool;
function tell(message: string) {
  if (help.textContent !== message) help.textContent = message;
}

function resetSources() {
  for (const id of pointerIds.keys()) {
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  pointerIds.clear();
  fingers.forEach(finger => finger.reset());
  hands.reset();
  markers.forEach(marker => { marker.hidden = true; });
  state.impulses.length = 0;
}

function updateControls() {
  const value = Number(slider.value);
  reading.firstChild!.nodeValue = `${value} `;
  slider.style.setProperty('--fill', `${value}%`);
  slider.setAttribute('aria-valuetext', value ? `相对强度 ${value} / 100` : '停止注入');
  const live = cameraState === 'loading' || cameraState === 'ready';
  fluidView.classList.toggle('is-live', live);
  handLabel.hidden = !live;
  cameraButton.textContent = {
    off: '开启手势', requesting: '取消开启', loading: '关闭摄像头', ready: '关闭摄像头',
  }[cameraState];
  pauseButton.textContent = paused ? '播放动画' : '暂停动画';
  const modeText = {
    off: '鼠标 / 触屏', requesting: '等待摄像头权限', loading: '正在加载手势识别', ready: '指尖追踪已就绪',
  }[cameraState];
  status.textContent = unavailable ? '液流暂不可用' : paused && cameraState !== 'requesting' ? '动画已暂停' : modeText;
  pauseButton.disabled = clearButton.disabled = cameraButton.disabled = saveButton.disabled = unavailable;
  injectButton.disabled = unavailable || strength() <= 0;
}

function schedule() {
  if (!frame && ready() && inView() && !document.hidden) frame = requestAnimationFrame(renderFrame);
}

function enqueue(impulse: FlowImpulse | null) {
  if (!impulse || !strength()) return;
  if (state.impulses.length === 8) state.impulses.shift();
  state.impulses.push(impulse);
  settlingUntil = state.time + 3.65;
}

function stopTracker() {
  clearTimeout(trackerTimer);
  worker?.terminate();
  worker = undefined;
  frameBusy = false;
  lastVideoFrame = -1;
  lastCapture = 0;
  resetSources();
}

function stopCamera(message = mouseHint) {
  cameraSequence++;
  stopTracker();
  camera.stop();
  cameraState = 'off';
  updateControls();
  tell(message);
  schedule();
}

function trackingFailed() {
  stopCamera('手势识别未能加载。可以重试开启手势，或继续用鼠标拖动。');
}

function showMarker(index: number, position: Point, emitting: boolean) {
  const marker = markers[index];
  marker.style.left = (position[0] * 100) + '%';
  marker.style.top = ((1 - position[1]) * 100) + '%';
  marker.classList.toggle('is-emitting', emitting && strength() > 0);
  marker.hidden = false;
}

function receiveHands(observed: DetectedHand[], capturedAt: number) {
  if (paused || cameraState !== 'ready') return;
  const time = performance.now();
  const visibleHands = observed.slice(0, 2);
  const slots = hands.assign(visibleHands, time);
  const aspect = video.videoWidth / video.videoHeight;
  visibleHands.forEach((hand, index) => {
    const tip = hand.points[8];
    const [x, y] = coverPoint(tip.x, tip.y, canvas.clientWidth, canvas.clientHeight, video.videoWidth, video.videoHeight);
    if (x < -0.06 || x > 1.06 || y < -0.06 || y > 1.06) {
      fingers[slots[index]].reset();
      markers[slots[index]].hidden = true;
      return;
    }
    fingers[slots[index]].update([clamp(x, 0, 1), 1 - clamp(y, 0, 1)],
      fingerPose(hand.points, aspect), time, radius(), false, capturedAt);
  });
}

function startTracker() {
  stopTracker();
  cameraState = 'loading';
  updateControls();
  tell('摄像头已开启，正在加载手势模型。');
  try {
    const tracker = new Worker(new URL('vision/tracker.js', document.baseURI));
    worker = tracker;
    trackerTimer = window.setTimeout(trackingFailed, 45000);
    tracker.onerror = () => { if (worker === tracker) trackingFailed(); };
    tracker.onmessage = ({ data }) => {
      if (worker !== tracker) return;
      clearTimeout(trackerTimer);
      if (data.type === 'ready') {
        cameraState = 'ready';
        updateControls();
        tell(gestureHint);
        schedule();
      } else if (data.type === 'result') {
        frameBusy = false;
        receiveHands(data.hands, data.capturedAt ?? performance.now());
      } else if (data.type === 'error') {
        trackingFailed();
      }
    };
    tracker.postMessage({ type: 'init', origin: location.origin, numHands: Number(handCount.value) });
  } catch {
    trackingFailed();
  }
}

async function capture(now: number) {
  if (paused || cameraState !== 'ready' || !camera.active || frameBusy || !worker ||
      now - lastCapture < 33 || lastVideoFrame === video.currentTime) return;
  const tracker = worker;
  frameBusy = true;
  lastCapture = now;
  lastVideoFrame = video.currentTime;
  try {
    const bitmap = await createImageBitmap(video, {
      resizeWidth: 640,
      resizeHeight: Math.round(640 * video.videoHeight / video.videoWidth),
    });
    if (tracker !== worker) { bitmap.close(); return; }
    tracker.postMessage({ type: 'frame', bitmap, timestamp: now }, [bitmap]);
    trackerTimer = window.setTimeout(trackingFailed, 10000);
  } catch {
    if (tracker === worker) trackingFailed();
  }
}

async function startCamera() {
  if (location.protocol === 'file:') {
    tell('手势模式请打开在线版，或用本地 HTTP 服务打开。当前可以用鼠标或触屏。');
    return;
  }
  resetSources();
  const sequence = ++cameraSequence;
  cameraState = 'requesting';
  updateControls();
  tell('请在浏览器提示中允许摄像头。');
  try {
    const opened = await camera.start();
    if (sequence !== cameraSequence) return;
    if (!opened || !ready()) { stopCamera(); return; }
    startTracker();
  } catch (error) {
    if (sequence === cameraSequence) stopCamera(cameraMessage(error));
  }
}

function renderFrame(now: number) {
  frame = 0;
  if (!ready() || !inView() || document.hidden) { lastTick = 0; return; }
  if (!paused) {
    if (lastTick) state.time += Math.min(0.15, (now - lastTick) / 1000);
    void capture(now);
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    fingers.forEach((finger, index) => {
      if (cameraState === 'ready' && finger.expire(now)) {
        markers[index].hidden = true;
        return;
      }
      const current = finger.advance(now, radius(), aspect);
      if (!current) return;
      if (cameraState === 'ready') showMarker(index, current.position, current.emitting);
      enqueue(current.impulse);
    });
  }
  lastTick = now;
  try {
    renderer!.render(state, video, camera.active);
  } catch {
    renderer = undefined;
    unavailable = true;
    stopCamera('当前浏览器暂时无法渲染液流。可以返回水滴水纹，或在开启图形加速的浏览器中重试。');
    return;
  }
  if (!paused && (cameraState === 'ready' || pointerIds.size || state.time < settlingUntil)) schedule();
  else lastTick = 0;
}

function initRenderer() {
  if (renderer) return;
  try {
    renderer = new GlassRenderer(canvas);
    unavailable = false;
  } catch (error) {
    unavailable = true;
    tell(error instanceof Error ? error.message : '此设备暂时无法渲染液流。');
  }
}

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (inView()) {
    initRenderer();
    updateControls();
    schedule();
  } else {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTick = 0;
    if (cameraState !== 'off') stopCamera('离开液流板块后，摄像头已关闭。');
    else if (pointerIds.size) resetSources();
  }
}).observe(experiment);

function pointerPoint(event: PointerEvent): Point {
  const area = canvas.getBoundingClientRect();
  return [clamp((event.clientX - area.left) / area.width, 0, 1), 1 - clamp((event.clientY - area.top) / area.height, 0, 1)];
}

canvas.addEventListener('pointerdown', event => {
  if (!ready() || paused || cameraState !== 'off' || !strength() || event.button !== 0 || pointerIds.size === 2) return;
  const index = [...pointerIds.values()].includes(0) ? 1 : 0;
  pointerIds.set(event.pointerId, index);
  canvas.setPointerCapture(event.pointerId);
  fingers[index].update(pointerPoint(event), true, performance.now(), radius(), true);
  schedule();
});
canvas.addEventListener('pointermove', event => {
  const index = pointerIds.get(event.pointerId);
  if (index !== undefined) fingers[index].update(pointerPoint(event), true, performance.now(), radius(), true);
});
function finishPointer(event: PointerEvent) {
  const index = pointerIds.get(event.pointerId);
  if (index !== undefined) fingers[index].reset();
  pointerIds.delete(event.pointerId);
}
canvas.addEventListener('pointerup', finishPointer);
canvas.addEventListener('pointercancel', finishPointer);
canvas.addEventListener('lostpointercapture', finishPointer);
window.addEventListener('blur', () => { if (pointerIds.size) resetSources(); });

slider.addEventListener('input', () => {
  if (!strength()) resetSources();
  updateControls();
});
cameraButton.addEventListener('click', () => {
  if (cameraState !== 'off') stopCamera();
  else void startCamera();
});
handCount.addEventListener('change', () => { if (camera.active) startTracker(); });
pauseButton.addEventListener('click', () => {
  paused = !paused;
  lastTick = 0;
  resetSources();
  updateControls();
  schedule();
});
reduce.addEventListener('change', ({ matches }) => {
  paused = matches;
  lastTick = 0;
  resetSources();
  updateControls();
  schedule();
});
clearButton.addEventListener('click', () => {
  resetSources();
  state.revision++;
  settlingUntil = state.time;
  schedule();
});
injectButton.addEventListener('click', () => {
  enqueue({ from: [0.43, 0.48], to: [0.54, 0.52], radius: radius() * 1.28, velocity: [0.40, 0.09], dt: 1 / 17 });
  schedule();
});
fullscreenButton.hidden = !pool.requestFullscreen || !document.fullscreenEnabled;
fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement === pool) await document.exitFullscreen();
    else await pool.requestFullscreen();
  } catch { tell('当前浏览器窗口无法开启全屏。'); }
});
document.addEventListener('fullscreenchange', () => {
  fullscreenButton.textContent = document.fullscreenElement === pool ? '退出全屏' : '全屏';
  schedule();
});
saveButton.addEventListener('click', () => {
  if (!ready()) return;
  try {
    renderer!.render(state, video, camera.active);
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d')!;
    if (camera.active) {
      const scale = Math.max(out.width / video.videoWidth, out.height / video.videoHeight);
      const w = video.videoWidth * scale, h = video.videoHeight * scale;
      ctx.save();
      ctx.translate(out.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, (out.width - w) / 2, (out.height - h) / 2, w, h);
      ctx.restore();
    } else {
      ctx.fillStyle = '#d9e3df';
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(canvas, 0, 0);
    out.toBlob(blob => {
      if (!blob) { tell('暂时无法保存画面，请重试。'); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = '水痕留声-液流.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    }, 'image/png');
  } catch { tell('暂时无法保存画面，请重试。'); }
});
new ResizeObserver(() => { if (ready()) schedule(); }).observe(pool);
document.addEventListener('visibilitychange', () => {
  lastTick = 0;
  if (document.hidden && cameraState !== 'off') stopCamera('页面切换后，摄像头已关闭。');
  else schedule();
});
window.addEventListener('pagehide', () => stopCamera());
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  renderer = undefined;
  unavailable = true;
  stopCamera('液流画布已暂停，正在等待浏览器恢复图形处理。');
});
canvas.addEventListener('webglcontextrestored', () => {
  if (!inView()) return;
  initRenderer();
  updateControls();
  if (ready()) tell(mouseHint);
  schedule();
});
updateControls();

