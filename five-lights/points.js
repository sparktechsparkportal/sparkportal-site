/* Spark Education Portal · points core: the rules behind Teaching › Points and the students' home page, with no page code,
 * so the teacher board, the student page and the server (PortalPoints.gs) all count the same way, and the rules can be
 * tested on their own (pilot/tests/points.test.cjs). Written in the plain style of the .gs files so Code.gs can carry it.
 *
 * Data contract:
 * - An award is {studentId, points, at (ISO time), undone}. A student's points are the sum of their awards that are not
 *   undone; points can go below zero ("needs work" awards are negative).
 * - A student's creature grows with their peak: the highest their running total has ever been, in time order. A creature
 *   never shrinks back after a minus point; it waits until the points climb past the peak again.
 * - A creature is "species-colour", for example "bun-sky". Anything else is drawn as the default creature.
 * - The class goal (the marble jar) counts the class's points since the goal started, never below zero.
 */
var PointsCore = (function () {
  'use strict';
  // Points needed for levels 1 to 10; from level 10 every 50 more points is another level.
  var LEVELS = [0, 5, 15, 30, 50, 75, 105, 140, 180, 225];
  var AFTER_TEN = 50;
  var STAGE_NAMES = ['Egg', 'Baby', 'Little', 'Big', 'Super', 'Legend'];
  var SPECIES = [['blob', 'Blobby'], ['sprout', 'Sprout'], ['bun', 'Bunny'], ['spike', 'Spiky'], ['cloud', 'Puff'], ['drop', 'Drip'], ['kitty', 'Kitty'], ['dragon', 'Dragon']];
  // [name, body, shade, light]
  var COLOURS = [
    ['coral', '#ff8a7a', '#de6456', '#ffd6cd'], ['sun', '#ffcd45', '#e3a320', '#fff1c2'], ['mint', '#6ad4ad', '#3fae88', '#cff3e5'],
    ['sky', '#6db6ff', '#4689d8', '#d5eaff'], ['grape', '#b28dff', '#8a62e0', '#e9deff'], ['peach', '#ffb27a', '#e48b4e', '#ffe3cc'],
    ['lime', '#a6dd60', '#7fb937', '#e6f7cd'], ['berry', '#ff7db5', '#dd558d', '#ffd5e7']
  ];
  var INK = '#1d2433';
  // Pictures a button can have: the first row for well done, the second for needs work (the older ones stay valid).
  var ICONS = ['⭐', '🌟', '🙋', '🤝', '💪', '📚', '📖', '✏️', '🗣️', '🙌', '👏', '👍', '🏆', '🥇', '🎯', '🧠', '💡', '🎨', '🎵', '❤️', '😊', '🎉', '🔥', '🚀', '⚡', '🧹', '🦸', '🌈', '👂',
    '💬', '💤', '📭', '⏰', '📵', '🔇', '🙊', '😴', '🐢', '📱', '🚫', '⚠️', '👎', '❌', '🗑️', '🍬', '🏃', '😡'];
  // What a pupil earns: one word everywhere a number of points is shown.
  var CURRENCY = { one: 'Sparkle', many: 'Sparkles' };
  // Names a teacher can tap when making a new button.
  var IDEAS = { plus: [['Great answer', '⭐'], ['Helping others', '🤝'], ['Hard work', '💪'], ['Homework done', '📚'], ['Speaking English', '🗣️'], ['Teamwork', '🙌'], ['Great reading', '📖'], ['Perfect score', '🏆'], ['Kind words', '❤️'], ['Tidy desk', '🧹'], ['Creative idea', '💡'], ['Listening well', '👂']],
    minus: [['English-only reminder', '💬'], ['Off task', '💤'], ['No homework', '📭'], ['Late', '⏰'], ['Phone out', '📵'], ['Too noisy', '🔇'], ['Unkind words', '🙊'], ['Running inside', '🏃']] };
  var DEFAULT_BEHAVIOURS = [
    ['Great answer', 1, '⭐'], ['Helping others', 1, '🤝'], ['Hard work', 1, '💪'], ['Homework done', 1, '📚'],
    ['Speaking English', 1, '🗣️'], ['Teamwork', 1, '🙌'], ['Great reading', 1, '📖'], ['Perfect score', 2, '🏆'],
    ['English-only reminder', -1, '💬'], ['Off task', -1, '💤'], ['No homework', -1, '📭'], ['Late', -1, '⏰']
  ];

  function levelFor(peak) {
    var p = Math.max(0, Math.floor(Number(peak) || 0)), level = 1, floor = 0, next;
    for (var i = LEVELS.length - 1; i >= 0; i--) { if (p >= LEVELS[i]) { level = i + 1; floor = LEVELS[i]; break; } }
    if (level === LEVELS.length) {
      var extra = Math.floor((p - LEVELS[LEVELS.length - 1]) / AFTER_TEN);
      level += extra; floor = LEVELS[LEVELS.length - 1] + extra * AFTER_TEN; next = floor + AFTER_TEN;
    } else next = LEVELS[level];
    var stage = stageFor(level);
    return { level: level, floor: floor, next: next, toNext: next - p, progress: Math.min(1, (p - floor) / (next - floor)), stage: stage, stageName: STAGE_NAMES[stage],
      // The points at which this creature next changes shape (not just level), or null for a Legend.
      nextStageAt: stage >= 5 ? null : LEVELS[[1, 3, 5, 7, 9][stage]] };
  }
  // Adjustable launch defaults. Positive, non-undone awards grow land; purchases and minus points do not.
  var ISLAND_STAGES = [0, 50, 150, 300];
  function islandFor(earned) {
    var value = Number(earned), stage = 0;
    value = isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    for (var i = 1; i < ISLAND_STAGES.length; i++) if (value >= ISLAND_STAGES[i]) stage = i;
    var next = ISLAND_STAGES[stage + 1];
    return { earned: value, stage: stage, next: next === undefined ? null : next,
      progress: next === undefined ? 1 : (value - ISLAND_STAGES[stage]) / (next - ISLAND_STAGES[stage]) };
  }
  function stageFor(level) { return level <= 1 ? 0 : level <= 3 ? 1 : level <= 5 ? 2 : level <= 7 ? 3 : level <= 9 ? 4 : 5; }

  /* Totals in time order: points (the sum) and peak (the highest the running total has been). Undone awards are left out. */
  function totals(awards) {
    var list = (awards || []).filter(function (a) { return a && !a.undone && a.studentId; }).slice();
    list.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
    var out = {};
    list.forEach(function (a) {
      var t = out[a.studentId] || (out[a.studentId] = { points: 0, peak: 0, plus: 0, minus: 0, count: 0 });
      var n = Number(a.points) || 0;
      t.points += n; t.count++;
      if (n > 0) t.plus += n; else t.minus -= n;
      if (t.points > t.peak) t.peak = t.points;
    });
    return out;
  }
  function goalProgress(awards, since) {
    var start = String(since || ''), sum = 0;
    (awards || []).forEach(function (a) { if (a && !a.undone && String(a.at) >= start) sum += Number(a.points) || 0; });
    return Math.max(0, sum);
  }

  function creatureParts(code) {
    var m = /^([a-z]+)-([a-z]+)$/.exec(String(code || ''));
    var species = m && SPECIES.some(function (s) { return s[0] === m[1]; }) ? m[1] : 'blob';
    var colour = m && COLOURS.some(function (c) { return c[0] === m[2]; }) ? m[2] : 'sky';
    return { species: species, colour: colour, code: species + '-' + colour, valid: !!m && species === m[1] && colour === m[2] };
  }
  function validCreature(code) { return creatureParts(code).valid; }
  /* A starting creature that differs from its neighbours': species and colour step through their lists. */
  function creatureFor(index) {
    var i = Math.max(0, Math.floor(Number(index) || 0));
    return SPECIES[i % SPECIES.length][0] + '-' + COLOURS[(i * 3 + Math.floor(i / SPECIES.length)) % COLOURS.length][0];
  }
  function speciesName(code) { var p = creatureParts(code); return SPECIES.filter(function (s) { return s[0] === p.species; })[0][1]; }

  /* ---------- Drawing (SVG text; every value in it comes from the lists above, never from what someone typed) ---------- */
  function n(v) { return Math.round(v * 10) / 10; }
  function ell(cx, cy, rx, ry, fill, extra) { return '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function circ(cx, cy, r, fill, extra) { return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function path(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function rot(deg, x, y) { return ' transform="rotate(' + n(deg) + ' ' + n(x) + ' ' + n(y) + ')"'; }

  /* The silhouette: everything that gets the white sticker edge. paint(role) gives the colour of each part. */
  function silhouette(species, stage, g, paint) {
    var s = g.s, cx = g.cx, cy = g.cy, rx = g.rx, ry = g.ry, out = [];
    if (stage >= 4 && species !== 'dragon') { // wings behind the body
      out.push(ell(cx - rx - 5 * s, cy - 8 * s, 13 * s, 7.5 * s, paint('wing'), rot(-28, cx - rx - 5 * s, cy - 8 * s)));
      out.push(ell(cx + rx + 5 * s, cy - 8 * s, 13 * s, 7.5 * s, paint('wing'), rot(28, cx + rx + 5 * s, cy - 8 * s)));
    }
    if (species === 'dragon') { // bat wings that grow with the dragon, and a tail
      var k = 0.75 + stage * 0.12;
      [-1, 1].forEach(function (d) {
        var bx = cx + d * (rx - 4 * s), by = cy - 6 * s;
        out.push(path('M' + n(bx) + ' ' + n(by) + ' L' + n(bx + d * 20 * s * k) + ' ' + n(by - 16 * s * k) + ' L' + n(bx + d * 16 * s * k) + ' ' + n(by - 3 * s * k) +
          ' L' + n(bx + d * 22 * s * k) + ' ' + n(by + 2 * s * k) + ' L' + n(bx + d * 13 * s * k) + ' ' + n(by + 8 * s * k) + ' Z', paint('shade')));
      });
      out.push(path('M' + n(cx + rx * 0.55) + ' ' + n(cy + ry * 0.4) + ' Q' + n(cx + rx + 16 * s) + ' ' + n(cy + ry * 1.05) + ' ' + n(cx + rx + 17 * s) + ' ' + n(cy - ry * 0.05) +
        ' L' + n(cx + rx + 11 * s) + ' ' + n(cy + ry * 0.2) + ' Q' + n(cx + rx + 7 * s) + ' ' + n(cy + ry * 0.62) + ' ' + n(cx + rx * 0.55) + ' ' + n(cy + ry * 0.8) + ' Z', paint('body')));
      out.push(path('M' + n(cx + rx + 17 * s) + ' ' + n(cy - ry * 0.05) + ' l' + n(-7 * s) + ' ' + n(-4 * s) + ' l' + n(2 * s) + ' ' + n(9 * s) + ' Z', paint('shade')));
      [-1, 1].forEach(function (d) { out.push(path('M' + n(cx + d * 13 * s) + ' ' + n(cy - ry + 4 * s) + ' L' + n(cx + d * 10 * s) + ' ' + n(cy - ry - 9 * s) + ' L' + n(cx + d * 5 * s) + ' ' + n(cy - ry + 1 * s) + ' Z', paint('horn'))); });
    }
    if (species === 'kitty') {
      [-1, 1].forEach(function (d) { out.push(path('M' + n(cx + d * 22 * s) + ' ' + n(cy - ry * 0.5) + ' L' + n(cx + d * 16 * s) + ' ' + n(cy - ry - 12 * s) + ' L' + n(cx + d * 4 * s) + ' ' + n(cy - ry * 0.93) + ' Z', paint('body'))); });
    }
    if (species === 'bun') {
      var earH = stage === 1 ? 9 : 19;
      out.push(ell(cx - 11 * s, cy - ry - earH * s * 0.55, 7 * s, earH * s, paint('body'), rot(-10, cx - 11 * s, cy - ry)));
      out.push(ell(cx + 11 * s, cy - ry - earH * s * 0.55, 7 * s, earH * s, paint('body'), rot(10, cx + 11 * s, cy - ry)));
    }
    if (species === 'sprout') {
      out.push(path('M' + n(cx) + ' ' + n(cy - ry + 2) + ' Q' + n(cx + 2 * s) + ' ' + n(cy - ry - 8 * s) + ' ' + n(cx) + ' ' + n(cy - ry - 13 * s), 'none', ' stroke="' + paint('stem') + '" stroke-width="' + n(3 * s) + '" stroke-linecap="round"'));
      out.push(path(leaf(cx, cy - ry - 12 * s, 11 * s, 1), paint('leaf')));
      if (stage >= 3) out.push(path(leaf(cx, cy - ry - 10 * s, 9 * s, -1), paint('leaf')));
    }
    if (species === 'spike') {
      var count = 2 + stage, a0 = Math.PI * 1.12, a1 = Math.PI * 1.88;
      for (var i = 0; i < count; i++) {
        var a = a0 + (a1 - a0) * (count === 1 ? 0.5 : i / (count - 1)), bx = cx + Math.cos(a) * rx * 0.86, by = cy + Math.sin(a) * ry * 0.86;
        var w = 0.22, tip = 15 * s;
        out.push(path('M' + n(cx + Math.cos(a - w) * rx * 0.92) + ' ' + n(cy + Math.sin(a - w) * ry * 0.92) + ' L' + n(bx + Math.cos(a) * tip) + ' ' + n(by + Math.sin(a) * tip) +
          ' L' + n(cx + Math.cos(a + w) * rx * 0.92) + ' ' + n(cy + Math.sin(a + w) * ry * 0.92) + ' Z', paint('shade')));
      }
    }
    if (stage >= 2) { // feet
      out.push(ell(cx - 12 * s, cy + ry - 3 * s, 8.5 * s, 5.5 * s, paint('shade')));
      out.push(ell(cx + 12 * s, cy + ry - 3 * s, 8.5 * s, 5.5 * s, paint('shade')));
    }
    if (stage >= 3) { // arms
      out.push(ell(cx - rx + 1 * s, cy + 5 * s, 6 * s, 10 * s, paint('body'), rot(28, cx - rx + 1 * s, cy + 5 * s)));
      out.push(ell(cx + rx - 1 * s, cy + 5 * s, 6 * s, 10 * s, paint('body'), rot(-28, cx + rx - 1 * s, cy + 5 * s)));
    }
    if (species === 'cloud') {
      out.push(circ(cx - 17 * s, cy - 4 * s, 16 * s, paint('body')), circ(cx + 17 * s, cy - 4 * s, 16 * s, paint('body')),
        circ(cx - 7 * s, cy - 15 * s, 17 * s, paint('body')), circ(cx + 9 * s, cy - 14 * s, 15 * s, paint('body')), ell(cx, cy + 4 * s, rx, ry * 0.8, paint('body')));
    } else if (species === 'drop') {
      out.push(path('M' + n(cx) + ' ' + n(cy - ry - 13 * s) + ' C' + n(cx + rx * 0.28) + ' ' + n(cy - ry * 0.95) + ' ' + n(cx + rx * 1.02) + ' ' + n(cy - ry * 0.55) + ' ' + n(cx + rx * 1.02) + ' ' + n(cy + ry * 0.18) +
        ' C' + n(cx + rx * 1.02) + ' ' + n(cy + ry * 1.08) + ' ' + n(cx - rx * 1.02) + ' ' + n(cy + ry * 1.08) + ' ' + n(cx - rx * 1.02) + ' ' + n(cy + ry * 0.18) +
        ' C' + n(cx - rx * 1.02) + ' ' + n(cy - ry * 0.55) + ' ' + n(cx - rx * 0.28) + ' ' + n(cy - ry * 0.95) + ' ' + n(cx) + ' ' + n(cy - ry - 13 * s) + ' Z', paint('body')));
    } else {
      out.push(ell(cx, cy, rx, ry, paint('body')));
    }
    if (species === 'blob' && stage >= 2) {
      out.push(circ(cx - 5 * s, cy - ry - 1 * s, 4.5 * s, paint('body')), circ(cx + 2 * s, cy - ry - 4 * s, 5.5 * s, paint('body')), circ(cx + 8 * s, cy - ry, 4 * s, paint('body')));
    }
    if (stage >= 5) { // crown
      var top = cy - ry - crownLift(species) * s, w2 = 13 * s;
      out.push(path('M' + n(cx - w2) + ' ' + n(top + 9 * s) + ' L' + n(cx - w2) + ' ' + n(top - 3 * s) + ' L' + n(cx - w2 / 2) + ' ' + n(top + 3 * s) + ' L' + n(cx) + ' ' + n(top - 7 * s) +
        ' L' + n(cx + w2 / 2) + ' ' + n(top + 3 * s) + ' L' + n(cx + w2) + ' ' + n(top - 3 * s) + ' L' + n(cx + w2) + ' ' + n(top + 9 * s) + ' Z', paint('crown')));
    }
    return out.join('');
  }
  function crownLift(species) { return { bun: 24, drop: 18, sprout: 22, kitty: 15, dragon: 13 }[species] || 9; }
  function leaf(x, y, size, dir) {
    var ex = x + dir * size, ey = y - size * 0.45;
    return 'M' + n(x) + ' ' + n(y) + ' Q' + n(x + dir * size * 0.5) + ' ' + n(y - size * 0.95) + ' ' + n(ex) + ' ' + n(ey) + ' Q' + n(x + dir * size * 0.55) + ' ' + n(y + size * 0.15) + ' ' + n(x) + ' ' + n(y) + ' Z';
  }
  function face(stage, g, mood, colour) {
    var s = g.s, cx = g.cx, cy = g.cy, out = [], er = (stage === 1 ? 7.2 : 6) * s, ey = cy - 4 * s, gap = (stage === 1 ? 10 : 11.5) * s;
    if (mood === 'cheer') {
      [-1, 1].forEach(function (d) { out.push(path('M' + n(cx + d * gap - er) + ' ' + n(ey + 1) + ' Q' + n(cx + d * gap) + ' ' + n(ey - er * 1.3) + ' ' + n(cx + d * gap + er) + ' ' + n(ey + 1), 'none', ' stroke="' + INK + '" stroke-width="' + n(2.6 * s) + '" stroke-linecap="round"')); });
      out.push(path('M' + n(cx - 7 * s) + ' ' + n(cy + 6 * s) + ' Q' + n(cx) + ' ' + n(cy + 17 * s) + ' ' + n(cx + 7 * s) + ' ' + n(cy + 6 * s) + ' Z', '#7b2c3b'));
      out.push(ell(cx, cy + 11.5 * s, 3.6 * s, 2.2 * s, '#ff8fa3'));
    } else {
      [-1, 1].forEach(function (d) {
        out.push(circ(cx + d * gap, ey, er, '#ffffff'), circ(cx + d * gap + 0.6 * s, ey + 0.8 * s, er * 0.62, INK), circ(cx + d * gap + 2 * s, ey - 1.6 * s, er * 0.24, '#ffffff'));
      });
      out.push(path('M' + n(cx - 6 * s) + ' ' + n(cy + 7 * s) + ' Q' + n(cx) + ' ' + n(cy + 12.5 * s) + ' ' + n(cx + 6 * s) + ' ' + n(cy + 7 * s), 'none', ' stroke="' + INK + '" stroke-width="' + n(2.3 * s) + '" stroke-linecap="round"'));
    }
    if (stage >= 3) { out.push(ell(cx - 17 * s, cy + 5 * s, 4.6 * s, 3 * s, '#ff6f8f', ' opacity=".45"'), ell(cx + 17 * s, cy + 5 * s, 4.6 * s, 3 * s, '#ff6f8f', ' opacity=".45"')); }
    return out.join('');
  }
  function sparkle(x, y, r, fill) {
    return path('M' + n(x) + ' ' + n(y - r) + ' Q' + n(x + r * 0.18) + ' ' + n(y - r * 0.18) + ' ' + n(x + r) + ' ' + n(y) + ' Q' + n(x + r * 0.18) + ' ' + n(y + r * 0.18) + ' ' + n(x) + ' ' + n(y + r) +
      ' Q' + n(x - r * 0.18) + ' ' + n(y + r * 0.18) + ' ' + n(x - r) + ' ' + n(y) + ' Q' + n(x - r * 0.18) + ' ' + n(y - r * 0.18) + ' ' + n(x) + ' ' + n(y - r) + ' Z', fill);
  }

  /* opts: {creature, stage (0-5), mood: 'happy'|'cheer', label, uid (unique per page), crack (0-1: how cracked an egg is)} */
  function creatureSvg(opts) {
    opts = opts || {};
    var p = creatureParts(opts.creature), c = COLOURS.filter(function (x) { return x[0] === p.colour; })[0];
    var stage = Math.max(0, Math.min(5, Math.floor(Number(opts.stage) || 0))), uid = String(opts.uid || 'c').replace(/[^A-Za-z0-9_-]/g, '');
    var label = String(opts.label || '').replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; });
    var out = ['<svg class="pc-creature pc-stage-' + stage + '" viewBox="0 0 120 120" role="img"' + (label ? ' aria-label="' + label + '"' : ' aria-hidden="true"') + ' focusable="false">'];
    if (stage >= 5) {
      out.push('<defs><radialGradient id="pc-aura-' + uid + '"><stop offset="0" stop-color="#ffe27a" stop-opacity=".85"/><stop offset=".55" stop-color="#ffd23f" stop-opacity=".35"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient></defs>');
      out.push(circ(60, 62, 58, 'url(#pc-aura-' + uid + ')'));
    }
    out.push(ell(60, 110, stage === 0 ? 20 : 27, 4.5, '#000000', ' opacity=".12"'));
    if (stage === 0) {
      var egg = function (fill, extra) { return ell(60, 70, 27, 34, fill, extra); };
      out.push(egg('#ffffff', ' stroke="#ffffff" stroke-width="9"'), egg(c[3]));
      out.push(circ(48, 58, 5.5, c[1]), circ(70, 76, 7, c[1]), circ(57, 88, 4, c[1]), circ(72, 55, 3.5, c[1]));
      out.push(ell(50, 50, 5, 9, '#ffffff', ' opacity=".7"' + rot(-25, 50, 50)));
      if (Number(opts.crack) >= 0.6) out.push(path('M38 66 L46 61 L52 68 L60 60 L67 68 L74 61 L82 66', 'none', ' stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" opacity=".7"'));
      out.push('</svg>');
      return out.join('');
    }
    var s = [0, 0.7, 0.84, 0.94, 1, 1][stage];
    var g = { s: s, cx: 60, cy: 104 - 30 * s - (stage >= 2 ? 6 * s : 0), rx: 33 * s, ry: 29 * s };
    if (p.species === 'drop') g.ry = 27 * s;
    var white = function () { return '#ffffff'; };
    var paint = function (role) { return role === 'shade' ? c[2] : role === 'leaf' ? '#58c069' : role === 'stem' ? '#3f9a50' : role === 'crown' ? '#ffcd2e' : role === 'wing' ? '#ffffff' : role === 'horn' ? '#fff1c2' : c[1]; };
    out.push('<g stroke="#ffffff" stroke-width="' + n(7 * Math.max(0.8, s)) + '" stroke-linejoin="round">' + silhouette(p.species, stage, g, white) + '</g>');
    out.push(silhouette(p.species, stage, g, paint));
    if (stage >= 4) { // wing feathers
      out.push(ell(g.cx - g.rx - 5 * s, g.cy - 8 * s, 8 * s, 3.5 * s, c[3], rot(-28, g.cx - g.rx - 5 * s, g.cy - 8 * s)), ell(g.cx + g.rx + 5 * s, g.cy - 8 * s, 8 * s, 3.5 * s, c[3], rot(28, g.cx + g.rx + 5 * s, g.cy - 8 * s)));
    }
    if (p.species === 'bun') {
      var earH = stage === 1 ? 9 : 19;
      out.push(ell(g.cx - 11 * s, g.cy - g.ry - earH * s * 0.55, 3.4 * s, earH * s * 0.68, c[3], rot(-10, g.cx - 11 * s, g.cy - g.ry)), ell(g.cx + 11 * s, g.cy - g.ry - earH * s * 0.55, 3.4 * s, earH * s * 0.68, c[3], rot(10, g.cx + 11 * s, g.cy - g.ry)));
    }
    if (p.species === 'kitty') [-1, 1].forEach(function (d) { out.push(path('M' + n(g.cx + d * 18 * s) + ' ' + n(g.cy - g.ry * 0.62) + ' L' + n(g.cx + d * 15.5 * s) + ' ' + n(g.cy - g.ry - 7 * s) + ' L' + n(g.cx + d * 8 * s) + ' ' + n(g.cy - g.ry * 0.9) + ' Z', c[3])); });
    if (stage >= 3) out.push(ell(g.cx, g.cy + 12 * s, 15 * s, 10.5 * s, c[3])); // belly
    out.push(ell(g.cx - 13 * s, g.cy - 15 * s, 6 * s, 3.5 * s, '#ffffff', ' opacity=".55"' + rot(-30, g.cx - 13 * s, g.cy - 15 * s))); // shine
    out.push(face(stage, g, opts.mood === 'cheer' ? 'cheer' : 'happy', c));
    if (p.species === 'kitty') [-1, 1].forEach(function (d) { [-2.5, 2.5].forEach(function (dy) { out.push(path('M' + n(g.cx + d * 9 * s) + ' ' + n(g.cy + 8 * s + dy * s * 0.4) + ' L' + n(g.cx + d * 24 * s) + ' ' + n(g.cy + 6 * s + dy * s), 'none', ' stroke="' + INK + '" stroke-width="' + n(1.3 * s) + '" stroke-linecap="round" opacity=".45"')); }); });
    if (stage >= 5) out.push(circ(60, g.cy - g.ry - crownLift(p.species) * s - 0.5, 2.6, '#ff6f8f'));
    if (stage >= 4) out.push(sparkle(17, 26, 6, '#ffcd2e'), sparkle(103, 20, 4.5, '#ffcd2e'));
    if (stage >= 5) out.push(sparkle(104, 66, 5, '#ffffff'), sparkle(14, 74, 4, '#ffffff'));
    out.push('</svg>');
    return out.join('');
  }

  /* The class goal as a marble jar: one marble per share of the target, in the creatures' colours, filling from the bottom.
   * Every value in it is a number or a colour from the list above. */
  var JAR_SLOTS = (function () {
    var slots = [], row = 0;
    for (var y = 121; y >= 47; y -= 9.2, row++) {
      var odd = row % 2, x0 = odd ? 31.5 : 26, count = odd ? 6 : 7;
      for (var i = 0; i < count; i++) slots.push([x0 + i * 11, y]);
    }
    return slots;
  })();
  function jarSvg(progress, target, uid) {
    var id = String(uid || 'jar').replace(/[^A-Za-z0-9_-]/g, ''), goal = Math.max(1, Number(target) || 1), have = Math.max(0, Number(progress) || 0);
    var full = have >= goal, filled = full ? JAR_SLOTS.length : Math.min(JAR_SLOTS.length - 1, Math.round(JAR_SLOTS.length * have / goal));
    var body = 'M30 30 L90 30 L90 38 Q102 42 102 56 L102 116 Q102 132 86 132 L34 132 Q18 132 18 116 L18 56 Q18 42 30 38 Z';
    var out = ['<svg class="pc-jar' + (full ? ' pc-jar-full' : '') + '" viewBox="0 0 120 140" aria-hidden="true" focusable="false"><defs><clipPath id="pc-jarclip-' + id + '"><path d="' + body + '"/></clipPath></defs>'];
    out.push(path(body, '#ffffff', ' opacity=".55"'));
    out.push('<g clip-path="url(#pc-jarclip-' + id + ')">');
    for (var i = 0; i < filled; i++) {
      var s = JAR_SLOTS[i], col = COLOURS[(i * 5) % COLOURS.length];
      out.push(circ(s[0], s[1], 5.6, col[1]), circ(s[0] - 1.8, s[1] - 1.9, 1.7, '#ffffff', ' opacity=".75"'));
    }
    out.push('</g>');
    out.push(path(body, 'none', ' stroke="#8fb0d8" stroke-width="3" stroke-linejoin="round"'));
    out.push(path('M27 52 Q25 84 28 112', 'none', ' stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".8"'));
    out.push('<g' + (full ? ' transform="rotate(-14 30 24)"' : '') + '>' + '<rect x="24" y="16" width="72" height="16" rx="5" fill="#ff8a7a"/><rect x="24" y="22" width="72" height="4" fill="#de6456" opacity=".6"/></g>');
    if (full) out.push(sparkle(100, 14, 7, '#ffcd2e'), sparkle(12, 40, 5, '#ffcd2e'), sparkle(108, 46, 4, '#ffcd2e'));
    out.push('</svg>');
    return out.join('');
  }

  /* ---------- Names, lists and checks shared by the pages and the server ---------- */
  function cleanName(text) { return String(text == null ? '' : text).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); }
  /* The name a class sees: the first word, unless two pupils share it, then the first word and the next initial. */
  function shortNames(fullNames) {
    var first = fullNames.map(function (f) { var w = cleanName(f).split(' '); return { first: w[0] || '', rest: w.slice(1).join(' ') }; });
    return first.map(function (x, i) {
      var clash = first.some(function (y, j) { return j !== i && y.first.toLowerCase() === x.first.toLowerCase(); });
      return clash && x.rest ? x.first + ' ' + x.rest.charAt(0).toUpperCase() + '.' : x.first;
    });
  }
  function byName(list) {
    return (list || []).slice().sort(function (a, b) {
      var x = String(a.name || '').toLowerCase(), y = String(b.name || '').toLowerCase();
      return x < y ? -1 : x > y ? 1 : String(a.studentId || '').localeCompare(String(b.studentId || ''));
    });
  }
  function signed(points) { var v = Number(points) || 0; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); }
  function validIcon(icon) { return ICONS.indexOf(String(icon || '')) >= 0; }
  function defaultBehaviours() { return DEFAULT_BEHAVIOURS.map(function (b, i) { return { label: b[0], points: b[1], icon: b[2], order: i }; }); }
  /* True when the active buttons are exactly the examples an earlier version made, unchanged. */
  function isExampleSet(list) {
    var active = (list || []).filter(function (b) { return b && b.active !== false; });
    if (active.length !== DEFAULT_BEHAVIOURS.length) return false;
    return DEFAULT_BEHAVIOURS.every(function (d) { return active.some(function (b) { return String(b.label) === d[0] && Number(b.points) === d[1] && String(b.icon) === d[2]; }); });
  }
  function word(count) { return Math.abs(Number(count) || 0) === 1 ? CURRENCY.one : CURRENCY.many; }
  function sparks(count) { return String(count) + ' ' + word(count); }

  /* ---------- SPARKADE companions (the owner's look book and his rules of 28 October 2026) ----------
   * One companion per pupil, chosen as an egg in class once the pupil has EGG_MARK Sparkles to spend (the egg is free),
   * hatched by the teacher in class. Five stages, one every 25 Sparkles of the wallet (Sparkles earned minus spent):
   * every attained mark takes effect at the next Seoul midnight (owner decision, 29 October). Spending, penalties and
   * Undo never remove attained marks. The immutable award/purchase ledger, including correction times, is the history;
   * no scheduled job, balance conversion or new progress store is needed. Pre-hatch peaks are not converted to growth. */
  var SPARKADE = (function () {
    var COMPANIONS = [
      { id: 'dragon', name: 'Prism Dragon', stages: ['Hatchling', 'Young', 'Skywing', 'Guardian', 'Mythic'], colour: '#4fc1b5', shade: '#2a7f84' },
      { id: 'wolf', name: 'Stormwolf', stages: ['Cub', 'Young', 'Runner', 'Guardian', 'Storm Alpha'], colour: '#6fd2d8', shade: '#3b5a8f' },
      { id: 'sunbird', name: 'Sunbird', stages: ['Chick', 'Young', 'Flarewing', 'Guardian', 'Phoenix'], colour: '#ff9a5c', shade: '#c9502f' },
      { id: 'otter', name: 'Tide Otter', stages: ['Pup', 'Young', 'Wavecrest', 'Guardian', 'Tidecaller'], colour: '#5aa7ff', shade: '#2d5fb8' },
      { id: 'grove', name: 'Groveback', stages: ['Sprout', 'Young', 'Mossback', 'Guardian', 'Ancient Grove'], colour: '#9ccf7a', shade: '#5e8f4a' }
    ];
    var EGG_MARK = 10, MARKS = [0, 25, 50, 75, 100], SEOUL = 9 * 3600000, DAY = 86400000;
    function companion(id) { for (var i = 0; i < COMPANIONS.length; i++) if (COMPANIONS[i].id === String(id || '')) return COMPANIONS[i]; return null; }
    function stageFor(balance) { var b = Number(balance) || 0, s = 1; for (var i = 1; i < MARKS.length; i++) if (b >= MARKS[i]) s = i + 1; return s; }
    function nextMark(balance) { var b = Number(balance) || 0; for (var i = 1; i < MARKS.length; i++) if (b < MARKS[i]) return MARKS[i]; return null; }
    function iso(v) { var t = Date.parse(String(v || '')); return isFinite(t) ? new Date(t).toISOString() : ''; }
    /* The next Seoul midnight strictly after ms. A mark reached exactly at midnight waits until the next night. */
    function midnightAfter(ms) { return Math.floor((ms + SEOUL) / DAY + 1) * DAY - SEOUL; }
    /* {hatchedAt, awards: [{at, points, undone}], purchases: [{at, price, undone}], now (ms)} → the stage today and whether it
     * grew last night or grows tonight. Stage 0 until hatched. */
    function growth(opts) {
      opts = opts || {};
      var hatched = Date.parse(String(opts.hatchedAt || '')), now = Number(opts.now) || Date.now();
      var events = [];
      function entry(row, amount) {
        if (!row) return;
        var at = Date.parse(String(row.at || '')), undo = Date.parse(String(row.undoneAt || ''));
        if (!isFinite(at)) return;
        // Legacy undone rows without a correction date cannot establish a historical crossing safely.
        if (row.undone && (!isFinite(undo) || undo < at)) return;
        events.push({t: at, n: amount});
        if (row.undone) events.push({t: undo, n: -amount});
      }
      (opts.awards || []).forEach(function (a) { entry(a, Number(a && a.points) || 0); });
      (opts.purchases || []).forEach(function (p) { entry(p, -(Number(p && p.price) || 0)); });
      events.sort(function (a, b) { return a.t - b.t; });
      var balance = 0, i = 0, due = [hatched], active = isFinite(hatched) && hatched <= now;
      function attain(at) {
        if (!active || at < hatched) return;
        for (var mark = 1; mark < MARKS.length; mark++) {
          if (!due[mark] && balance >= MARKS[mark]) due[mark] = midnightAfter(at);
        }
      }
      // First establish the actual wallet at hatch, never a previous lifetime maximum.
      for (; i < events.length && events[i].t <= Math.min(hatched, now); i++) balance += events[i].n;
      if (active) attain(hatched);
      // Stable ledger order also preserves a crossing corrected at the same millisecond.
      for (; i < events.length && events[i].t <= now; i++) {
        balance += events[i].n; attain(events[i].t);
      }
      if (!active) return {stage: 0, balance: balance, grewLastNight: false, growsTonight: false, tonightStage: 0, nextMark: nextMark(balance)};
      var stage = 1, tonightStage = 1, lastGrowth = 0, lastNight = midnightAfter(now - DAY);
      for (var j = 1; j < MARKS.length; j++) if (due[j]) {
        if (due[j] <= now) { stage = j + 1; lastGrowth = Math.max(lastGrowth, due[j]); }
        if (due[j] <= midnightAfter(now)) tonightStage = j + 1;
      }
      return {stage: stage, balance: balance, grewLastNight: lastGrowth === lastNight, growsTonight: tonightStage > stage,
        tonightStage: tonightStage, nextMark: stage >= MARKS.length ? null : MARKS[stage]};
    }
    /* Companion colours (owner decision, 4 November 2026 evening; NEXT-LOOK-PLAN.md section 7): when several pupils of a
     * class have the same species, each gets its own colour. Eight variants of the painted art, applied as a CSS filter to
     * the companion picture (never to its contact shadow): hue is degrees of hue-rotate, sat a saturation multiplier, tint
     * the colour the 3D model's material takes later. Variant 0 is the art as drawn. The seven others were chosen on a
     * contact sheet of the five stage-3 pictures (docs/design/sparkade/next-look-2026-11-01/evidence/colours/): every
     * rotation that turns the gold accents green or olive (about +35 to +120 degrees) is left out, and saturation lifts
     * the warm ones so neighbours stay apart from across the room. */
    var COLOURS = [
      { id: 0, name: 'Original', hue: 0, sat: 1, tint: '#ebc56c' },
      { id: 1, name: 'Ember', hue: -30, sat: 1.3, tint: '#ffa868' },
      { id: 2, name: 'Rose', hue: -65, sat: 1.1, tint: '#ff9fb0' },
      { id: 3, name: 'Orchid', hue: -100, sat: 1, tint: '#f7a8f0' },
      { id: 4, name: 'Amethyst', hue: -135, sat: 1.1, tint: '#d9a8ff' },
      { id: 5, name: 'Sapphire', hue: -168, sat: 1.1, tint: '#a9b4ff' },
      { id: 6, name: 'Lagoon', hue: 160, sat: 1.2, tint: '#6cc8ff' },
      { id: 7, name: 'Seaglass', hue: 132, sat: 0.95, tint: '#6fd3d6' }
    ];
    function validColour(v) { return typeof v === 'number' && Math.floor(v) === v && v >= 0 && v < COLOURS.length; }
    function colour(v) { return COLOURS[validColour(v) ? v : 0]; }
    /* The CSS filter for a colour number: 'none' for variant 0 and anything that is not a colour. */
    function filterFor(v) { var c = colour(v); return c.id === 0 ? 'none' : 'hue-rotate(' + c.hue + 'deg) saturate(' + c.sat + ')'; }
    /* The colour the next companion of a species gets, given the colours already used by that species in the class: the
     * lowest free number, and once all eight are taken the least used one (the lowest of those). */
    function nextColour(used) {
      var count = COLOURS.map(function () { return 0; });
      (used || []).forEach(function (v) { if (validColour(v)) count[v]++; });
      var best = 0;
      for (var i = 0; i < count.length; i++) { if (!count[i]) return i; if (count[i] < count[best]) best = i; }
      return best;
    }
    /* Every companion's colour in one class: [{id, species, eggAt, colour}] for every pupil of the class with a companion, archived ones included, ->
     * {id: colour}. A stored colour is kept; a companion without one (made before colours) gets nextColour over its
     * species, in order of eggAt (then id), counting the stored ones first. The server stores what this answers when a
     * teacher or the owner reads; until then every read works out the same colours. */
    function assignColours(list) {
      var out = {}, used = {}, missing = [];
      (list || []).forEach(function (c) {
        if (!c || !companion(c.species)) return;
        if (validColour(c.colour)) { out[c.id] = c.colour; (used[c.species] = used[c.species] || []).push(c.colour); } else missing.push(c);
      });
      missing.sort(function (a, b) { var x = iso(a.eggAt), y = iso(b.eggAt); return x < y ? -1 : x > y ? 1 : String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0; });
      missing.forEach(function (c) { var u = used[c.species] = used[c.species] || [], v = nextColour(u); out[c.id] = v; u.push(v); });
      return out;
    }
    /* Every stage visible (section 7): the growth row, six small pictures (the egg, then stages 1 to 5) of one species in
     * one colour, as HTML for My room, the board's egg dialog and the Pupil screen dialog. o: {species, colour, stage (0 the
     * egg, 1 to 5 hatched; -1 a preview with nothing reached), nextMark, growsTonight, tonightStage (as growth() answers
     * them), art(name) -> a picture address already checked by the page}. Reached stages are bright with their names, the
     * ones still to come dimmed with their names, the current one marked; the caption says "Grows tonight" (and the stage
     * it grows into tonight is marked sk-tonight) once the mark is reached, else "Grows at ✦ N" when nextMark is given.
     * The art is the pictures each page already has. */
    function growthHTML(o) {
      o = o || {};
      var kind = companion(o.species); if (!kind) return '';
      var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); };
      var stage = typeof o.stage === 'number' && isFinite(o.stage) ? Math.max(-1, Math.min(5, Math.floor(o.stage))) : -1, preview = stage < 0;
      var f = filterFor(o.colour), names = ['Egg'].concat(kind.stages), next = Number(o.nextMark), items = '';
      // The stage it grows into tonight (growth() gives tonightStage; one stage up when it is missing); 0 when none.
      var ts = Math.floor(Number(o.tonightStage)), tonight = !preview && stage >= 1 && stage < 5 && o.growsTonight === true ? Math.min(5, ts > stage ? ts : stage + 1) : 0;
      names.forEach(function (name, i) {
        var src = typeof o.art === 'function' ? o.art(o.species + '-' + (i || 'egg')) : '', reached = preview || i <= stage, now = !preview && i === stage, soon = tonight > 0 && i === tonight;
        items += '<li class="sk-step ' + (reached ? 'sk-reached' : 'sk-ahead') + (now ? ' sk-now' : '') + (soon ? ' sk-tonight' : '') + '"' + (now ? ' aria-current="step"' : '') + '>' +
          '<span class="sk-pic">' + (src ? '<img src="' + esc(src) + '" alt="" draggable="false" loading="lazy" decoding="async"' + (f === 'none' ? '' : ' style="filter:' + f + '"') + '>' : '') + '</span>' +
          '<span class="sk-name">' + esc(name) + '</span>' + (now ? '<span class="sk-sr"> (now)</span>' : soon ? '<span class="sk-sr"> (grows tonight)</span>' : !reached ? '<span class="sk-sr"> (still to come)</span>' : '') + '</li>';
      });
      var label = kind.name + (validColour(o.colour) && o.colour ? ', colour ' + (o.colour + 1) + ' of ' + COLOURS.length : '') + ': every stage';
      return '<div class="sk-growth" role="group" aria-label="' + esc(label) + '"><ol class="sk-steps">' + items + '</ol>' +
        (tonight ? '<p class="sk-cap">Grows tonight</p>' : isFinite(next) && next > 0 && o.nextMark !== null && o.nextMark !== undefined ? '<p class="sk-cap">Grows at ✦ ' + next + '</p>' : '') + '</div>';
    }
    /* The text kept in the Students tab, and reading it back (null for anything that is not a companion). colour is kept
     * only when it is one of the eight; records made before colours have none and still read. */
    function record(c) {
      var out = { species: String(c.species), state: c.state === 'pet' ? 'pet' : 'egg', eggAt: iso(c.eggAt), hatchedAt: c.state === 'pet' ? iso(c.hatchedAt) : '' };
      if (validColour(c.colour)) out.colour = c.colour;
      return JSON.stringify(out);
    }
    function parse(text) {
      if (typeof text !== 'string' || text.charAt(0) !== '{' || text.length > 200) return null;
      var c; try { c = JSON.parse(text); } catch (ignore) { return null; }
      if (!c || !companion(c.species) || (c.state !== 'egg' && c.state !== 'pet') || !iso(c.eggAt)) return null;
      if (c.state === 'pet' && !iso(c.hatchedAt)) return null;
      var out = { species: String(c.species), state: c.state, eggAt: iso(c.eggAt), hatchedAt: c.state === 'pet' ? iso(c.hatchedAt) : '' };
      if (validColour(c.colour)) out.colour = c.colour;
      return out;
    }
    return { COMPANIONS: COMPANIONS, EGG_MARK: EGG_MARK, MARKS: MARKS, COLOURS: COLOURS, companion: companion, stageFor: stageFor, nextMark: nextMark, growth: growth, record: record, parse: parse, midnightAfter: midnightAfter,
      validColour: validColour, colour: colour, filterFor: filterFor, nextColour: nextColour, assignColours: assignColours, growthHTML: growthHTML };
  })();

  /* ---------- Care from home (pet, water, snack, walk) and the mood it gives ----------
   * The owner's rule: care is free. It never awards or spends Sparkles and never changes a companion's growth; the only
   * thing it changes is when each care last happened, and the mood read from those times. One rule here, so the pupil's
   * page, the teacher's board and the server say the same mood for the same care. Days are Seoul days. */
  var CARE = (function () {
    var ACTIONS = ['pet', 'water', 'snack', 'walk'], FEED = ['water', 'snack'], PLAY = ['pet', 'walk'], SEOUL = 9 * 3600000, DAY = 86400000;
    var MOODS = { great: 'feels great', okay: 'is doing okay', missing: 'is missing you' };
    var LABELS = { pet: 'Pet', water: 'Water', snack: 'Snack', walk: 'Walk' };
    function valid(action) { return ACTIONS.indexOf(String(action || '')) >= 0; }
    function day(ms) { return new Date(Number(ms) + SEOUL).toISOString().slice(0, 10); }
    /* The last care times as ms, 0 for none or junk, never in the future. */
    function times(last, nowMs) {
      var now = Number(nowMs) || Date.now(), out = {};
      ACTIONS.forEach(function (a) { var v = last && last[a], t = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? Date.parse(v) : NaN; out[a] = isFinite(t) && t <= now ? t : 0; });
      return out;
    }
    /* The cares done today (Seoul), in ACTIONS order. */
    function doneToday(last, nowMs) {
      var now = Number(nowMs) || Date.now(), t = times(last, now), today = day(now);
      return ACTIONS.filter(function (a) { return t[a] && day(t[a]) === today; });
    }
    function allToday(last, nowMs) { return doneToday(last, nowMs).length === ACTIONS.length; }
    /* great: fed (water or snack) and played with (pet or walk) today; missing: no care for two days; okay: the rest,
     * including a companion never cared for yet (it does not start out missing anyone). */
    function mood(last, nowMs) {
      var now = Number(nowMs) || Date.now(), done = doneToday(last, now), t = times(last, now), latest = 0;
      ACTIONS.forEach(function (a) { if (t[a] > latest) latest = t[a]; });
      var fed = done.some(function (a) { return FEED.indexOf(a) >= 0; }), played = done.some(function (a) { return PLAY.indexOf(a) >= 0; });
      if (fed && played) return 'great';
      if (latest && now - latest >= 2 * DAY) return 'missing';
      return 'okay';
    }
    function line(m) { return MOODS[m] || MOODS.okay; }
    /* Seconds before this care can be done again (0 when it can be done now). */
    function cooldown(last, action, nowMs, seconds) {
      var now = Number(nowMs) || Date.now(), t = times(last, now)[action] || 0, wait = Math.max(0, Number(seconds) || 0) * 1000;
      if (!t || !wait) return 0;
      return Math.max(0, Math.ceil((t + wait - now) / 1000));
    }
    return { ACTIONS: ACTIONS, FEED: FEED, PLAY: PLAY, MOODS: MOODS, LABELS: LABELS, valid: valid, day: day, times: times, doneToday: doneToday, allToday: allToday, mood: mood, line: line, cooldown: cooldown };
  })();

  return { SPARKADE: SPARKADE, CARE: CARE, islandFor: islandFor, ISLAND_STAGES: ISLAND_STAGES, LEVELS: LEVELS, AFTER_TEN: AFTER_TEN, STAGE_NAMES: STAGE_NAMES, SPECIES: SPECIES, COLOURS: COLOURS, ICONS: ICONS,
    levelFor: levelFor, stageFor: stageFor, totals: totals, goalProgress: goalProgress, creatureParts: creatureParts, validCreature: validCreature,
    creatureFor: creatureFor, speciesName: speciesName, creatureSvg: creatureSvg, jarSvg: jarSvg, JAR_SLOTS: JAR_SLOTS.length, cleanName: cleanName, shortNames: shortNames, byName: byName,
    signed: signed, validIcon: validIcon, defaultBehaviours: defaultBehaviours, isExampleSet: isExampleSet, CURRENCY: CURRENCY, IDEAS: IDEAS, word: word, sparks: sparks };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PointsCore;

