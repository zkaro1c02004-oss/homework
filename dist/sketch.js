(() => {
  const pool = document.querySelector('#water');
  const slider = document.querySelector('#intensity');
  const reading = document.querySelector('#reading');
  const dropButton = document.querySelector('#drop');
  const stopButton = document.querySelector('#stop');
  const motion = document.querySelector('#motion');
  const state = document.querySelector('#water-state');
  const help = document.querySelector('#water-help');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const center = { x: 0.54, y: 0.65 };
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const mix = (a, b, t) => a + (b - a) * t;

  if (!window.p5) {
    help.textContent = '水滴画布加载失败，请刷新页面。';
    return;
  }

  new window.p5((p) => {
    let strength = Number(slider.value) / 100;
    let paused = reducedMotion.matches;
    let visible = true;
    let clock = 0;
    let nextDrop = 0;
    let backdrop;
    let stillImpact;
    let drops = [];
    let waves = [];
    let spray = [];

    function makeBackdrop(w, h) {
      const surface = p.createGraphics(w, h);
      const ctx = surface.drawingContext;
      const field = ctx.createLinearGradient(0, 0, w * 0.38, h);
      field.addColorStop(0, '#111d20');
      field.addColorStop(0.53, '#213539');
      field.addColorStop(1, '#101a1d');
      ctx.fillStyle = field;
      ctx.fillRect(0, 0, w, h);

      const spill = ctx.createRadialGradient(w * 0.55, h * 0.56, 10, w * 0.55, h * 0.59, Math.max(w * 0.58, h * 0.7));
      spill.addColorStop(0, '#73949466');
      spill.addColorStop(0.4, '#4f77783f');
      spill.addColorStop(1, '#14232600');
      ctx.fillStyle = spill;
      ctx.fillRect(0, 0, w, h);

      p.noiseSeed(82);
      const horizon = h * 0.42;
      for (let row = 0; row < 105; row++) {
        const depth = (row + 1) / 105;
        const y = horizon + (h - horizon) * depth * depth;
        for (let col = 0; col < 7; col++) {
          const n = p.noise(row * 0.29, col * 1.37);
          const x = (col + n - 0.42) * w / 7;
          const width = w * (0.025 + n * 0.14);
          ctx.beginPath();
          ctx.moveTo(x, y + n * depth * 5);
          ctx.bezierCurveTo(x + width * 0.22, y - depth * 9, x + width * 0.62, y + depth * 5, x + width, y);
          ctx.lineWidth = 0.28 + depth * 0.65;
          ctx.strokeStyle = n > 0.51 ? `rgba(183,209,205,${0.025 + depth * n * 0.09})` : `rgba(4,13,15,${0.08 + n * 0.18})`;
          ctx.stroke();
        }
      }
      return surface;
    }

    function paintDrop(ctx, x, y, size, stretch = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size * stretch);
      const contour = new Path2D();
      contour.moveTo(0, -0.97);
      contour.bezierCurveTo(0.20, -0.48, 0.59, -0.13, 0.54, 0.30);
      contour.bezierCurveTo(0.49, 0.69, 0.20, 0.81, -0.03, 0.80);
      contour.bezierCurveTo(-0.40, 0.80, -0.62, 0.53, -0.54, 0.22);
      contour.bezierCurveTo(-0.48, -0.17, -0.20, -0.54, 0, -0.97);
      contour.closePath();
      const body = ctx.createLinearGradient(-0.56, -0.52, 0.52, 0.63);
      body.addColorStop(0, '#f2faf2');
      body.addColorStop(0.18, '#a4c5bf');
      body.addColorStop(0.38, '#466d70');
      body.addColorStop(0.58, '#12272d');
      body.addColorStop(0.75, '#365b61');
      body.addColorStop(0.93, '#d7ece0');
      body.addColorStop(1, '#709597');
      ctx.fillStyle = body;
      ctx.fill(contour);
      ctx.strokeStyle = '#effbf1a6';
      ctx.lineWidth = 0.032;
      ctx.stroke(contour);
      ctx.clip(contour);
      const flare = ctx.createRadialGradient(-0.29, -0.15, 0.02, -0.29, -0.15, 0.32);
      flare.addColorStop(0, '#fefff3e8');
      flare.addColorStop(0.28, '#dcece397');
      flare.addColorStop(1, '#7eaeaa00');
      ctx.fillStyle = flare;
      ctx.fillRect(-0.65, -1, 1.3, 1.85);
      ctx.beginPath();
      ctx.moveTo(-0.19, 0.63);
      ctx.bezierCurveTo(0.07, 0.77, 0.42, 0.64, 0.47, 0.37);
      ctx.lineWidth = 0.036;
      ctx.strokeStyle = '#f6fff2d7';
      ctx.stroke();
      ctx.restore();
    }

    function ring(ctx, x, y, radius, alpha, drift, weight = 1) {
      if (radius < 2 || alpha < 0.01) return;
      const aspect = 0.255 + 0.09 * (y / p.height);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(drift);
      const edge = ctx.createLinearGradient(-radius, 0, radius, 0);
      edge.addColorStop(0, `rgba(126,178,181,${alpha * 0.19})`);
      edge.addColorStop(0.24, `rgba(159,205,200,${alpha * 0.56})`);
      edge.addColorStop(0.56, `rgba(225,240,228,${alpha})`);
      edge.addColorStop(0.82, `rgba(151,192,191,${alpha * 0.53})`);
      edge.addColorStop(1, `rgba(133,178,178,${alpha * 0.20})`);
      ctx.beginPath();
      ctx.ellipse(0, 1.5, radius, radius * aspect, 0, 0, Math.PI * 2);
      ctx.lineWidth = 2.9 * weight;
      ctx.strokeStyle = `rgba(10,25,29,${alpha * 0.64})`;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * aspect, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.1 * weight;
      ctx.strokeStyle = edge;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -0.7, radius, radius * aspect, 0, 0.19, Math.PI * 0.88);
      ctx.lineWidth = 1.55 * weight;
      ctx.strokeStyle = `rgba(232,248,237,${alpha * 0.25})`;
      ctx.stroke();
      ctx.restore();
    }

    function impact(x, y, force, time = clock, withSpray = true) {
      waves.push({ x, y, force, born: time });
      if (!withSpray) return;
      const count = 3 + Math.round(force * 10);
      for (let i = 0; i < count; i++) {
        spray.push({ x, y, born: time, vx: p.random(-0.17, 0.17) * mix(0.5, 1.2, force),
          vy: p.random(0.12, 0.34) * mix(0.55, 1, force), size: p.random(0.9, 2.1) });
      }
    }

    function emit(x, y, force) {
      if (paused) {
        stillImpact = { x, y, force };
        p.redraw();
        return;
      }
      if (drops.length > 11) drops.shift();
      drops.push({ x, y, force, born: clock, flight: mix(0.78, 0.52, force) });
    }

    function statusText() {
      const next = paused ? '静态观察' : strength > 0 ? '水滴持续落下' : drops.length || waves.length ? '余波正在消散' : '水面已平静';
      if (state.textContent !== next) state.textContent = next;
    }

    function updateControls() {
      const value = Math.round(strength * 100);
      reading.firstChild.nodeValue = `${value} `;
      slider.style.setProperty('--fill', `${value}%`);
      slider.setAttribute('aria-valuetext', value === 0 ? '关水' : `相对强度 ${value} / 100`);
      stopButton.disabled = value === 0;
      motion.textContent = paused ? '播放动画' : '暂停动画';
      statusText();
    }

    function setStrength(value) {
      const before = strength;
      strength = value / 100;
      slider.value = String(value);
      if (paused) {
        stillImpact = strength > 0 ? { ...center, force: strength } : { ...center, force: 0 };
        p.redraw();
      } else if (strength > before) {
        nextDrop = Math.min(nextDrop, clock + 0.08);
      }
      updateControls();
    }

    function setPlayback() {
      if (paused || !visible) {
        p.noLoop();
        p.redraw();
      } else {
        stillImpact = undefined;
        p.loop();
      }
      updateControls();
    }

    function step() {
      clock += Math.min(0.045, p.deltaTime / 1000);
      if (strength > 0 && clock >= nextDrop) {
        emit(center.x + p.random(-0.012, 0.012) * strength, center.y + p.random(-0.009, 0.009), strength);
        nextDrop = clock + mix(1.55, 0.15, strength ** 0.72);
      }
      drops = drops.filter((drop) => {
        if (clock - drop.born < drop.flight) return true;
        impact(drop.x, drop.y, drop.force);
        return false;
      });
      waves = waves.filter((wave) => clock - wave.born < 3.45);
      spray = spray.filter((bead) => clock - bead.born < 0.65);
      statusText();
    }

    function render() {
      p.image(backdrop, 0, 0);
      const ctx = p.drawingContext;
      const w = p.width;
      const h = p.height;
      const scale = Math.min(w * 0.96, h * 1.48);

      if (stillImpact) {
        const { x, y, force } = stillImpact;
        if (force > 0) {
          const count = 3 + Math.round(force * 11);
          for (let i = 1; i <= count; i++) {
            ring(ctx, x * w, y * h, scale * (0.19 + 0.40 * force) * i / count,
              0.84 - 0.62 * i / count, -0.023, 1.28);
          }
          paintDrop(ctx, x * w, y * h - Math.min(h * 0.28, 142), scale * (0.035 + force * 0.013));
        }
        return;
      }

      for (const wave of waves) {
        const { x, y, force, born } = wave;
        const count = 3 + Math.round(force * 4);
        for (let i = 0; i < count; i++) {
          const age = clock - born - i * 0.073;
          if (age < 0 || age > 2.95) continue;
          const t = age / 2.95;
          const radius = (0.03 + (1 - (1 - t) ** 1.52) * mix(0.19, 0.63, force)) * scale;
          const amplitude = Math.min(1, 0.25 + age * 4.4) * (1 - t) ** 1.35 * mix(0.37, 0.91, force);
          ring(ctx, x * w, (y + i * 0.001) * h, radius, amplitude * (1 - i / count * 0.34), -0.025, mix(0.9, 1.32, force));
        }
      }

      for (const bead of spray) {
        const t = clock - bead.born;
        const height = bead.vy * t - 0.49 * t * t;
        if (height < 0) continue;
        ctx.beginPath();
        ctx.ellipse((bead.x + bead.vx * t) * w, (bead.y - height) * h, bead.size, bead.size * 1.28, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(219,238,229,${1 - t / 0.65})`;
        ctx.fill();
      }

      for (const drop of drops) {
        const t = clamp((clock - drop.born) / drop.flight, 0, 1);
        const height = mix(drop.y - 0.29, drop.y - 0.018, t ** 1.85);
        const size = clamp(scale * mix(0.023, 0.043, drop.force), 9, 31);
        paintDrop(ctx, drop.x * w, height * h, size, mix(1.14, 0.9, t));
      }

      if (strength > 0 && drops.length === 0) {
        const elapsed = 1 - clamp((nextDrop - clock) / mix(1.55, 0.15, strength ** 0.72), 0, 1);
        const size = clamp(scale * mix(0.022, 0.041, strength), 8, 29) * mix(0.58, 1, elapsed);
        paintDrop(ctx, center.x * w, (center.y - 0.29) * h, size, mix(0.9, 1.2, elapsed));
      }
    }

    p.setup = () => {
      p.pixelDensity(Math.min(devicePixelRatio || 1, 1.75));
      const canvas = p.createCanvas(pool.clientWidth, pool.clientHeight);
      canvas.parent(pool);
      p.frameRate(50);
      backdrop = makeBackdrop(p.width, p.height);
      impact(center.x, center.y, strength, -1.35, false);
      impact(center.x, center.y, strength, -0.57, false);
      if (paused) stillImpact = { ...center, force: strength };

      slider.disabled = false;
      dropButton.disabled = false;
      motion.disabled = false;
      slider.addEventListener('input', () => setStrength(Number(slider.value)));
      stopButton.addEventListener('click', () => {
        setStrength(0);
        slider.focus({ preventScroll: true });
      });
      dropButton.addEventListener('click', () => emit(center.x, center.y, Math.max(strength, 0.42)));
      motion.addEventListener('click', () => { paused = !paused; setPlayback(); });
      reducedMotion.addEventListener('change', ({ matches }) => {
        paused = matches;
        if (matches) stillImpact = { ...center, force: strength };
        setPlayback();
      });


      pool.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        const area = pool.getBoundingClientRect();
        const x = clamp((event.clientX - area.left) / area.width, 0.08, 0.92);
        const y = clamp((event.clientY - area.top) / area.height, 0.42, 0.9);
        emit(x, y, Math.max(strength, 0.48));
      });

      new ResizeObserver(() => {
        const w = pool.clientWidth;
        const h = pool.clientHeight;
        if (w === p.width && h === p.height) return;
        p.resizeCanvas(w, h, true);
        backdrop.remove();
        backdrop = makeBackdrop(w, h);
        if (paused || !visible) p.redraw();
      }).observe(pool);

      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        setPlayback();
      }).observe(pool);
      setPlayback();
    };

    p.draw = () => {
      if (!backdrop) return;
      if (!paused && visible) step();
      render();
    };
  }, pool);
})();
