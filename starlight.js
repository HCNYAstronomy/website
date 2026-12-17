(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const layer = document.createElement('div');
  layer.className = 'starlight';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  function emit(kind, x, y, size, frames, duration) {
    const mark = document.createElement('span');
    mark.className = kind;
    mark.style.left = x + 'px';
    mark.style.top = y + 'px';
    mark.style.width = mark.style.height = size + 'px';
    layer.append(mark);
    const animation = mark.animate(frames, { duration, easing: 'ease-out' });
    animation.onfinish = () => mark.remove();
  }

  function sparkle(x, y, dx, dy, star) {
    const size = star ? 10 + Math.random() * 4 : 2 + Math.random();
    emit(star ? 'star' : 'dot', x, y, size, {
      transform: [
        'translate(0, 0) rotate(-8deg) scale(.7)',
        `translate(${dx * .55}px, ${dy * .55}px) rotate(4deg) scale(1)`,
        `translate(${dx}px, ${dy}px) rotate(20deg) scale(.35)`,
      ],
      opacity: [.3, .9, .6, 0],
    }, 480 + Math.random() * 160);
  }

  function ripple(x, y, size, opacity, duration) {
    emit('ripple', x, y, size, {
      transform: ['scale(.25)', 'scale(1)'],
      opacity: [opacity, opacity * .75, 0],
    }, duration);
  }

  // Sample by distance and time so slow movement and fast sweeps both stay sparse.
  let lastX = 0, lastY = 0, lastTime = -Infinity, count = 0;
  document.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType === 'touch' || event.buttons) return;
    const { clientX: x, clientY: y, timeStamp } = event;
    if (timeStamp - lastTime < 35 || Math.hypot(x - lastX, y - lastY) < 18) return;
    lastX = x;
    lastY = y;
    lastTime = timeStamp;
    sparkle(x, y, Math.random() * 18 - 9, -6 - Math.random() * 10, count % 2 === 0);
    if (count % 5 === 0) ripple(x, y, 34, .32, 430);
    count++;
  });

  document.addEventListener('click', event => {
    if (!motion.matches || !event.detail) return;
    const { clientX: x, clientY: y } = event;
    ripple(x, y, 94, .65, 690);
    ripple(x, y, 58, .44, 530);
    const angle = Math.random() * Math.PI;
    for (let i = 0; i < 6; i++) {
      const direction = angle + i * Math.PI / 3;
      const distance = 34 + Math.random() * 22;
      sparkle(x, y, Math.cos(direction) * distance, Math.sin(direction) * distance, i % 2 === 0);
    }
  });

  motion.addEventListener('change', () => layer.replaceChildren());
})();
