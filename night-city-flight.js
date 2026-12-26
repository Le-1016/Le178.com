(() => {
  const canvas = document.querySelector('.city-motion');
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pack = document.querySelector('#opened-pack');
  const depth = 3200;
  const towers = [];
  let width, height, frame;

  // Stable city geometry makes the same skyline appear on each visit.
  let seed = 8073;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let row = 0; row < 19; row++) {
    for (let column = -6; column <= 6; column++) {
      towers.push({
        x: column * 200 + random() * 82 - 41,
        z: row * (depth / 19) + random() * 65,
        w: 58 + random() * 100,
        d: 58 + random() * 85,
        h: 125 + random() * 505,
        mast: random() < .42 ? 12 + random() * 36 : 0,
        phase: random() * Math.PI * 2
      });
    }
  }

  function draw(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0b101b');
    sky.addColorStop(.56, '#151925');
    sky.addColorStop(1, '#161c28');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const haze = ctx.createRadialGradient(width * .5, height * .64, 0, width * .5, height * .64, width * .65);
    haze.addColorStop(0, '#5a101c24');
    haze.addColorStop(1, '#5a101c00');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, width, height);
    const focal = Math.min(width * .74, height * 1.24);
    const narrowView = width / height < .85;
    const pan = Math.sin(time / 10500) * .115;
    const cos = Math.cos(pan), sin = Math.sin(pan);
    const project = (x, y, z) => ({
      x: width * .5 + (x * cos - z * sin) * focal / Math.max(120, z * cos + x * sin),
      y: height * .18 + (780 - y) * focal / Math.max(120, z * cos + x * sin)
        + (narrowView ? height * Math.max(0, 1 - (z - 145) / 350) ** 2 : 0)
    });
    function face(points, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
      ctx.closePath();
      ctx.fill();
    }
    const near = narrowView ? 145 : 460;
    const city = towers.map(tower => ({tower, z: ((tower.z - time * .064) % depth + depth) % depth + near}))
      .sort((a, b) => b.z - a.z);
    for (const {tower, z} of city) {
      const {x, w, h, d, phase, mast} = tower;
      const left = x - w / 2, right = x + w / 2;
      const roof = [project(left, h, z), project(right, h, z), project(right, h, z + d), project(left, h, z + d)];
      if (Math.max(...roof.map(p => p.x)) < -30 || Math.min(...roof.map(p => p.x)) > width + 30
        || Math.min(...roof.map(p => p.y)) > height + 40) continue;
      const mist = Math.min(1, z / depth);
      const presence = Math.min(1, narrowView ? 1 : (z - near) / 135, (depth + near - z) / 330);
      ctx.globalAlpha = presence * (1 - mist * .62);
      const side = x < 0 ? right : left;
      const frontCorner = x < 0 ? roof[1] : roof[0];
      const rearCorner = x < 0 ? roof[2] : roof[3];
      face([frontCorner, rearCorner, project(side, 0, z + d), project(side, 0, z)], '#0d1119');
      face([roof[0], roof[1], project(right, 0, z), project(left, 0, z)], '#05070a');
      face(roof, '#151a22');
      // Faint vertical strips are reflected light on otherwise dark windows.
      ctx.strokeStyle = '#67738725';
      ctx.lineWidth = .65;
      ctx.beginPath();
      for (let windowX = left + 12; windowX < right - 6; windowX += 13) {
        const top = project(windowX, h * .98, z), bottom = project(windowX, 0, z);
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(bottom.x, bottom.y);
      }
      if (mist < .6) {
        for (let floor = h - 18; floor > 0; floor -= 18) {
          const a = project(left, floor, z), b = project(right, floor, z);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
      }
      ctx.stroke();
      const antenna = project(left, h + mast, z);
      if (mast && mist < .65) {
        ctx.strokeStyle = '#303543';
        ctx.beginPath();
        ctx.moveTo(roof[0].x, roof[0].y);
        ctx.lineTo(antenna.x, antenna.y);
        ctx.stroke();
      }
      const blink = .62 + .38 * (.5 + .5 * Math.sin(time / 420 + phase)) ** 2;
      const radius = Math.min(25, 7000 / z) * (.78 + .22 * blink);
      ctx.globalAlpha = presence * (1 - mist * .16);
      ctx.globalCompositeOperation = 'lighter';
      for (const lamp of [antenna, roof[2]]) {
        if (lamp.y < -radius || lamp.y > height + radius) continue;
        const halo = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, radius);
        const whiteCore = blink > .86 && mist < .4;
        halo.addColorStop(0, whiteCore ? '#fff' : '#ff0000');
        if (whiteCore) halo.addColorStop(.045, '#fff');
        halo.addColorStop(.24, `rgba(255,0,0,${blink})`);
        halo.addColorStop(.55, `rgba(255,0,0,${blink * .54})`);
        halo.addColorStop(1, '#ff000000');
        ctx.fillStyle = halo;
        ctx.fillRect(lamp.x - radius, lamp.y - radius, radius * 2, radius * 2);
        if (whiteCore) {
          const cross = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, radius * 1.18);
          cross.addColorStop(0, '#fff7');
          cross.addColorStop(.28, '#ff00005c');
          cross.addColorStop(1, '#ff000000');
          ctx.fillStyle = cross;
          ctx.fillRect(lamp.x - radius, lamp.y - .4, radius * 2, .8);
          ctx.fillRect(lamp.x - .35, lamp.y - radius * .65, .7, radius * 1.3);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  function tick(time) {
    frame = null;
    if (document.hidden || (pack && !pack.hidden) || reducedMotion.matches) return;
    draw(time);
    start();
  }

  function start() {
    if (frame == null && !document.hidden && (!pack || pack.hidden) && !reducedMotion.matches) {
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width;
    canvas.height = height;
    draw(reducedMotion.matches ? 0 : performance.now());
    start();
  }
  addEventListener('resize', resize);
  reducedMotion.addEventListener('change', resize);
  document.addEventListener('visibilitychange', start);
  if (pack) new MutationObserver(start).observe(pack, {attributes: true, attributeFilter: ['hidden']});
  resize();
})();
