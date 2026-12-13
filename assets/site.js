/* ASCE EWRI Stormwater Modeling Committee: menu, streamlines, member activity */
(function () {
  'use strict';

  /* ---------- Menu ---------- */
  var btn = document.querySelector('.menu-btn'), drawer = document.getElementById('drawer');
  if (btn && drawer) {
    var setOpen = function (open) {
      drawer.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.querySelector('span').textContent = open ? 'Close' : 'Menu';
    };
    btn.addEventListener('click', function () { setOpen(!drawer.classList.contains('open')); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  /* ---------- Streamlines ----------
     Uniform flow past an elliptical obstacle (potential flow past a cylinder,
     stretched). Stream function in obstacle units: psi = X (1 - 1 / (X^2 + Y^2)).
     Each line keeps its far-field offset X0 and bends around the obstacle. */
  var NS = 'http://www.w3.org/2000/svg';
  var RAMP = [[0, [10, 145, 189]], [0.42, [0, 170, 219]], [0.72, [43, 179, 160]], [1, [93, 186, 125]]];
  function rampAt(t) {
    for (var i = 1; i < RAMP.length; i++) {
      if (t <= RAMP[i][0]) {
        var a = RAMP[i - 1], b = RAMP[i], k = (t - a[0]) / (b[0] - a[0]);
        return 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * k); }).join(',') + ')';
      }
    }
    return 'rgb(93,186,125)';
  }
  function solve(X0, Y) {
    var s = X0 < 0 ? -1 : 1, x0 = Math.abs(X0);
    var lo = Math.max(x0, Math.sqrt(Math.max(0, 1 - Y * Y)) + 1e-6), hi = lo + 4;
    for (var i = 0; i < 30; i++) {
      var m = (lo + hi) / 2, f = m - m / (m * m + Y * Y) - x0;
      if (f > 0) hi = m; else lo = m;
    }
    return s * (lo + hi) / 2;
  }
  function streamlines(box) {
    var host = box.querySelector('.flow');
    if (!host) return;
    var mode = box.getAttribute('data-mobile') || 'navy';
    if (box.classList.contains('hero')) box.classList.add('m-' + mode);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var drawn = false, lastW = 0;
    function render() {
      var W = host.clientWidth, H = host.clientHeight;
      if (!W || !H || W === lastW) return;
      lastW = W;
      var hr = host.getBoundingClientRect(), cx, cy, a, b, warp = 1, orient = 'v', crop = 0;
      if (host.getAttribute('data-around') === 'edge') {
        cx = -H * 0.15; cy = H * 0.55; a = b = H * 0.62;
      } else {
        var el = box.querySelector(host.getAttribute('data-around') || '.hero-text'), L = 1e9, R = -1e9, T = 1e9, B = -1e9;
        Array.prototype.forEach.call(el.children, function (c) { var r = c.getBoundingClientRect(); if (!r.width) return; L = Math.min(L, r.left); R = Math.max(R, r.right); T = Math.min(T, r.top); B = Math.max(B, r.bottom); });
        if (L > R) { var t = el.getBoundingClientRect(); L = t.left; R = t.right; T = t.top; B = t.bottom; }
        cx = (L + R) / 2 - hr.left; cy = (T + B) / 2 - hr.top;
        if (W < 860) {
          // Phones and small tablets: the text fills the width, so the lines wrap a rounded
          // rectangle hugging it (an ellipse flow with the vertical axis warped) instead of
          // a wide ellipse that would push every line off screen.
          if (mode === 'sweep') {
            var vl = -W * 0.7, vr = R - hr.left + 12;
            cx = (vl + vr) / 2; a = (vr - vl) / 2; b = (B - T) / 2 * 1.25 + 14; warp = 4;
          } else {
            // A straight crop of the desktop hero: the 1440px layout's flow (text block 680 x 688,
            // circle radius ~503 around its centre), scaled evenly to this text height and lined up
            // with the text's right edge. Lines keep the desktop's shape and are simply cut off.
            crop = (B - T) / 688;
            a = b = 503 * crop; cx = (R - hr.left) - 340 * crop;
          }
        } else {
          a = (R - L) / 2 * 1.42 + 18; b = (B - T) / 2 * 1.42 + 18;
        }
      }
      var gap = crop ? 15 * crop : (W < 700 ? 12 : 15), out = '';
      if (orient === 'h') {
        for (var y0 = gap / 2; y0 < H; y0 += gap) {
          var Y0 = (y0 - cy) / b;
          if (Math.abs(Y0) < 0.035) continue;
          var dh = '';
          for (var xx = -12; xx <= W + 12; xx += 5) {
            var yy = cy + solve(Y0, (xx - cx) / a) * b;
            dh += (dh ? 'L' : 'M') + xx + ' ' + yy.toFixed(1);
          }
          var th = y0 / H;
          out += '<path d="' + dh + '" stroke="' + rampAt(th) + '" stroke-width="' + (2.6 - 1.2 * th).toFixed(2) + '" stroke-opacity="0.9"/>';
        }
      }
      for (var x0 = gap / 2; orient === 'v' && x0 < W; x0 += gap) {
        var X0 = (x0 - cx) / a;
        if (Math.abs(X0) < 0.035) continue;
        var d = '';
        for (var y = -12; y <= H + 12; y += (warp > 1 ? 4 : 7)) {
          var Y = (y - cy) / b;
          if (warp > 1) Y = (Y < 0 ? -1 : 1) * Math.pow(Math.abs(Y), warp);
          var x = cx + solve(X0, Y) * a;
          d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y;
        }
        var tt = crop ? Math.min(1, Math.max(0, (660 + (x0 - cx) / crop) / 1440)) : x0 / W;
        out += '<path d="' + d + '" stroke="' + rampAt(tt) + '" stroke-width="' + (3.1 - 1.7 * tt).toFixed(2) + '" stroke-opacity="0.9"/>';
      }
      host.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + out + '</svg>';
      if (!drawn && !reduce && host.hasAttribute('data-pour')) {
        host.querySelectorAll('path').forEach(function (p, i) {
          var len = Math.ceil(p.getTotalLength());
          p.style.setProperty('--len', len);
          p.style.animationDelay = (Math.abs(i - 20) * 0.012).toFixed(3) + 's';
        });
        host.classList.add('draw');
      }
      drawn = true;
    }
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(render, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(render); else render();
  }
  document.querySelectorAll('[data-flow]').forEach(streamlines);

  /* ---------- Member activity ---------- */
  var roots = document.querySelectorAll('[data-wall]');
  if (!roots.length) return;
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var TYPES = ['publication', 'software', 'video'];
  var NAMES = { publication: ['paper', 'papers'], software: ['open-source release', 'open-source releases'], video: ['video', 'videos'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safe(u) { return /^https?:\/\//i.test(u) ? u : '#'; }
  function parse(iso) { var p = iso.slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function monday(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmtY(d) { return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); }
  function summary(c) {
    var p = TYPES.filter(function (t) { return c[t]; }).map(function (t) { return c[t] + ' ' + NAMES[t][c[t] === 1 ? 0 : 1]; });
    return p.length ? p.join(', ') : 'nothing new';
  }
  function row(it) {
    return '<a class="item" href="' + esc(safe(it.url)) + '" target="_blank" rel="noopener">' +
      '<time datetime="' + esc(it.date) + '">' + fmtY(parse(it.date)) + '</time>' +
      '<i class="' + esc(it.type) + '" aria-hidden="true"></i>' +
      '<span class="who">' + esc(it.members.join(', ')) + '</span>' +
      '<span class="m"><span class="t">' + esc(it.title) + '</span>' + (it.where ? '<span class="w">' + esc(it.where) + '</span>' : '') + '</span></a>';
  }
  function rain(el, items, opts) {
    var bars = el.querySelector('.rain-bars'), out = el.querySelector('.readout'), first = el.querySelector('.first');
    var shown = 0, sel = '';
    function draw() {
      var n = window.innerWidth < 700 ? 26 : 52;
      if (n === shown) return;
      shown = n;
      var end = monday(new Date()), weeks = [], by = {};
      for (var i = n - 1; i >= 0; i--) {
        var s = new Date(end); s.setDate(s.getDate() - 7 * i);
        var w = { s: s, c: { publication: 0, software: 0, video: 0 }, n: 0 }; weeks.push(w); by[key(s)] = w;
      }
      items.forEach(function (it) { var w = by[key(monday(parse(it.date)))]; if (w && w.c[it.type] != null) { w.c[it.type]++; w.n++; } });
      var max = Math.max.apply(null, [3].concat(weeks.map(function (w) { return w.n; }))), k = 0;
      bars.innerHTML = weeks.map(function (w) {
        var segs = TYPES.filter(function (t) { return w.c[t]; }).map(function (t) {
          return '<span class="seg ' + t + '" style="height:calc(' + (w.c[t] / max * 96).toFixed(2) + '% - 2px);animation-delay:' + (k++ * 0.012).toFixed(3) + 's"></span>';
        }).join('');
        return '<button type="button" data-week="' + key(w.s) + '" aria-label="' + esc('Week of ' + fmtY(w.s) + ': ' + summary(w.c)) + '"' + (w.n ? '' : ' disabled') + '>' + segs + '</button>';
      }).join('');
      if (first) first.textContent = fmtY(weeks[0].s);
      mark(sel);
    }
    function show(b) { out.textContent = b ? b.getAttribute('aria-label') : opts.idle; }
    function mark(k2) { sel = k2 || ''; bars.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-week') === sel); }); }
    bars.addEventListener('mouseover', function (e) { show(e.target.closest('button')); });
    bars.addEventListener('focusin', function (e) { show(e.target.closest('button')); });
    bars.addEventListener('mouseleave', function () { show(null); });
    bars.addEventListener('focusout', function () { show(null); });
    bars.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.disabled) { show(b); opts.pick(b.getAttribute('data-week')); } });
    window.addEventListener('resize', draw);
    draw(); show(null);
    return { mark: mark };
  }
  // Keep the list from turning into one person's feed: when the same name comes up
  // more than twice in a row, show two and fold the rest behind a "more from" toggle.
  function folded(list) {
    var out = '', i = 0;
    while (i < list.length) {
      var who = list[i].members.join(', '), j = i;
      while (j < list.length && list[j].members.join(', ') === who) j++;
      var run = list.slice(i, j);
      out += run.slice(0, 2).map(row).join('');
      if (run.length > 2) {
        var n = run.length - 2;
        out += '<details class="fold"><summary>' + n + ' more from ' + esc(who) + '</summary>' + run.slice(2).map(row).join('') + '</details>';
      }
      i = j;
    }
    return out;
  }
  function diverse(items, n) {
    var picked = [], used = {}, rest = [];
    items.forEach(function (it) { var m = it.members[0]; if (picked.length < n && !used[m]) { used[m] = 1; picked.push(it); } else rest.push(it); });
    while (picked.length < n && rest.length) picked.push(rest.shift());
    return picked.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  roots.forEach(function (root) {
    var base = root.getAttribute('data-base') || '', mode = root.getAttribute('data-wall');
    var feed = root.querySelector('.feed'), upd = root.querySelector('.updated'), chart = root.querySelector('.rain');
    fetch(base + 'data/wall.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        var items = (data.items || []).filter(function (i) { return i && i.title && i.date && i.members && i.members.length; })
          .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
        if (upd && data.updated) upd.textContent = 'Updated every day from OpenAlex, GitHub and YouTube. Last update ' + fmtY(parse(data.updated)) + '.';
        if (mode === 'home') {
          rain(chart, items, { idle: 'Point at a week to see what came out. Select it to open that week’s list.', pick: function (k) { location.href = base + 'activity.html#w-' + k; } });
          feed.innerHTML = diverse(items, +(root.getAttribute('data-limit') || 8)).map(row).join('');
          return;
        }
        var st = { type: 'all', member: 'all', week: '' };
        var chips = root.querySelectorAll('[data-type]'), select = root.querySelector('#member'), count = root.querySelector('.count'), clear = root.querySelector('.clear');
        var members = {};
        items.forEach(function (i) { i.members.forEach(function (m) { members[m] = (members[m] || 0) + 1; }); });
        Object.keys(members).sort(function (a, b) { return a.split(' ').pop().localeCompare(b.split(' ').pop()); }).forEach(function (m) {
          var o = document.createElement('option'); o.value = m; o.textContent = m + ' (' + members[m] + ')'; select.appendChild(o);
        });
        function fromHash() { var m = location.hash.match(/^#w-(\d{4}-\d{2}-\d{2})$/); st.week = m ? m[1] : ''; }
        function setHash() { history.replaceState(null, '', st.week ? '#w-' + st.week : location.pathname + location.search); }
        var c;
        function render() {
          var list = items.filter(function (i) {
            return (st.type === 'all' || i.type === st.type) && (st.member === 'all' || i.members.indexOf(st.member) > -1) && (!st.week || key(monday(parse(i.date))) === st.week);
          });
          feed.innerHTML = list.length ? (st.member === 'all' ? folded(list) : list.map(row).join('')) : '<p class="empty">Nothing matches these filters. Clear them to see everything.</p>';
          count.textContent = list.length + (list.length === 1 ? ' item' : ' items') + (st.week ? ' in the week of ' + fmtY(parse(st.week)) : '');
          chips.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-type') === st.type ? 'true' : 'false'); });
          clear.hidden = st.type === 'all' && st.member === 'all' && !st.week;
          if (c) c.mark(st.week);
        }
        fromHash();
        c = rain(chart, items, { idle: 'Each bar is one week. Select a week to filter the list.', pick: function (k) { st.week = st.week === k ? '' : k; setHash(); render(); } });
        chips.forEach(function (x) { x.addEventListener('click', function () { st.type = x.getAttribute('data-type'); render(); }); });
        select.addEventListener('change', function () { st.member = select.value; render(); });
        clear.addEventListener('click', function () { st.type = 'all'; st.member = 'all'; st.week = ''; select.value = 'all'; setHash(); render(); });
        window.addEventListener('hashchange', function () { fromHash(); render(); });
        render();
      })
      .catch(function () { feed.innerHTML = '<p class="empty">Member activity didn’t load. Refresh the page to try again.</p>'; });
  });
})();
