(() => {
  const canvas = document.querySelector('.saturn');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, radius, visible = false;
  let frame, lastTime, time = 0, activeUntil = 0;
  let pointer = null, pitch = .25, roll = -.32;
  let particles;

  // Use the same distribution on reload and when switching themes.
  function populate() {
    let seed = 27;
    function random() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const points = [];
    function particle(kind, r, y, speed, size, alpha) {
      points.push({
        kind, r, y, speed, angle: random() * 2 * Math.PI,
        size: size * (.55 + random() * .8), alpha, response: random(), dx: 0, dy: 0,
      });
    }

    // Uniform surface samples, with slightly denser bands at some latitudes.
    for (let i = 0; i < 12800; i++) {
      const y = 2 * random() - 1;
      const band = .78 + .26 * Math.sin(28 * y) + .15 * Math.sin(62 * y);
      particle('globe', Math.sqrt(1 - y * y), .91 * y, .085, 1.45, band);
    }
    // Separated bands of ice orbit faster closer to Saturn.
    function ring(inner, outer, count, opacity) {
      for (let i = 0; i < count; i++) {
        const r = inner + random() * (outer - inner);
        particle('ring', r, (random() - .5) * .018, .44 / r ** 1.5, 1.4, opacity);
      }
    }
    ring(1.19, 1.47, 520, .36);
    ring(1.48, 1.91, 3100, .86);
    ring(2.02, 2.26, 1450, .72);
    ring(2.33, 2.35, 345, .64);
    for (let i = 0; i < 420; i++) {
      particle('dust', 1.6 + random() * 2.6, random() * 2.5 - 1.25, .035, 1.55, random() * .6);
    }
    return points;
  }

  function draw(dt) {
    particles ??= populate();
    const dark = document.documentElement.dataset.theme === 'dark';
    const cx = width * .794, cy = height * .51;
    const mouse = reduced.matches ? null : pointer;
    const shiftX = mouse ? Math.max(-1, Math.min(1, (mouse.x - cx) / (3 * radius))) : 0;
    const shiftY = mouse ? Math.max(-1, Math.min(1, (mouse.y - cy) / height)) : 0;
    const ease = 1 - Math.exp(-5 * dt);
    pitch += (.25 + .065 * shiftY - pitch) * ease;
    roll += (-.32 + .055 * shiftX - roll) * ease;
    const sin = Math.sin(roll), cos = Math.cos(roll);
    const tilt = Math.sqrt(1 - pitch * pitch);
    const flattening = (.91 * tilt) ** 2 + pitch * pitch;
    const recovery = 1 - Math.exp(-9 * dt);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = dark ? '#bad9ff' : '#1e4774';
    for (const p of particles) {
      const angle = p.angle + time * p.speed;
      const x = p.r * Math.cos(angle);
      const z = p.r * Math.sin(angle);
      const y = p.y * tilt + z * pitch;
      let opacity = p.alpha;

      if (p.kind === 'globe') {
        const depth = z * tilt - p.y * pitch;
        if (depth < 0) continue;
        // Leave a break in the surface dots where the near rings cross the disk.
        const ringDistance = x * x + (y / pitch) ** 2;
        if (y > 0 && ringDistance > 1.08 ** 2 && ringDistance < 2.46 ** 2) continue;
        const light = Math.max(0, -.55 * x - .65 * y + .5 * depth);
        opacity *= dark ? .28 + .72 * light : .94 - .73 * light;
      } else if (p.kind === 'ring') {
        if (z < 0 && x * x + y * y / flattening < 1) continue;
      }

      const px = cx + radius * (cos * x - sin * y);
      const py = cy + radius * (sin * x + cos * y);
      if (p.kind === 'dust') {
        opacity *= Math.min(1, py / 32, (height - py) / 32, (width - px) / 32, (px / width - .53) * 10);
        if (opacity <= 0) continue;
      }

      // Displace each projected point locally, keeping its orbit intact.
      let dx = 0, dy = 0;
      if (mouse) {
        const u = px - mouse.x, v = py - mouse.y;
        const d2 = u * u + v * v;
        if (d2 < 64 ** 2) {
          const force = (1 - d2 / 64 ** 2) ** 2 * p.response;
          dx = (1.15 * u - 1.55 * v) * force;
          dy = (1.15 * v + 1.55 * u) * force;
        }
      }
      p.dx += (dx - p.dx) * recovery;
      p.dy += (dy - p.dy) * recovery;
      ctx.globalAlpha = Math.min(1, opacity);
      ctx.fillRect(px + p.dx, py + p.dy, p.size, p.size);
    }
  }

  function animate(now) {
    if (reduced.matches) {
      refresh();
      return;
    }
    const dt = Math.min((now - lastTime) / 1000, .05);
    // Draw at about 30 fps at rest, increasing to 60 during pointer motion.
    if (dt >= (now < activeUntil ? .016 : .032)) {
      lastTime = now;
      time += dt;
      draw(dt);
    }
    frame = requestAnimationFrame(animate);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || !width) {
      pointer = null;
      return;
    }
    if (reduced.matches) {
      pointer = null;
      pitch = .25;
      roll = -.32;
      particles?.forEach(p => { p.dx = p.dy = 0; });
    }
    draw(0);
    lastTime = performance.now();
    if (!reduced.matches) frame = requestAnimationFrame(animate);
  }

  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    radius = Math.min(height * .345, width * .075);
    refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  new MutationObserver(refresh).observe(document.documentElement, {attributeFilter: ['data-theme']});
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches || !visible || !width) return;
    activeUntil = performance.now() + 500;
    const bounds = canvas.getBoundingClientRect();
    pointer = {
      x: (event.clientX - bounds.left) * width / bounds.width,
      y: (event.clientY - bounds.top) * height / bounds.height,
    };
  });
  document.addEventListener('pointerleave', () => { pointer = null; });
  window.addEventListener('blur', () => { pointer = null; });
  window.addEventListener('scroll', () => { pointer = null; });
})();
