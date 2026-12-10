(function () {
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  var PIECE_COLORS = {
    green:  { fill: '#16a34a', stroke: '#16a34a', txtCls: 'stp-g-val-green' },
    blue:   { fill: '#2563eb', stroke: '#2563eb', txtCls: 'stp-g-val-blue' },
    amber:  { fill: '#d97706', stroke: '#d97706', txtCls: 'stp-g-val-amber' },
    red:    { fill: '#dc2626', stroke: '#dc2626', txtCls: 'stp-g-val-red' },
    purple: { fill: '#9333ea', stroke: '#9333ea', txtCls: 'stp-g-lbl' },
    teal:   { fill: '#0d9488', stroke: '#0d9488', txtCls: 'stp-g-lbl' }
  };

  function zoomBtnHtml() {
    return '<button type="button" class="stp-btn stp-btn-zoom" data-lightbox-toggle aria-expanded="false" aria-label="Zoom in" title="Zoom in">' +
      '<span class="stp-zoom-in">' +
        '<svg class="stp-zoom-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">' +
          '<circle cx="6.8" cy="6.8" r="4.8"/><line x1="10.4" y1="10.4" x2="14.2" y2="14.2"/>' +
          '<line x1="6.8" y1="4.6" x2="6.8" y2="9"/><line x1="4.6" y1="6.8" x2="9" y2="6.8"/>' +
        '</svg>Zoom' +
      '</span>' +
      '<span class="stp-zoom-out">' +
        '<svg class="stp-zoom-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">' +
          '<circle cx="6.8" cy="6.8" r="4.8"/><line x1="10.4" y1="10.4" x2="14.2" y2="14.2"/>' +
          '<line x1="4.6" y1="6.8" x2="9" y2="6.8"/>' +
        '</svg>Zoom out' +
      '</span>' +
    '</button>';
  }

  function deckHeaderHtml(title, sub, slides) {
    var pillsHtml = slides.map(function (s, idx) {
      return '<button type="button" class="stp-pill" data-idx="' + idx + '">' + s.pill + '</button>';
    }).join('');
    var pillCols = slides.length === 5 ? 'stp-pills-5' : (slides.length === 2 ? 'stp-pills-2' : 'stp-pills-4');
    return '<div class="stp-head">' +
        '<div class="stp-head-txt">' +
          '<div class="stp-title">' + title + '</div>' +
          '<div class="stp-sub">' + sub + '</div>' +
        '</div>' +
        '<div class="stp-controls">' +
          '<button type="button" class="stp-btn stp-prev" aria-label="Previous slide">&#9664;</button>' +
          '<button type="button" class="stp-btn stp-next" aria-label="Next slide">&#9654;</button>' +
          zoomBtnHtml() +
        '</div>' +
      '</div>' +
      '<div class="stp-pills ' + pillCols + '" role="tablist">' + pillsHtml + '</div>';
  }

  function wireDeckControls(root, count, renderSlide) {
    var cur = 0;
    var pills = Array.prototype.slice.call(root.querySelectorAll('.stp-pill'));
    root.setAttribute('data-lightbox-widget', 'true');

    var slotSelectors = [
      '.stp-wide-stage',
      '.stp-caption-card',
      '.stp-body',
      '.stp-map-wrap',
      '.stp-map-legend',
      '.stp-side',
      '.stp-story',
      '.stp-chart-hdr',
      '.stp-chart-card'
    ];
    var lastW = -1;
    var lastLb = false;
    var lastLbVh = 0;

    function lockHeights(force) {
      var w = Math.round(root.clientWidth);
      var lb = root.classList.contains('is-lightbox');
      var vh = lb ? window.innerHeight : 0;
      if (!w) return;
      if (!force && w === lastW && lb === lastLb && vh === lastLbVh) return;
      lastW = w;
      lastLb = lb;
      lastLbVh = vh;

      var slots = [];
      slotSelectors.forEach(function (sel) {
        var el = root.querySelector(sel);
        if (el) {
          el.style.minHeight = '';
          slots.push({ el: el, max: 0 });
        }
      });
      if (!slots.length) return;

      for (var i = 0; i < count; i++) {
        renderSlide(i, pills);
        for (var j = 0; j < slots.length; j++) {
          var h = slots[j].el.offsetHeight;
          if (h > slots[j].max) slots[j].max = h;
        }
      }
      renderSlide(cur, pills);
      for (var k = 0; k < slots.length; k++) {
        if (slots[k].max > 0) {
          slots[k].el.style.minHeight = (slots[k].max + 1) + 'px';
        }
      }
    }

    root.querySelector('.stp-prev').addEventListener('click', function () {
      cur = (cur + count - 1) % count;
      renderSlide(cur, pills);
    });
    root.querySelector('.stp-next').addEventListener('click', function () {
      cur = (cur + 1) % count;
      renderSlide(cur, pills);
    });
    pills.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        cur = idx;
        renderSlide(cur, pills);
      });
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        cur = (cur + 1) % count;
        renderSlide(cur, pills);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        cur = (cur + count - 1) % count;
        renderSlide(cur, pills);
      }
    });

    renderSlide(0, pills);
    lockHeights(true);

    root.addEventListener('stp:relayout', function () {
      lockHeights(true);
    });
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(function () {
        lockHeights(false);
      }).observe(root);
    }
    window.addEventListener('resize', function () {
      lockHeights(false);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        lockHeights(true);
      });
    }
  }

  function syncPills(pills, idx) {
    pills.forEach(function (b, i) {
      b.classList.toggle('is-active', i === idx);
    });
  }

  function mountWideDeck(root, title, sub, slides) {
    if (!root) return;
    root.innerHTML = deckHeaderHtml(title, sub, slides) +
      '<div class="stp-caption-card stp-caption-top">' +
        '<div class="stp-slide-title ts-title"></div>' +
        '<p class="stp-p ts-txt"></p>' +
      '</div>' +
      '<div class="stp-wide-stage ts-vis" style="margin-bottom:0"></div>';

    var visEl = root.querySelector('.ts-vis');
    var titleEl = root.querySelector('.ts-title');
    var txtEl = root.querySelector('.ts-txt');

    wireDeckControls(root, slides.length, function (idx, pills) {
      syncPills(pills, idx);
      var s = slides[idx];
      titleEl.textContent = s.title;
      txtEl.textContent = s.txt;
      visEl.innerHTML = s.html;
    });
  }

  function splitCard(vb, inner) {
    return '<div class="stp-split-card"><svg viewBox="' + vb + '" class="stp-map-svg" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg></div>';
  }

  function cellKey(r, c) { return r + ',' + c; }

  function blockedCellSvg(x, y, s) {
    var n = s >= 45 ? 4 : 3;
    var lines = [];
    for (var k = 1; k < 2 * n; k++) {
      var off = (k * s) / n;
      var x1 = off <= s ? x : x + (off - s);
      var y1 = off <= s ? y + off : y + s;
      var x2 = off <= s ? x + off : x + s;
      var y2 = off <= s ? y : y + (off - s);
      lines.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>');
    }
    return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + s + '" height="' + s + '" fill="var(--stp-blocked-bg, #cfd8e3)" stroke="none"/>' +
      '<g stroke="var(--stp-blocked-hatch, #64748b)" stroke-width="1.3" stroke-opacity="var(--stp-blocked-hatch-op, 0.52)">' + lines.join('') + '</g>' +
      '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + s + '" height="' + s + '" fill="none" stroke="var(--stp-blocked-border, #94a3b8)" stroke-width="1"/>';
  }

  function piecePerimeterSvg(cells, ox, oy, s, stroke, width, dash, extraCls) {
    var map = {};
    cells.forEach(function (pt) { map[cellKey(pt[0], pt[1])] = true; });
    var out = [];
    var dashAttr = dash ? ' stroke-dasharray="' + dash + '"' : '';
    var clsAttr = extraCls ? ' class="' + extraCls + '"' : '';
    cells.forEach(function (pt) {
      var r = pt[0], c = pt[1];
      var x0 = ox + c * s, y0 = oy + r * s, x1 = x0 + s, y1 = y0 + s;
      if (!map[cellKey(r - 1, c)]) out.push('<line x1="' + x0.toFixed(1) + '" y1="' + y0.toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + y0.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"' + dashAttr + clsAttr + '/>');
      if (!map[cellKey(r + 1, c)]) out.push('<line x1="' + x0.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"' + dashAttr + clsAttr + '/>');
      if (!map[cellKey(r, c - 1)]) out.push('<line x1="' + x0.toFixed(1) + '" y1="' + y0.toFixed(1) + '" x2="' + x0.toFixed(1) + '" y2="' + y1.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"' + dashAttr + clsAttr + '/>');
      if (!map[cellKey(r, c + 1)]) out.push('<line x1="' + x1.toFixed(1) + '" y1="' + y0.toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"' + dashAttr + clsAttr + '/>');
    });
    return out.join('');
  }

  function miniPieceSvg(cells, ox, oy, cs, color) {
    var col = PIECE_COLORS[color] || PIECE_COLORS.blue;
    var out = [];
    cells.forEach(function (pt) {
      var x = ox + pt[1] * cs, y = oy + pt[0] * cs;
      out.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + cs + '" height="' + cs + '" rx="2" fill="' + col.fill + '" fill-opacity="0.28" stroke="' + col.stroke + '" stroke-width="1.2"/>');
    });
    return out.join('');
  }

  // Board renderer inside split cards (viewBox 0 0 326 226)
  function renderGridBoard(opts) {
    var w = opts.w, h = opts.h, s = opts.s || 34;
    var ox = opts.ox !== undefined ? opts.ox : (326 - w * s) / 2;
    var oy = opts.oy !== undefined ? opts.oy : 46;
    var cutMap = {}, blkMap = {};
    (opts.cutouts || []).forEach(function (pt) { cutMap[cellKey(pt[0], pt[1])] = true; });
    (opts.blockers || []).forEach(function (pt) { blkMap[cellKey(pt[0], pt[1])] = true; });

    var out = [];
    if (opts.hdr) {
      out.push('<text x="163" y="18" class="stp-g-hdr" text-anchor="middle">' + opts.hdr + '</text>');
    }
    if (opts.sub) {
      out.push('<text x="163" y="34" class="stp-g-muted" text-anchor="middle">' + opts.sub + '</text>');
    }

    for (var r = 0; r < h; r++) {
      for (var c = 0; c < w; c++) {
        var x = ox + c * s, y = oy + r * s;
        var k = cellKey(r, c);
        if (cutMap[k] || blkMap[k]) {
          out.push(blockedCellSvg(x, y, s));
        } else {
          out.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + s + '" height="' + s + '" fill="var(--stp-cell-open, #ffffff)" stroke="var(--stp-border, #dbe3ee)" stroke-width="1"/>');
        }
      }
    }

    (opts.highlights || []).forEach(function (hl) {
      var col = PIECE_COLORS[hl.color] || PIECE_COLORS.blue;
      var styleAttr = hl.delay ? ' style="animation: stpPopIn 0.35s ease-out ' + hl.delay + 's backwards"' : '';
      var clsAttr = hl.pulse ? ' class="stp-sever-line"' : (hl.pop ? ' class="stp-pop"' : '');
      var op = hl.opacity !== undefined ? hl.opacity : 0.24;
      hl.cells.forEach(function (pt) {
        var x = ox + pt[1] * s, y = oy + pt[0] * s;
        out.push('<rect x="' + (x + 0.8).toFixed(1) + '" y="' + (y + 0.8).toFixed(1) + '" width="' + (s - 1.6).toFixed(1) + '" height="' + (s - 1.6).toFixed(1) + '" fill="' + col.fill + '" fill-opacity="' + op + '" stroke="' + col.stroke + '" stroke-width="' + (hl.strokeW || 1.3) + '"' + clsAttr + styleAttr + '/>');
      });
      if (hl.outline) {
        out.push(piecePerimeterSvg(hl.cells, ox, oy, s, col.stroke, hl.outlineW || 2.1, hl.dash || '', hl.pulse ? 'stp-sever-line' : ''));
      }
    });

    (opts.pieces || []).forEach(function (pc) {
      var col = PIECE_COLORS[pc.color] || PIECE_COLORS.blue;
      var op = pc.ghost ? 0.14 : (pc.opacity !== undefined ? pc.opacity : 0.24);
      var styleAttr = pc.delay ? ' style="animation: stpPopIn 0.38s ease-out ' + pc.delay + 's backwards"' : '';
      var gOpen = '<g' + (pc.pop && !pc.delay ? ' class="stp-pop"' : '') + styleAttr + '>';
      out.push(gOpen);
      pc.cells.forEach(function (pt) {
        var x = ox + pt[1] * s, y = oy + pt[0] * s;
        out.push('<rect x="' + (x + 0.6).toFixed(1) + '" y="' + (y + 0.6).toFixed(1) + '" width="' + (s - 1.2).toFixed(1) + '" height="' + (s - 1.2).toFixed(1) + '" fill="' + col.fill + '" fill-opacity="' + op + '" stroke="' + col.stroke + '" stroke-opacity="0.35" stroke-width="0.9"/>');
      });
      var dash = pc.ghost ? '4 2.5' : (pc.lift ? '4 2.5' : '');
      var strokeW = (pc.ghost || pc.lift) ? 2.3 : 2.1;
      out.push(piecePerimeterSvg(pc.cells, ox, oy, s, col.stroke, strokeW, dash, (pc.pulse ? 'stp-sever-line' : '')));
      if (pc.label && pc.labelAt) {
        var lx = ox + (pc.labelAt[1] + 0.5) * s;
        var ly = oy + (pc.labelAt[0] + 0.5) * s + 3.5;
        out.push('<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" class="' + col.txtCls + '" style="font-family:' + MONO + ';font-size:10px" text-anchor="middle">' + pc.label + '</text>');
      }
      out.push('</g>');
    });

    (opts.cellLabels || []).forEach(function (lb) {
      var x = ox + (lb.c + 0.5) * s;
      var y = oy + (lb.r + 0.5) * s + (lb.dy !== undefined ? lb.dy : 3.5);
      var cls = lb.cls || 'stp-g-muted';
      var fs = lb.fs || 9.5;
      var styleAttr = 'font-family:' + MONO + ';font-size:' + fs + 'px' + (lb.delay ? ';animation:stpPopIn 0.35s ease-out ' + lb.delay + 's backwards' : '');
      out.push('<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + cls + '" style="' + styleAttr + '" text-anchor="middle">' + lb.txt + '</text>');
    });

    return out.join('');
  }

  // Exact placement generator so cell candidate counts across slides are 100% consistent
  function normShape(cells) {
    var mr = 99, mc = 99;
    cells.forEach(function (p) { if (p[0] < mr) mr = p[0]; if (p[1] < mc) mc = p[1]; });
    return cells.map(function (p) { return [p[0] - mr, p[1] - mc]; }).sort(function (a, b) {
      return a[0] - b[0] || a[1] - b[1];
    });
  }

  function uniqueOrients(base) {
    var seen = {}, out = [], cur = normShape(base);
    for (var f = 0; f < 2; f++) {
      for (var rot = 0; rot < 4; rot++) {
        var k = cur.map(function (p) { return p[0] + ',' + p[1]; }).join(';');
        if (!seen[k]) { seen[k] = true; out.push(cur); }
        cur = normShape(cur.map(function (p) { return [p[1], -p[0]]; }));
      }
      cur = normShape(base.map(function (p) { return [p[0], -p[1]]; }));
    }
    return out;
  }

  var F5_CUT = [[0,0],[0,4],[4,0],[4,4]];
  var F5_BLK = [[2,2]];
  var P_T4   = [[0,1],[0,2],[0,3],[1,2]];
  var P_L4_1 = [[1,0],[1,1],[2,0],[3,0]];
  var P_P5   = [[1,3],[1,4],[2,3],[2,4],[3,4]];
  var P_L4_2 = [[2,1],[3,1],[4,1],[4,2]];
  var P_L3   = [[3,2],[3,3],[4,3]];

  // =========================================================================
  // DECK 1: Open-Square Exact Cover in 64 Bits (#tessera-deck-csp)
  // =========================================================================
  function mountCspDeck(root) {
    if (!root) return;

    var blocked = {};
    F5_CUT.concat(F5_BLK).forEach(function (p) { blocked[cellKey(p[0], p[1])] = true; });
    var trayShapes = [
      { id: 'T4',   cells: [[0,0],[0,1],[0,2],[1,1]] },
      { id: 'L4_1', cells: [[0,0],[1,0],[2,0],[0,1]] },
      { id: 'L4_2', cells: [[0,0],[1,0],[2,0],[0,1]] },
      { id: 'P5',   cells: [[0,0],[0,1],[1,0],[1,1],[2,1]] },
      { id: 'L3',   cells: [[0,0],[0,1],[1,1]] }
    ];

    var allPlacements = [];
    trayShapes.forEach(function (piece) {
      uniqueOrients(piece.cells).forEach(function (ori) {
        for (var r = 0; r < 5; r++) {
          for (var c = 0; c < 5; c++) {
            var ok = true, placed = [];
            for (var i = 0; i < ori.length; i++) {
              var nr = r + ori[i][0], nc = c + ori[i][1];
              if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5 || blocked[cellKey(nr, nc)]) { ok = false; break; }
              placed.push([nr, nc]);
            }
            if (ok) allPlacements.push({ id: piece.id, cells: placed });
          }
        }
      });
    });

    var t4Cover = {};
    P_T4.forEach(function (p) { t4Cover[cellKey(p[0], p[1])] = true; });

    function countGrid(afterT4) {
      var counts = [];
      for (var r = 0; r < 5; r++) { counts[r] = [0, 0, 0, 0, 0]; }
      allPlacements.forEach(function (pl) {
        if (afterT4) {
          if (pl.id === 'T4') return;
          for (var j = 0; j < pl.cells.length; j++) {
            if (t4Cover[cellKey(pl.cells[j][0], pl.cells[j][1])]) return;
          }
        }
        pl.cells.forEach(function (pt) { counts[pt[0]][pt[1]]++; });
      });
      return counts;
    }

    var initCounts = countGrid(false);
    var afterCounts = countGrid(true);
    var open11Before = initCounts[1][1];
    var open11After = afterCounts[1][1];
    var corner01 = initCounts[0][1];

    // Slide 1: Candidate counts per open square + 5-piece tray
    var s1Labels = [];
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 5; c++) {
        if (blocked[cellKey(r, c)]) continue;
        var isPick = (r === 0 && c === 1);
        var isWide = (r === 1 && c === 1);
        s1Labels.push({
          r: r, c: c, txt: String(initCounts[r][c]),
          cls: isPick ? 'stp-g-val-blue' : (isWide ? 'stp-g-val-amber' : 'stp-g-muted'),
          fs: isPick ? 10.5 : 9.2
        });
      }
    }
    var s1 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 5, h: 5, s: 33, oy: 48, cutouts: F5_CUT, blockers: F5_BLK,
        hdr: '5x5 board (options per square)',
        sub: 'Blue = corner (0,1) · Amber = interior (1,1)',
        highlights: [
          { cells: [[0,1]], color: 'blue', opacity: 0.25, outline: true },
          { cells: [[1,1]], color: 'amber', opacity: 0.16, strokeW: 1.2 }
        ],
        cellLabels: s1Labels
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">Square-first vs. piece-first</text>' +
        '<text x="14" y="34" class="stp-g-muted">Every piece still has 24-40 placements across the grid</text>' +
        '<rect x="14" y="46" width="298" height="62" rx="7" fill="#2563eb" fill-opacity="0.10" stroke="#2563eb" stroke-width="1.4"/>' +
        '<text x="26" y="66" class="stp-g-val-blue">Why corner (0,1) goes first</text>' +
        '<text x="26" y="83" class="stp-g-txt">Corner (0,1) has ' + corner01 + ' options vs. ' + open11Before + ' at (1,1), so</text>' +
        '<text x="26" y="98" class="stp-g-txt">dead ends near blocked edges surface early.</text>' +
        '<rect x="14" y="118" width="298" height="94" rx="7" class="stp-g-sub"/>' +
        '<text x="26" y="136" class="stp-g-lbl">5-piece tray (20 squares total, rotated &amp; flipped):</text>' +
        miniPieceSvg([[0,0],[0,1],[0,2],[1,1]], 26, 150, 12, 'green') +
        '<text x="44" y="198" class="stp-g-val-green" style="font-family:' + MONO + '" text-anchor="middle">T4</text>' +
        miniPieceSvg([[0,0],[0,1],[0,2],[1,0]], 84, 150, 12, 'blue') +
        '<text x="102" y="198" class="stp-g-val-blue" style="font-family:' + MONO + '" text-anchor="middle">L4#1</text>' +
        miniPieceSvg([[0,0],[0,1],[0,2],[1,0]], 142, 150, 12, 'purple') +
        '<text x="160" y="198" class="stp-g-lbl" style="font-family:' + MONO + '" text-anchor="middle">L4#2</text>' +
        miniPieceSvg([[0,0],[0,1],[1,0],[1,1],[1,2]], 200, 150, 12, 'amber') +
        '<text x="218" y="198" class="stp-g-val-amber" style="font-family:' + MONO + '" text-anchor="middle">P5</text>' +
        miniPieceSvg([[0,0],[0,1],[1,1]], 264, 150, 12, 'teal') +
        '<text x="276" y="198" class="stp-g-lbl" style="font-family:' + MONO + '" text-anchor="middle">L3</text>'
      ) +
    '</div>';

    // Slide 2: Place T4 -> lock all 4 covered squares to 1 option
    var s2 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 5, h: 5, s: 33, oy: 48, cutouts: F5_CUT, blockers: F5_BLK,
        hdr: 'T4 placed on (0,1)',
        sub: 'Green = 4 squares covered by T4',
        pieces: [{ cells: P_T4, color: 'green', pop: true }],
        cellLabels: [
          { r: 0, c: 1, txt: '1', cls: 'stp-g-val-green', fs: 10.5 },
          { r: 0, c: 2, txt: '1', cls: 'stp-g-val-green', fs: 10.5, delay: 0.16 },
          { r: 0, c: 3, txt: '1', cls: 'stp-g-val-green', fs: 10.5, delay: 0.30 },
          { r: 1, c: 2, txt: '1', cls: 'stp-g-val-green', fs: 10.5, delay: 0.44 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">Before -&gt; after on covered cells</text>' +
        '<text x="14" y="34" class="stp-g-muted">All competing placements on these cells drop out</text>' +
        '<rect x="14" y="48" width="298" height="92" rx="7" fill="#16a34a" fill-opacity="0.10" stroke="#16a34a" stroke-width="1.4"/>' +
        '<text x="26" y="70" class="stp-g-val-green" style="font-family:' + MONO + '">(0,1): ' + initCounts[0][1] + ' -&gt; 1   chosen</text>' +
        '<text x="26" y="88" class="stp-g-txt" style="font-family:' + MONO + '">(0,2): ' + initCounts[0][2] + ' -&gt; 1   sibling cell</text>' +
        '<text x="26" y="106" class="stp-g-txt" style="font-family:' + MONO + '">(0,3): ' + initCounts[0][3] + ' -&gt; 1   sibling cell</text>' +
        '<text x="26" y="124" class="stp-g-txt" style="font-family:' + MONO + '">(1,2): ' + initCounts[1][2] + ' -&gt; 1   sibling cell</text>' +
        '<rect x="14" y="152" width="298" height="58" rx="7" class="stp-g-sub"/>' +
        '<text x="26" y="172" class="stp-g-lbl">Automatic chain reaction</text>' +
        '<text x="26" y="190" class="stp-g-txt">If pruning later leaves any other square with</text>' +
        '<text x="26" y="203" class="stp-g-txt">just 1 legal option, it locks in the same way.</text>'
      ) +
    '</div>';

    // Slide 3: Bitmask conflict pruning across remaining open squares
    var s3Labels = [];
    for (var r3 = 0; r3 < 5; r3++) {
      for (var c3 = 0; c3 < 5; c3++) {
        if (blocked[cellKey(r3, c3)] || t4Cover[cellKey(r3, c3)]) continue;
        var isFocus = (r3 === 1 && c3 === 1);
        s3Labels.push({
          r: r3, c: c3, txt: String(afterCounts[r3][c3]),
          cls: isFocus ? 'stp-g-val-amber' : 'stp-g-muted',
          fs: isFocus ? 10.5 : 9.2
        });
      }
    }
    var s3 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 5, h: 5, s: 33, oy: 48, cutouts: F5_CUT, blockers: F5_BLK,
        hdr: 'Remaining options after T4',
        sub: 'Amber = neighbor square (1,1)',
        pieces: [{ cells: P_T4, color: 'green', label: 'T4', labelAt: [0, 2] }],
        highlights: [
          { cells: [[1,1]], color: 'amber', opacity: 0.28, outline: true, pop: true }
        ],
        cellLabels: s3Labels
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">Two pruning rules in one pass</text>' +
        '<text x="14" y="34" class="stp-g-muted">Applied to every uncovered square outside T4</text>' +
        '<rect x="14" y="48" width="298" height="74" rx="7" fill="#d97706" fill-opacity="0.11" stroke="#d97706" stroke-width="1.4"/>' +
        '<text x="26" y="68" class="stp-g-val-amber">Overlap &amp; reuse: (1,1) drops ' + open11Before + ' -&gt; ' + open11After + '</text>' +
        '<text x="26" y="86" class="stp-g-txt">' + (open11Before - open11After) + ' candidates either reuse T4 or land on one</text>' +
        '<text x="26" y="102" class="stp-g-txt">of T4\'s four occupied squares.</text>' +
        '<rect x="14" y="134" width="298" height="76" rx="7" fill="#9333ea" fill-opacity="0.10" stroke="#9333ea" stroke-width="1.4"/>' +
        '<text x="26" y="154" class="stp-g-lbl">Duplicate-shape order (L4 #1 vs. L4 #2)</text>' +
        '<text x="26" y="172" class="stp-g-txt">Identical shapes keep a fixed board order</text>' +
        '<text x="26" y="188" class="stp-g-txt">(L4 #1 before L4 #2), skipping swapped copies.</text>'
      ) +
    '</div>';

    // Slide 4: Stranded piece check & finished cover
    var s4 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 5, h: 5, s: 33, oy: 48, cutouts: F5_CUT, blockers: F5_BLK,
        hdr: 'Completed 5-piece packing',
        sub: 'All 20 open squares covered with zero gaps',
        pieces: [
          { cells: P_T4,   color: 'green',  label: 'T4',   labelAt: [0, 2] },
          { cells: P_L4_1, color: 'blue',   label: 'L4#1', labelAt: [2, 0], delay: 0.15 },
          { cells: P_P5,   color: 'amber',  label: 'P5',   labelAt: [2, 3], delay: 0.30 },
          { cells: P_L4_2, color: 'purple', label: 'L4#2', labelAt: [3, 1], delay: 0.45 },
          { cells: P_L3,   color: 'teal',   label: 'L3',   labelAt: [3, 3], delay: 0.60 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">Two final safeguards</text>' +
        '<text x="14" y="34" class="stp-g-muted">Checked after overlap pruning on every step</text>' +
        '<rect x="14" y="48" width="298" height="72" rx="7" fill="#16a34a" fill-opacity="0.10" stroke="#16a34a" stroke-width="1.4"/>' +
        '<text x="26" y="68" class="stp-g-val-green">Example: stranded P5</text>' +
        '<text x="26" y="86" class="stp-g-txt">Even if every open square still fits L3 or L4,</text>' +
        '<text x="26" y="102" class="stp-g-txt">P5 hitting 0 legal spots forces a backtrack now.</text>' +
        '<rect x="14" y="132" width="298" height="78" rx="7" class="stp-g-sub"/>' +
        '<text x="26" y="152" class="stp-g-lbl">Live hints on partial boards</text>' +
        '<text x="26" y="170" class="stp-g-txt">Squares you already placed stay fixed up front,</text>' +
        '<text x="26" y="186" class="stp-g-txt">and identical-shape ordering turns off so your</text>' +
        '<text x="26" y="200" class="stp-g-txt">order never causes a false conflict.</text>'
      ) +
    '</div>';

    mountWideDeck(
      root,
      'Picking open squares instead of pieces',
      'How choosing one placement on a tight corner locks its squares and prunes conflicts',
      [
        {
          pill: '1. Tight corner',
          title: '1. Count legal placements per open square',
          txt: 'Instead of asking where each piece can go, the solver counts how many legal placements cover each open square. Tight corners have far fewer options than the interior, so fewest-options search targets them first.',
          html: s1
        },
        {
          pill: '2. Lock piece',
          title: '2. Placing T4 locks its other three squares',
          txt: 'Once the solver picks T4 for corner (0,1), the other three squares under it cannot pick a different piece - their options collapse to that same placement right away.',
          html: s2
        },
        {
          pill: '3. Prune overlaps',
          title: '3. Clear conflicting placements across the rest of the board',
          txt: 'Every other open square immediately drops any placement that reuses T4 or overlaps its four squares, using precomputed bitmasks.',
          html: s3
        },
        {
          pill: '4. Stranded pieces',
          title: '4. Verify that every unplaced piece still has a spot',
          txt: 'Tracking options per square has one blind spot: every empty square can still look fine while a large unplaced piece has nowhere left to fit. A quick piece scan catches that before search goes deeper.',
          html: s4
        }
      ]
    );
  }

  // =========================================================================
  // DECK 2: Bitboard Flood Fill & Subset-Sum Dead Pockets (#tessera-deck-pocket)
  // =========================================================================
  function mountPocketDeck(root) {
    if (!root) return;

    var F6_CUT = [[0,0],[0,5],[1,5],[4,5],[5,0],[5,4],[5,5]];
    var F6_BLK = [[1,2],[3,3]];
    var G6_L4  = [[2,2],[3,0],[3,1],[3,2]];
    var G6_P5  = [[0,3],[0,4],[1,3],[1,4],[2,3]];
    var POCKET = [[0,1],[0,2],[1,0],[1,1],[2,0],[2,1]];

    function bitStripRow(y, label, mask, failBit, delay) {
      var out = [];
      var styleAttr = delay ? ' style="animation:stpPopIn 0.35s ease-out ' + delay + 's backwards"' : '';
      out.push('<g' + styleAttr + '>');
      out.push('<text x="12" y="' + (y + 12.5) + '" class="stp-g-lbl" style="font-family:' + MONO + ';font-size:8.6px">' + label + '</text>');
      var bx0 = 56, bw = 12.6, gap = 1.4;
      for (var b = 0; b <= 18; b++) {
        var bx = bx0 + b * (bw + gap);
        var on = (mask & (1 << b)) !== 0;
        var isFail = (b === failBit);
        var fill = isFail ? '#dc2626' : (on ? '#16a34a' : 'var(--stp-sub)');
        var op = isFail ? '0.26' : (on ? '0.24' : '0.9');
        var stroke = isFail ? '#dc2626' : (on ? '#16a34a' : 'var(--stp-border)');
        var cls = isFail ? 'stp-g-val-red' : (on ? 'stp-g-val-green' : 'stp-g-txt');
        out.push('<rect x="' + bx.toFixed(1) + '" y="' + y + '" width="' + bw.toFixed(1) + '" height="17" rx="2.5" fill="' + fill + '" fill-opacity="' + op + '" stroke="' + stroke + '" stroke-width="' + (isFail ? '1.6' : '1.1') + '"/>');
        out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (y + 11.8).toFixed(1) + '" class="' + cls + '" style="font-family:' + MONO + ';font-size:7.6px" text-anchor="middle">' + b + '</text>');
      }
      out.push('</g>');
      return out.join('');
    }

    // Slide 1: Split 6x6 board and remaining tray [4, 4, 5, 5]
    var p1 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 6, h: 6, s: 28, oy: 46, cutouts: F6_CUT, blockers: F6_BLK,
        hdr: '6x6 board split into 6 + 12',
        sub: 'Amber = isolated 6-square pocket',
        pieces: [
          { cells: G6_L4, color: 'blue', label: 'L4', labelAt: [3, 1] },
          { cells: G6_P5, color: 'purple', label: 'P5', labelAt: [1, 3] }
        ],
        highlights: [
          { cells: POCKET, color: 'amber', opacity: 0.16, outline: true, dash: '3.5 2.5' }
        ],
        cellLabels: [
          { r: 1, c: 1, txt: '6sq', cls: 'stp-g-val-amber', fs: 9.8 },
          { r: 4, c: 2, txt: '12sq', cls: 'stp-g-muted', fs: 9.2 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">Why 6 squares cannot be filled</text>' +
        '<text x="14" y="34" class="stp-g-muted">18 open squares left across two regions</text>' +
        '<rect x="14" y="46" width="298" height="58" rx="7" fill="#d97706" fill-opacity="0.11" stroke="#d97706" stroke-width="1.3"/>' +
        '<text x="26" y="66" class="stp-g-val-amber">No combination of {4, 4, 5, 5} sums to 6</text>' +
        '<text x="26" y="84" class="stp-g-txt">One piece leaves 1-2 squares empty; two pieces</text>' +
        '<text x="26" y="98" class="stp-g-txt">need at least 8 squares.</text>' +
        '<rect x="14" y="114" width="298" height="98" rx="7" class="stp-g-sub"/>' +
        '<text x="26" y="132" class="stp-g-lbl">Remaining unplaced pieces (4, 4, 5, 5 = 18 sq):</text>' +
        miniPieceSvg([[0,0],[0,1],[0,2],[1,1]], 28, 146, 13, 'green') +
        '<text x="47" y="198" class="stp-g-val-green" style="font-family:' + MONO + '" text-anchor="middle">4 sq</text>' +
        miniPieceSvg([[0,1],[0,2],[1,0],[1,1]], 96, 146, 13, 'teal') +
        '<text x="115" y="198" class="stp-g-lbl" style="font-family:' + MONO + '" text-anchor="middle">4 sq</text>' +
        miniPieceSvg([[0,0],[0,2],[1,0],[1,1],[1,2]], 168, 146, 13, 'purple') +
        '<text x="187" y="198" class="stp-g-lbl" style="font-family:' + MONO + '" text-anchor="middle">5 sq</text>' +
        miniPieceSvg([[0,1],[1,0],[1,1],[1,2],[2,1]], 240, 140, 13, 'blue') +
        '<text x="260" y="198" class="stp-g-val-blue" style="font-family:' + MONO + '" text-anchor="middle">5 sq</text>'
      ) +
    '</div>';

    // Slide 2: Bit-shift flood fill
    var p2 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 6, h: 6, s: 28, oy: 46, cutouts: F6_CUT, blockers: F6_BLK,
        hdr: 'Flood-fill rounds (0 -&gt; 3)',
        sub: 'Green = squares reached in each shift round',
        pieces: [
          { cells: G6_L4, color: 'blue', opacity: 0.16, label: 'L4', labelAt: [3, 1] },
          { cells: G6_P5, color: 'purple', opacity: 0.16, label: 'P5', labelAt: [1, 3] }
        ],
        highlights: [
          { cells: [[0,1]], color: 'green', opacity: 0.36, delay: 0.05 },
          { cells: [[0,2],[1,1]], color: 'green', opacity: 0.28, delay: 0.35 },
          { cells: [[1,0],[2,1]], color: 'green', opacity: 0.22, delay: 0.65 },
          { cells: [[2,0]], color: 'green', opacity: 0.16, delay: 0.95 }
        ],
        cellLabels: [
          { r: 0, c: 1, txt: '0', cls: 'stp-g-val-green', fs: 10, delay: 0.05 },
          { r: 0, c: 2, txt: '1', cls: 'stp-g-val-green', fs: 10, delay: 0.35 },
          { r: 1, c: 1, txt: '1', cls: 'stp-g-val-green', fs: 10, delay: 0.35 },
          { r: 1, c: 0, txt: '2', cls: 'stp-g-val-green', fs: 10, delay: 0.65 },
          { r: 2, c: 1, txt: '2', cls: 'stp-g-val-green', fs: 10, delay: 0.65 },
          { r: 2, c: 0, txt: '3', cls: 'stp-g-val-green', fs: 10, delay: 0.95 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">How bit-shift expansion works</text>' +
        '<text x="14" y="34" class="stp-g-muted">Repeat until a round adds no new squares</text>' +
        '<rect x="14" y="44" width="298" height="52" rx="7" fill="#16a34a" fill-opacity="0.10" stroke="#16a34a" stroke-width="1.3"/>' +
        '<text x="24" y="61" class="stp-g-val-green">1. Shift the current region by ±1 and ±6</text>' +
        '<text x="24" y="76" class="stp-g-txt">±1 steps left/right (masked so rows never wrap);</text>' +
        '<text x="24" y="89" class="stp-g-txt">±6 steps up/down on this 6-wide board.</text>' +
        '<rect x="14" y="102" width="298" height="52" rx="7" fill="#2563eb" fill-opacity="0.10" stroke="#2563eb" stroke-width="1.3"/>' +
        '<text x="24" y="119" class="stp-g-val-blue">2. Intersect with empty squares (next &amp; open)</text>' +
        '<text x="24" y="134" class="stp-g-txt">Clips out blocked cells and placed pieces (L4, P5)</text>' +
        '<text x="24" y="147" class="stp-g-txt">so the wave stays strictly inside this pocket.</text>' +
        '<rect x="14" y="160" width="298" height="54" rx="7" class="stp-g-sub"/>' +
        '<text x="24" y="177" class="stp-g-lbl">3. Count bits once it stops growing</text>' +
        '<text x="24" y="193" class="stp-g-val-green" style="font-family:' + MONO + ';font-size:8.7px">0: 1sq -&gt; 1: 3sq -&gt; 2: 5sq -&gt; 3: 6sq (done)</text>' +
        '<text x="24" y="207" class="stp-g-muted">6 bits set -&gt; pocket size is 6 squares.</text>'
      ) +
    '</div>';

    // Slide 3: Building reach |= reach << a step by step
    var r0 = 1;
    var r1 = r0 | (r0 << 4);
    var r2 = r1 | (r1 << 4);
    var r3 = r2 | (r2 << 5);
    var r4 = r3 | (r3 << 5);
    var p3 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 6, h: 6, s: 28, oy: 46, cutouts: F6_CUT, blockers: F6_BLK,
        hdr: 'Target pocket: 6 squares',
        sub: 'Bit 6 must be lit in reach to survive',
        pieces: [
          { cells: G6_L4, color: 'blue', opacity: 0.16 },
          { cells: G6_P5, color: 'purple', opacity: 0.16 }
        ],
        highlights: [
          { cells: POCKET, color: 'amber', opacity: 0.24, outline: true }
        ],
        cellLabels: [
          { r: 1, c: 1, txt: '6sq', cls: 'stp-g-val-amber', fs: 9.8 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="12" y="18" class="stp-g-hdr">Building reach across bits 0..18</text>' +
        '<text x="12" y="34" class="stp-g-muted">Green = reachable · 1..3, 6, 7, 11, 12 stay 0</text>' +
        '<rect x="12" y="44" width="302" height="28" rx="5" class="stp-g-sub"/>' +
        '<text x="163" y="62" class="stp-g-val-green" style="font-family:' + MONO + ';font-size:9px" text-anchor="middle">reach = 1;  for a in [4,4,5,5]: reach |= reach &lt;&lt; a</text>' +
        bitStripRow(82,  'start', r0, -1, 0.05) +
        bitStripRow(108, '+ 4',   r1, -1, 0.25) +
        bitStripRow(134, '+ 4',   r2, -1, 0.45) +
        bitStripRow(160, '+ 5',   r3, -1, 0.65) +
        bitStripRow(186, '+ 5',   r4, -1, 0.85)
      ) +
    '</div>';

    // Slide 4: Bit 6 == 0 -> immediate prune
    var p4 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 6, h: 6, s: 28, oy: 46, cutouts: F6_CUT, blockers: F6_BLK,
        hdr: 'Pocket flagged as impossible',
        sub: 'Red = 6-square dead pocket',
        pieces: [
          { cells: G6_L4, color: 'blue', label: 'L4', labelAt: [3, 1] },
          { cells: G6_P5, color: 'purple', label: 'P5', labelAt: [1, 3] }
        ],
        highlights: [
          { cells: POCKET, color: 'red', opacity: 0.28, outline: true, dash: '4 2.5' }
        ],
        cellLabels: [
          { r: 1, c: 1, txt: 'DEAD', cls: 'stp-g-val-red', fs: 8.8 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="12" y="18" class="stp-g-hdr">Testing bit 6</text>' +
        '<text x="12" y="34" class="stp-g-muted">Constant-time check per connected pocket</text>' +
        '<rect x="14" y="48" width="298" height="60" rx="7" fill="#dc2626" fill-opacity="0.12" stroke="#dc2626" stroke-width="1.5"/>' +
        '<text x="163" y="71" class="stp-g-val-red" style="font-family:' + MONO + ';font-size:10.5px" text-anchor="middle">(reach &amp; (1 &lt;&lt; 6)) == 0</text>' +
        '<text x="163" y="92" class="stp-g-txt" text-anchor="middle">Unreachable area -&gt; undo move</text>' +
        bitStripRow(124, 'reach', r4, 6, 0) +
        '<rect x="14" y="156" width="298" height="52" rx="7" class="stp-g-sub"/>' +
        '<text x="163" y="176" class="stp-g-lbl" text-anchor="middle">Catches every impossible multi-piece size</text>' +
        '<text x="163" y="194" class="stp-g-muted" text-anchor="middle">1, 2, 3, 6, 7, 11, and 12 all fail the same test</text>'
      ) +
    '</div>';

    mountWideDeck(
      root,
      'Bit-shift flood fill and reachable-area pocket pruning',
      'Three shift rounds and a 64-bit sum mask catching an unfillable 6-square pocket',
      [
        {
          pill: '1. Split board',
          title: '1. Two placements wall off a 6-square pocket',
          txt: 'A minimum-size check only catches holes smaller than your smallest piece. Here the pocket is bigger than every remaining piece, yet still impossible to fill.',
          html: p1
        },
        {
          pill: '2. Flood fill',
          title: '2. Measure the pocket with a bit-shift flood fill',
          txt: 'With the 6x6 grid packed row by row into one 64-bit integer, the solver expands a single empty square across the whole pocket in a few bit operations - no queue or visited array needed.',
          html: p2
        },
        {
          pill: '3. Area sums',
          title: '3. Compute every reachable area sum in one mask',
          txt: 'Each unplaced piece shifts every reachable sum upward by its size and ORs it back in, lighting up every total area that any combination of the leftover pieces can form.',
          html: p3
        },
        {
          pill: '4. Prune trap',
          title: '4. One bit check cuts off the dead branch',
          txt: 'Because bit 6 is 0 in reach, the solver backtracks immediately without trying a single placement inside the trapped pocket.',
          html: p4
        }
      ]
    );
  }

  // =========================================================================
  // DECK 3: Shape Dead Ends and Forced Moves in Hints (#tessera-deck-hints)
  // =========================================================================
  function mountHintDeck(root) {
    if (!root) return;

    var P_P5_BAD = [[2,3],[3,2],[3,3],[4,2],[4,3]];
    var STRIP_1X3 = [[2,1],[3,1],[4,1]];

    // Slide 1: Area matches (3 & 4), yet neither remaining piece can cover 1x3
    var h1 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 5, h: 5, s: 33, oy: 48, cutouts: F5_CUT, blockers: F5_BLK,
        hdr: '3 placed · 2 gaps left',
        sub: 'Red = 1x3 strip · White = 4sq L-gap',
        pieces: [
          { cells: P_T4,     color: 'green', label: 'T4',   labelAt: [0, 2] },
          { cells: P_L4_1,   color: 'blue',  label: 'L4#1', labelAt: [2, 0] },
          { cells: P_P5_BAD, color: 'amber', label: 'P5',   labelAt: [3.5, 2.5] }
        ],
        highlights: [
          { cells: STRIP_1X3, color: 'red', opacity: 0.24, outline: true, dash: '3.5 2.5' }
        ],
        cellLabels: [
          { r: 3, c: 1, txt: '1x3', cls: 'stp-g-val-red', fs: 8.8 },
          { r: 2, c: 4, txt: '4sq', cls: 'stp-g-muted', fs: 8.8 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">Remaining unplaced pieces</text>' +
        '<text x="14" y="34" class="stp-g-muted">Both sizes match the gaps, yet neither fits 1x3</text>' +
        '<rect x="14" y="44" width="298" height="94" rx="7" class="stp-g-sub"/>' +
        '<line x1="163" y1="54" x2="163" y2="128" stroke="var(--stp-border)" stroke-width="1"/>' +
        miniPieceSvg([[0,0],[1,0],[1,1]], 26, 58, 13, 'teal') +
        '<text x="64" y="69" class="stp-g-lbl" style="font-family:' + MONO + '">L3 (3 sq)</text>' +
        '<text x="64" y="83" class="stp-g-txt">Bent shape</text>' +
        '<text x="26" y="104" class="stp-g-txt">Cannot fit a straight</text>' +
        '<text x="26" y="118" class="stp-g-txt">1x3 strip.</text>' +
        miniPieceSvg([[0,0],[1,0],[2,0],[2,1]], 174, 54, 11, 'purple') +
        '<text x="206" y="69" class="stp-g-lbl" style="font-family:' + MONO + '">L4#2 (4 sq)</text>' +
        '<text x="206" y="83" class="stp-g-txt">Too large</text>' +
        '<text x="174" y="104" class="stp-g-txt">Needs 4 squares -</text>' +
        '<text x="174" y="118" class="stp-g-txt">cannot fit in 1x3.</text>' +
        '<rect x="14" y="148" width="298" height="64" rx="7" fill="#d97706" fill-opacity="0.11" stroke="#d97706" stroke-width="1.3"/>' +
        '<text x="26" y="168" class="stp-g-val-amber">Hint: Lift P5</text>' +
        '<text x="26" y="186" class="stp-g-txt">Testing single-piece removals finds that lifting P5</text>' +
        '<text x="26" y="200" class="stp-g-txt">restores a valid finish while keeping T4 &amp; L4#1.</text>'
      ) +
    '</div>';

    // Slide 2: Forced move check with all 3 unplaced pieces shown
    var h2 = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 326 226', renderGridBoard({
        w: 5, h: 5, s: 33, oy: 48, cutouts: F5_CUT, blockers: F5_BLK,
        hdr: '2 placed · P5 tested on right edge',
        sub: 'Dashed amber = candidate P5 · Bottom = 7 open sq',
        pieces: [
          { cells: P_T4,   color: 'green', label: 'T4',   labelAt: [0, 2] },
          { cells: P_L4_1, color: 'blue',  label: 'L4#1', labelAt: [2, 0] },
          { cells: P_P5,   color: 'amber', ghost: true, label: 'P5', labelAt: [1.5, 3.5] }
        ],
        cellLabels: [
          { r: 3, c: 2, txt: '7sq', cls: 'stp-g-muted', fs: 8.8 }
        ]
      })) +
      splitCard('0 0 326 226',
        '<text x="14" y="18" class="stp-g-hdr">Remaining pieces &amp; forced-move test</text>' +
        '<text x="14" y="34" class="stp-g-muted">All 3 unplaced pieces left in the tray</text>' +
        '<rect x="14" y="44" width="298" height="84" rx="7" class="stp-g-sub"/>' +
        '<line x1="112" y1="52" x2="112" y2="120" stroke="var(--stp-border)" stroke-width="1"/>' +
        miniPieceSvg([[0,0],[0,1],[1,0],[1,1],[2,1]], 49, 54, 11, 'amber') +
        '<text x="60" y="102" class="stp-g-val-amber" style="font-family:' + MONO + '" text-anchor="middle">P5 (5 sq)</text>' +
        '<text x="60" y="116" class="stp-g-muted" text-anchor="middle">13 open spots</text>' +
        miniPieceSvg([[0,0],[1,0],[2,0],[2,1]], 152, 54, 11, 'purple') +
        '<text x="163" y="102" class="stp-g-lbl" style="font-family:' + MONO + '" text-anchor="middle">L4#2 (4 sq)</text>' +
        miniPieceSvg([[0,0],[0,1],[1,1]], 246, 60, 12, 'teal') +
        '<text x="258" y="102" class="stp-g-lbl" style="font-family:' + MONO + '" text-anchor="middle">L3 (3 sq)</text>' +
        '<text x="212" y="117" class="stp-g-muted" text-anchor="middle">2 ways to pack the bottom 7sq</text>' +
        '<rect x="14" y="138" width="298" height="74" rx="7" fill="#16a34a" fill-opacity="0.10" stroke="#16a34a" stroke-width="1.3"/>' +
        '<text x="26" y="158" class="stp-g-val-green">Forbid right-edge P5 -&gt; 0 valid finishes</text>' +
        '<text x="26" y="176" class="stp-g-txt">Re-solving with that single spot blocked finds no</text>' +
        '<text x="26" y="190" class="stp-g-txt">way to complete the board, proving P5 must land</text>' +
        '<text x="26" y="204" class="stp-g-txt">here in every solution.</text>'
      ) +
    '</div>';

    mountWideDeck(
      root,
      'Shape dead ends and forced moves in hints',
      'Two cases where full search goes beyond simple area checks and single completions',
      [
        {
          pill: '1. Geometry dead end',
          title: '1. Area checks pass, yet the shapes cannot fit',
          txt: 'Both empty gaps match the remaining piece sizes (3 and 4 squares), so area checks stay quiet - but the full solver spots the shape mismatch and rescues the board.',
          html: h1
        },
        {
          pill: '2. Forced move',
          title: '2. Proving a move is forced across every solution',
          txt: 'Boards often have multiple valid finishes, so a hint checks whether a candidate piece lands in the exact same spot in all of them.',
          html: h2
        }
      ]
    );
  }

  mountCspDeck(document.getElementById('tessera-deck-csp'));
  mountPocketDeck(document.getElementById('tessera-deck-pocket'));
  mountHintDeck(document.getElementById('tessera-deck-hints'));
})();
