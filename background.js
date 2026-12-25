// Moving background.
(function () {
  var REACH = 135;      // distance at which two nodes link, in pixels
  var SPEED = 16;       // pixels per second
  var AREA = 21000;     // one node for this many square pixels of screen
  var NODE = '#14161a', LINK = '#0b5d63';

  var canvas = document.createElement('canvas');
  canvas.id = 'network';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);
  var g = canvas.getContext('2d');
  var W = 0, H = 0, nodes = [], links = new Map(), nextId = 0, then = 0, running = false;

  var paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { var saved = localStorage.getItem('network-paused'); if (saved !== null) paused = saved === '1'; } catch (e) {}

  function add() {
    nodes.push({ id: nextId++, x: 20 + Math.random() * (W - 40), y: 20 + Math.random() * (H - 40),
      a: Math.random() * 6.283, turn: 0, r: 4, deg: 0 });
  }

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h || (w === W && h === H)) return;
    if (W) nodes.forEach(function (n) { n.x *= w / W; n.y *= h / H; });
    W = w; H = h; maskAt = null;
    canvas.width = w * d; canvas.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    var count = Math.max(12, Math.min(110, Math.round(w * h / AREA)));
    while (nodes.length < count) add();
    nodes.length = count;
    step(0, true);
  }

  // Keep the words clear: a soft mask of every line of text, drawn at quarter size.
  var mask = document.createElement('canvas'), mg = mask.getContext('2d'), lines = [], maskAt = null;
  function findText() {
    var walk = document.createTreeWalker(document.querySelector('.page'), NodeFilter.SHOW_TEXT), range = document.createRange(), node;
    lines = [];
    while ((node = walk.nextNode())) {
      if (!node.data.trim() || node.parentElement.closest('svg')) continue;
      range.selectNodeContents(node);
      Array.prototype.forEach.call(range.getClientRects(), function (q) {
        if (q.width > 1) lines.push([q.left + scrollX, q.top + scrollY, q.width, q.height]);
      });
    }
    maskAt = null;
  }
  function clearText() {
    if (maskAt !== scrollY) {
      maskAt = scrollY;
      mask.width = Math.ceil(W / 4); mask.height = Math.ceil(H / 4);
      // Only the blurred shadow of each box lands on the mask, which gives soft edges.
      mg.fillStyle = '#000'; mg.shadowColor = '#000'; mg.shadowBlur = 5; mg.shadowOffsetX = 10000;
      lines.forEach(function (q) {
        var y = q[1] - scrollY;
        if (y > H + 40 || y + q[3] < -40) return;
        mg.fillRect((q[0] - scrollX - 16) / 4 - 10000, (y - 14) / 4, (q[2] + 32) / 4, (q[3] + 28) / 4);
      });
    }
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 1;
    g.drawImage(mask, 0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  function step(dt, settle) {
    var i, j, a, b, n, d, k, l;
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      n.turn = (n.turn + (Math.random() - 0.5) * dt * 14) * 0.98;
      n.a += n.turn * dt;
      n.x += Math.cos(n.a) * SPEED * dt;
      n.y += Math.sin(n.a) * SPEED * dt;
      if ((n.x < 14 && Math.cos(n.a) < 0) || (n.x > W - 14 && Math.cos(n.a) > 0)) n.a = Math.PI - n.a;
      if ((n.y < 14 && Math.sin(n.a) < 0) || (n.y > H - 14 && Math.sin(n.a) > 0)) n.a = -n.a;
      n.x = Math.max(8, Math.min(W - 8, n.x));
      n.y = Math.max(8, Math.min(H - 8, n.y));
      n.deg = 0;
    }
    // Link inside the reach, unlink a little beyond it so links do not flicker.
    for (i = 0; i < nodes.length; i++) for (j = i + 1; j < nodes.length; j++) {
      a = nodes[i]; b = nodes[j]; d = Math.hypot(a.x - b.x, a.y - b.y);
      k = a.id * 1e6 + b.id; l = links.get(k);
      if (d < REACH && !l) links.set(k, { a: a, b: b, p: settle ? 1 : 0, on: true });
      else if (l) l.on = d < REACH * (l.on ? 1.08 : 1);
    }
    var live = new Set(nodes);
    g.clearRect(0, 0, W, H);
    g.strokeStyle = LINK; g.lineCap = 'round';
    links.forEach(function (l, k) {
      if (!live.has(l.a) || !live.has(l.b)) { links.delete(k); return; }
      l.p = settle ? (l.on ? 1 : 0) : Math.max(0, Math.min(1, l.p + (l.on ? dt / 0.9 : -dt / 0.7)));
      if (!l.on && !l.p) { links.delete(k); return; }
      if (l.on) { l.a.deg++; l.b.deg++; }
      var a = l.a, b = l.b, x = b.x - a.x, y = b.y - a.y;
      var near = Math.max(0, 1 - Math.hypot(x, y) / REACH), h = 0.5 * (1 - Math.pow(1 - l.p, 2));
      g.globalAlpha = 0.4 + 0.6 * near;
      g.lineWidth = 0.8 + 2.4 * near;
      g.beginPath(); g.moveTo(a.x, a.y);
      if (l.p < 1) { g.lineTo(a.x + x * h, a.y + y * h); g.moveTo(b.x, b.y); g.lineTo(b.x - x * h, b.y - y * h); }
      else g.lineTo(b.x, b.y);
      g.stroke();
    });
    g.globalAlpha = 0.75; g.fillStyle = NODE;
    nodes.forEach(function (n) {
      var r = 3.5 + Math.min(9, n.deg * 1.1);
      n.r = settle ? r : n.r + (r - n.r) * Math.min(1, dt * 3);
      g.beginPath(); g.arc(n.x, n.y, n.r, 0, 7); g.fill();
    });
    clearText();
  }

  function frame(now) {
    if (paused) { running = false; return; }
    if (now - then > 30) { step(Math.min(0.05, (now - then) / 1000), false); then = now; }
    requestAnimationFrame(frame);
  }
  function play() { if (!running && !paused) { running = true; then = performance.now(); requestAnimationFrame(frame); } }

  var button = document.createElement('button');
  button.type = 'button'; button.id = 'motion';
  function label() { button.textContent = paused ? 'Play background' : 'Pause background'; }
  button.addEventListener('click', function () {
    paused = !paused; label(); play();
    try { localStorage.setItem('network-paused', paused ? '1' : '0'); } catch (e) {}
  });
  label();
  document.querySelector('.page').appendChild(button);

  findText();
  resize();
  new ResizeObserver(function () { findText(); step(0, false); }).observe(document.querySelector('.page'));
  if (document.fonts) document.fonts.ready.then(function () { findText(); step(0, false); });
  addEventListener('scroll', function () { step(0, false); }, { passive: true });
  new ResizeObserver(resize).observe(canvas);
  play();
})();
