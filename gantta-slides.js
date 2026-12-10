(function () {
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
    var pillCols = slides.length === 5 ? 'stp-pills-5' : 'stp-pills-4';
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
      if (e.key === 'ArrowRight') { e.preventDefault(); cur = (cur + 1) % count; renderSlide(cur, pills); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); cur = (cur + count - 1) % count; renderSlide(cur, pills); }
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
      '<div class="stp-wide-stage gw-vis"></div>' +
      '<div class="stp-caption-card">' +
        '<div class="stp-slide-title gw-title"></div>' +
        '<p class="stp-p gw-txt"></p>' +
      '</div>';

    var visEl = root.querySelector('.gw-vis');
    var titleEl = root.querySelector('.gw-title');
    var txtEl = root.querySelector('.gw-txt');

    wireDeckControls(root, slides.length, function (idx, pills) {
      syncPills(pills, idx);
      var s = slides[idx];
      visEl.innerHTML = s.svg;
      titleEl.textContent = s.title;
      txtEl.textContent = s.txt;
    });
  }

  var TOY_TRAIN = '#c94848';
  var TOY_SLED = '#2f855a';
  var TOY_DRUM = '#933b5c';

  function splitCard(vb, inner) {
    return '<div class="stp-split-card"><svg viewBox="' + vb + '" class="stp-map-svg" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg></div>';
  }

  // Helper to draw a clean 3-lane Gantt timeline with an HTML header above a 540x178 SVG
  function renderGanttFrame(opts) {
    var x0 = opts.x0 || 92, x1 = opts.x1 || 528;
    var maxT = opts.maxTicks || 9; // 9 ticks = 4.5h
    var tw = (x1 - x0) / maxT;
    function tx(t) { return x0 + t * tw; }

    var lanes = [
      { name: 'Pip', skills: 'carve* · paint', y: 22 },
      { name: 'Tinsel', skills: 'paint* · wrap', y: 74 },
      { name: 'Bramble', skills: 'wrap* · carve', y: 126 }
    ];

    var out = [];

    // Time ticks & vertical grid lines
    for (var t = 0; t <= maxT; t++) {
      var x = tx(t);
      var hr = (t * 0.5);
      var lbl = (hr % 1 === 0) ? (hr + 'h') : hr.toFixed(1);
      if (t > 0 && t < maxT) {
        out.push('<line x1="' + x.toFixed(1) + '" y1="18" x2="' + x.toFixed(1) + '" y2="172" class="stp-c-grid"/>');
      }
      var isGold = opts.goldTick === t;
      var isSilver = opts.silverTick === t;
      var unitLbl = (hr % 1 === 0) ? (hr + 'h') : (hr.toFixed(1) + 'h');
      if (isGold) {
        out.push('<text x="' + x.toFixed(1) + '" y="13" class="stp-g-num-amber" style="font-size:8px" text-anchor="middle">Gold ' + unitLbl + '</text>');
      } else if (isSilver) {
        out.push('<text x="' + x.toFixed(1) + '" y="13" class="stp-g-num-red" style="font-size:8px" text-anchor="middle">Silver ' + unitLbl + '</text>');
      } else {
        out.push('<text x="' + x.toFixed(1) + '" y="13" class="stp-c-lbl" text-anchor="middle">' + lbl + '</text>');
      }
    }

    // Lane backgrounds
    lanes.forEach(function (ln) {
      out.push('<rect x="6" y="' + ln.y + '" width="' + (x1 - 6).toFixed(1) + '" height="44" rx="6" class="stp-g-sub"/>');
      out.push('<text x="14" y="' + (ln.y + 18) + '" class="stp-g-lbl">' + ln.name + '</text>');
      out.push('<text x="14" y="' + (ln.y + 33) + '" class="stp-g-muted">' + ln.skills + '</text>');
      out.push('<line x1="' + x0 + '" y1="' + ln.y + '" x2="' + x0 + '" y2="' + (ln.y + 44) + '" class="stp-c-axis"/>');
    });

    // Fixed breaks: Pip cocoa [2..3] (1h-1.5h), Tinsel prep [0..1] (0h-0.5h)
    function drawBreak(laneIdx, t0, t1, label) {
      var ly = lanes[laneIdx].y + 5;
      var bx = tx(t0) + 1.5, bw = (t1 - t0) * tw - 3;
      out.push('<rect x="' + bx.toFixed(1) + '" y="' + ly + '" width="' + bw.toFixed(1) + '" height="34" rx="4" fill="#d97706" fill-opacity="0.14" stroke="#b45309" stroke-width="1.1" stroke-dasharray="3 2"/>');
      out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (ly + 20) + '" class="stp-g-num-amber" text-anchor="middle">' + label + '</text>');
    }
    drawBreak(0, 2, 3, 'cocoa');
    drawBreak(1, 0, 1, 'prep');

    // Task blocks
    (opts.blocks || []).forEach(function (b) {
      var ly = lanes[b.lane].y + 5;
      var bx = tx(b.t0) + 1.5, bw = (b.t1 - b.t0) * tw - 3;
      if (b.ghost) {
        out.push('<rect x="' + bx.toFixed(1) + '" y="' + ly + '" width="' + bw.toFixed(1) + '" height="34" rx="5" fill="#0ea5e9" fill-opacity="0.16" stroke="#0284c7" stroke-width="1.7" stroke-dasharray="4 2"/>');
        out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (ly + 20) + '" class="stp-g-val-blue" text-anchor="middle">' + b.label + '</text>');
        return;
      }
      if (b.overtime) {
        out.push('<rect x="' + (bx - 1.5).toFixed(1) + '" y="' + (ly - 1.5).toFixed(1) + '" width="' + (bw + 3).toFixed(1) + '" height="37" rx="6.5" fill="none" stroke="#dc2626" stroke-width="2"/>');
      } else if (b.landed) {
        out.push('<rect x="' + (bx - 1.5).toFixed(1) + '" y="' + (ly - 1.5).toFixed(1) + '" width="' + (bw + 3).toFixed(1) + '" height="37" rx="6.5" fill="none" stroke="#d49b2d" stroke-width="2.2"/>');
      }
      out.push('<rect x="' + bx.toFixed(1) + '" y="' + ly + '" width="' + bw.toFixed(1) + '" height="34" rx="5" fill="' + b.color + '"/>');
      if (b.sub) {
        out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (ly + 14) + '" class="stp-tag-txt" style="font-size:8.4px">' + b.label + '</text>');
        out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (ly + 26) + '" class="stp-tag-txt" style="font-size:7.4px;opacity:0.9">' + b.sub + '</text>');
      } else {
        out.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (ly + 20) + '" class="stp-tag-txt" style="font-size:8.4px">' + b.label + '</text>');
      }
      if (b.dry) {
        var dx = tx(b.t1) + 1.5, dw = b.dry * tw - 3;
        out.push('<rect x="' + dx.toFixed(1) + '" y="' + (ly + 19) + '" width="' + dw.toFixed(1) + '" height="15" rx="3.5" fill="#dc2626" fill-opacity="0.16" stroke="#dc2626" stroke-width="1.1"/>');
        out.push('<text x="' + (dx + dw / 2).toFixed(1) + '" y="' + (ly + 29) + '" class="stp-g-num-red" style="font-size:7.1px" text-anchor="middle">0.5h dry</text>');
      }
    });

    // Gold / Silver vertical deadline markers (split around spanning blocks so lines never cross block labels)
    function drawDeadlineSegments(tick, stroke, width) {
      var x = tx(tick).toFixed(1);
      var spans = (opts.blocks || []).filter(function (b) {
        return !b.ghost && b.t0 < tick && b.t1 > tick;
      }).map(function (b) {
        var ly = lanes[b.lane].y + 5;
        return [ly - 2, ly + 36];
      }).sort(function (a, b) { return a[0] - b[0]; });
      var curY = 18;
      spans.forEach(function (sp) {
        if (sp[0] > curY + 2) {
          out.push('<line x1="' + x + '" y1="' + curY.toFixed(1) + '" x2="' + x + '" y2="' + sp[0].toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-dasharray="4 3"/>');
        }
        curY = Math.max(curY, sp[1]);
      });
      if (173 > curY + 2) {
        out.push('<line x1="' + x + '" y1="' + curY.toFixed(1) + '" x2="' + x + '" y2="173" stroke="' + stroke + '" stroke-width="' + width + '" stroke-dasharray="4 3"/>');
      }
    }
    if (opts.goldTick !== undefined) drawDeadlineSegments(opts.goldTick, '#d97706', '1.8');
    if (opts.silverTick !== undefined) drawDeadlineSegments(opts.silverTick, '#dc2626', '1.6');

    if (opts.extraSvg) out.push(opts.extraSvg(tx, lanes));

    return (opts.header ? '<div class="stp-stage-hdr">' + opts.header + '</div>' : '') +
      '<svg viewBox="0 0 540 176" class="stp-map-svg" xmlns="http://www.w3.org/2000/svg">' + out.join('') + '</svg>';
  }

  // =========================================================================
  // DECK 1: 64-Bit CSP Propagation & Deadline Binary Search (#gantta-deck-csp)
  // =========================================================================
  function mountCspDeck(root) {
    function bitCellsSvg(cells) {
      return cells.map(function (c, i) {
        var x = 10 + i * 39;
        var ok = c.state === 'ok';
        var warn = c.state === 'warn';
        var stroke = ok ? '#16a34a' : (warn ? '#d97706' : '#94a3b8');
        var fillOp = ok ? '0.18' : (warn ? '0.16' : '0');
        var fill = ok ? '#16a34a' : (warn ? '#d97706' : 'none');
        var valCls = ok ? 'stp-g-val-green' : (warn ? 'stp-g-val-amber' : 'stp-g-muted');
        return '<rect x="' + x + '" y="52" width="35.5" height="44" rx="5" fill="' + fill + '" fill-opacity="' + fillOp + '" stroke="' + stroke + '" stroke-width="' + (ok || warn ? '1.5' : '1') + '"/>' +
          '<text x="' + (x + 17.75) + '" y="70" class="' + valCls + '" text-anchor="middle">' + c.t + '</text>' +
          '<text x="' + (x + 17.75) + '" y="86" class="stp-g-muted" text-anchor="middle">' + c.note + '</text>';
      }).join('');
    }

    function slideFrame(hdrLeft, hdrRight, pipState, tinState, bramState, footerLeft, footerRight, cells) {
      function card(x, name, sub, st) {
        var ok = st === 'ok', mid = st === 'cand';
        var stroke = ok ? '#16a34a' : (mid ? '#2563eb' : '#94a3b8');
        var fill = ok ? '#16a34a' : (mid ? '#2563eb' : 'none');
        var op = ok ? '0.18' : (mid ? '0.12' : '0');
        var cls = ok ? 'stp-g-val-green' : (mid ? 'stp-g-val-blue' : 'stp-g-muted');
        return '<rect x="' + x + '" y="52" width="96" height="44" rx="5" fill="' + fill + '" fill-opacity="' + op + '" stroke="' + stroke + '" stroke-width="' + (ok || mid ? '1.5' : '1') + '"/>' +
          '<text x="' + (x + 48) + '" y="70" class="' + cls + '" text-anchor="middle">' + name + '</text>' +
          '<text x="' + (x + 48) + '" y="86" class="stp-g-muted" text-anchor="middle">' + sub + '</text>';
      }
      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 328 176',
          '<text x="12" y="20" class="stp-g-hdr">' + hdrLeft + '</text>' +
          '<text x="12" y="38" class="stp-g-muted">Task: train paint (base 1.5h, +0.5h dry)</text>' +
          card(12, 'Pip', '1.5h, brk 1h', pipState) +
          card(116, 'Tinsel*', '1.0h (-0.5h)', tinState) +
          card(220, 'Bramble', 'no paint', bramState) +
          '<rect x="12" y="110" width="304" height="54" rx="6" class="stp-g-sub"/>' +
          '<text x="164" y="131" class="stp-g-lbl" text-anchor="middle">' + footerLeft[0] + '</text>' +
          '<text x="164" y="149" class="stp-g-txt" text-anchor="middle">' + footerLeft[1] + '</text>'
        ) +
        splitCard('0 0 328 176',
          '<text x="10" y="20" class="stp-g-hdr">' + hdrRight + '</text>' +
          '<text x="10" y="38" class="stp-g-muted">8 half-hour start bits in uint64 (deadline = 4.0h)</text>' +
          bitCellsSvg(cells) +
          '<rect x="10" y="110" width="308" height="54" rx="6" class="stp-g-sub"/>' +
          '<text x="164" y="131" class="stp-g-lbl" text-anchor="middle">' + footerRight[0] + '</text>' +
          '<text x="164" y="149" class="stp-g-txt" text-anchor="middle">' + footerRight[1] + '</text>'
        ) +
      '</div>';
    }

    var s1 = slideFrame(
      'Elf variable: elf[train_paint]',
      'Start variable: start[train_paint]',
      'cand', 'cand', 'out',
      ['2 candidate elves remain', 'Bramble lacks paint skill'],
      ['7 start bits initially open (0h..3.0h)', '3.5h pruned up front (cannot finish <= 4.0h)'],
      [
        { t: '0h', note: 'open', state: 'ok' },
        { t: '0.5', note: 'open', state: 'ok' },
        { t: '1h', note: 'open', state: 'ok' },
        { t: '1.5', note: 'open', state: 'ok' },
        { t: '2h', note: 'open', state: 'ok' },
        { t: '2.5', note: 'open', state: 'ok' },
        { t: '3h', note: 'open', state: 'ok' },
        { t: '3.5', note: '> 4h', state: 'out' }
      ]
    );

    var s2 = slideFrame(
      'Toy precedence narrows window',
      'Trailing/leading zeros trim start bits',
      'cand', 'cand', 'out',
      ['Still {Pip, Tinsel*}', 'Next: check each elf\'s validStarts'],
      ['Window shrinks to {1h, 1.5h}', 'train carve ends at 1h; +0.5h dry + 1h wrap <= 4h'],
      [
        { t: '0h', note: 'carve', state: 'out' },
        { t: '0.5', note: 'carve', state: 'out' },
        { t: '1h', note: 'valid', state: 'ok' },
        { t: '1.5', note: 'valid', state: 'ok' },
        { t: '2h', note: 'late', state: 'out' },
        { t: '2.5', note: 'late', state: 'out' },
        { t: '3h', note: 'late', state: 'out' },
        { t: '3.5', note: '> 4h', state: 'out' }
      ]
    );

    var s3 = slideFrame(
      'Elf-start link forces Tinsel*',
      'validStarts[Pip] & mask == 0',
      'out', 'ok', 'out',
      ['Pip pruned -> Tinsel* forced!', 'Zero search branches needed'],
      ['Why Pip fails both remaining bits:', '1h hits Pip\'s cocoa; 1.5h + 1.5h = 3h (too late)'],
      [
        { t: '0h', note: 'carve', state: 'out' },
        { t: '0.5', note: 'carve', state: 'out' },
        { t: '1h', note: 'Tinsel*', state: 'ok' },
        { t: '1.5', note: 'Tinsel*', state: 'warn' },
        { t: '2h', note: 'late', state: 'out' },
        { t: '2.5', note: 'late', state: 'out' },
        { t: '3h', note: 'late', state: 'out' },
        { t: '3.5', note: '> 4h', state: 'out' }
      ]
    );

    // Slide 4: Deadline binary search schematic + solved 3.5h Gold Gantt
    var s4 = renderGanttFrame({
      header: 'Binary search over deadlines: 3.0h (UNSAT) -> 3.5h (SAT = Gold) · Silver = 4.0h',
      maxTicks: 9,
      goldTick: 7,
      silverTick: 8,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 0, t0: 3, t1: 5, label: 'sled carve', sub: '1h* (-0.5h)', color: TOY_SLED },
        { lane: 1, t0: 2, t1: 4, label: 'train paint', sub: '1h*', dry: 1, color: TOY_TRAIN },
        { lane: 1, t0: 5, t1: 7, label: 'sled paint', sub: '1h* (-0.5h)', color: TOY_SLED },
        { lane: 2, t0: 0, t1: 2, label: 'drum wrap', sub: 'locked · 1h*', color: TOY_DRUM },
        { lane: 2, t0: 5, t1: 7, label: 'train wrap', sub: '1h* -> 3.5h!', color: TOY_TRAIN }
      ]
    });

    mountWideDeck(
      root,
      'Modeling a shift with 64-bit start masks',
      'Toy order, drying time, cocoa breaks, and deadline binary search',
      [
        {
          pill: '1. Raw domains',
          svg: s1,
          title: '1. Each task pairs an elf domain with a 64-bit start mask',
          txt: 'Half-hour ticks fit inside one uint64. For train paint (1.5h base, or 1.0h* with Tinsel\'s paint specialty), Bramble is excluded up front because he cannot paint.'
        },
        {
          pill: '2. Toy order + dry',
          svg: s2,
          title: '2. Toy chains and drying gaps trim the start mask',
          txt: 'Padlocked train carve (0h-1h) clears bits 0h and 0.5h. Working back from 4.0h, train wrap needs 1h after a 0.5h drying gap (latest finish 2.5h), leaving only 1h and 1.5h alive.'
        },
        {
          pill: '3. Elf-start link',
          svg: s3,
          title: '3. Precomputed elf masks prune Pip before branching',
          txt: 'One bitwise AND with Pip\'s validStarts mask wipes out both remaining bits: 1h hits Pip\'s cocoa break, and 1.5h + 1.5h finishes at 3.0h (too late for drying + wrap), forcing Tinsel*.'
        },
        {
          pill: '4. Proving Gold',
          svg: s4,
          title: '4. Binary-searching deadlines proves 3.5h Gold',
          txt: 'Bracketing between a 3.0h lower bound (infeasible) and a greedy upper bound proves 3.5h is the fastest possible finish (Gold), placing Silver 0.5h later at 4.0h.'
        }
      ]
    );
  }

  // =========================================================================
  // DECK 2: Queue-Only State & Live Left-Packing (#gantta-deck-packer)
  // =========================================================================
  function mountPackerDeck(root) {
    var p1 = renderGanttFrame({
      header: 'Queues: pip=[train carve], tinsel=[], bramble=[sled carve] (0 timestamps stored)',
      maxTicks: 10, goldTick: 8, silverTick: 9,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 2, t0: 0, t1: 3, label: 'sled carve', sub: 'locked · 1.5h', color: TOY_SLED }
      ]
    });

    var p2 = renderGanttFrame({
      header: 'Drop train paint -> Tinsel, train wrap -> Bramble (auto-waits for carve + dry)',
      maxTicks: 10, goldTick: 8, silverTick: 9,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 1, t0: 2, t1: 4, label: 'train paint', sub: 'waits 1h · 1h*', dry: 1, color: TOY_TRAIN },
        { lane: 2, t0: 0, t1: 3, label: 'sled carve', sub: 'locked · 1.5h', color: TOY_SLED },
        { lane: 2, t0: 5, t1: 7, label: 'train wrap', sub: 'starts 2.5h', color: TOY_TRAIN }
      ]
    });

    var p3 = renderGanttFrame({
      header: 'Drop drum paint -> Pip (skips cocoa) & drum wrap -> Bramble before train wrap',
      maxTicks: 10, goldTick: 8, silverTick: 9,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 0, t0: 3, t1: 6, label: 'drum paint', sub: 'skips cocoa · 1.5h', color: TOY_DRUM },
        { lane: 1, t0: 2, t1: 4, label: 'train paint', sub: '1h*', dry: 1, color: TOY_TRAIN },
        { lane: 2, t0: 0, t1: 3, label: 'sled carve', sub: 'locked · 1.5h', color: TOY_SLED },
        { lane: 2, t0: 6, t1: 8, label: 'drum wrap', sub: 'waits 3.0h', color: TOY_DRUM },
        { lane: 2, t0: 8, t1: 10, label: 'train wrap', sub: 'pushed -> 5.0h!', color: TOY_TRAIN, overtime: true }
      ]
    });

    var p4 = renderGanttFrame({
      header: 'Drag drum paint onto Tinsel before train paint -> Tinsel pushes right, Bramble snaps left!',
      maxTicks: 10, goldTick: 8, silverTick: 9,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 1, t0: 1, t1: 3, label: 'drum paint', sub: '0.5h · 1h*', color: TOY_DRUM, landed: true },
        { lane: 1, t0: 3, t1: 5, label: 'train paint', sub: 'slides -> 1.5h', dry: 1, color: TOY_TRAIN },
        { lane: 2, t0: 0, t1: 3, label: 'sled carve', sub: 'locked · 1.5h', color: TOY_SLED },
        { lane: 2, t0: 3, t1: 5, label: 'drum wrap', sub: '<- snaps 1.5h', color: TOY_DRUM },
        { lane: 2, t0: 6, t1: 8, label: 'train wrap', sub: '<- snaps 3.0h!', color: TOY_TRAIN }
      ]
    });

    mountWideDeck(
      root,
      'Storing per-elf queues instead of manual timestamps',
      'How the left-packer slides tasks past toy steps, drying gaps, and cocoa breaks',
      [
        {
          pill: '1. Opening locks',
          svg: p1,
          title: '1. Each lane stores only an ordered list of task IDs',
          txt: 'Starting from padlocked opening tasks on Pip (0h-1h) and Bramble (0h-1.5h), the board stores task order per elf with zero manual timestamps in state.'
        },
        {
          pill: '2. Toy & dry waits',
          svg: p2,
          title: '2. Placed steps park at the earliest legal tick automatically',
          txt: 'Tinsel finishes prep at 0.5h, yet dropping train paint into her lane parks it at 1.0h when train carve ends, adds 0.5h drying, and starts train wrap at 2.5h.'
        },
        {
          pill: '3. Skipping breaks',
          svg: p3,
          title: '3. Hopping cocoa breaks and rippling across lanes',
          txt: 'Dropping drum paint onto Pip hops Pip\'s 1.0h-1.5h cocoa break to 1.5h-3.0h, forcing drum wrap on Bramble to wait until 3.0h and pushing train wrap to 5.0h overtime.'
        },
        {
          pill: '4. Live ripple repack',
          svg: p4,
          title: '4. One drag repacks four blocks in opposite directions',
          txt: 'Moving drum paint to the front of Tinsel (0.5h-1.5h) pushes train paint + dry right by 0.5h, while Bramble\'s drum wrap (1.5h) and train wrap (3.0h) snap left inside 4.0h Gold.'
        }
      ]
    );
  }

  // =========================================================================
  // DECK 3: Mrs. Claus & Ganttalf Closest-Gold Planner (#gantta-deck-hints)
  // =========================================================================
  function mountHintsDeck(root) {
    // Slide 1: Three-stage Closest-Gold search schematic
    var h1 = '<div class="stp-stage-hdr">Finding the Gold schedule closest to the player\'s queues</div>' +
      '<div class="stp-split stp-split-3">' +
        splitCard('0 0 212 162',
          '<text x="106" y="22" class="stp-g-lbl" text-anchor="middle">1. Read player queues</text>' +
          '<text x="106" y="44" class="stp-g-txt" text-anchor="middle">Record current elf &amp; start</text>' +
          '<text x="106" y="60" class="stp-g-txt" text-anchor="middle">tick for every placed task</text>' +
          '<rect x="18" y="80" width="176" height="66" rx="5" fill="none" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 2"/>' +
          '<text x="106" y="100" class="stp-g-val-blue" text-anchor="middle">elf edit = high cost</text>' +
          '<text x="106" y="118" class="stp-g-muted" text-anchor="middle">tick shift = light cost</text>' +
          '<text x="106" y="135" class="stp-g-muted" text-anchor="middle">tries player\'s elf first</text>'
        ) +
        splitCard('0 0 212 162',
          '<rect x="8" y="8" width="196" height="64" rx="6" class="stp-g-sub"/>' +
          '<text x="106" y="27" class="stp-g-val-green" text-anchor="middle">2a. Fast path (0 elf changes)</text>' +
          '<text x="106" y="44" class="stp-g-txt" text-anchor="middle">Locks every placed task\'s elf;</text>' +
          '<text x="106" y="59" class="stp-g-txt" text-anchor="middle">reorders queues + backlog</text>' +
          '<line x1="106" y1="72" x2="106" y2="90" stroke="#2563eb" stroke-width="1.5"/>' +
          '<rect x="8" y="90" width="196" height="64" rx="6" class="stp-g-sub"/>' +
          '<text x="106" y="109" class="stp-g-val-blue" text-anchor="middle">2b. Min-edit branch &amp; bound</text>' +
          '<text x="106" y="126" class="stp-g-txt" text-anchor="middle">Searches Gold schedules, pruning</text>' +
          '<text x="106" y="141" class="stp-g-txt" text-anchor="middle">branches above best edit cost</text>'
        ) +
        splitCard('0 0 212 162',
          '<rect x="8" y="8" width="196" height="64" rx="6" class="stp-g-sub"/>' +
          '<text x="106" y="27" class="stp-g-val-amber" text-anchor="middle">3a. Mrs. Claus (1 nudge)</text>' +
          '<text x="106" y="44" class="stp-g-txt" text-anchor="middle">Checks forced backlog elves,</text>' +
          '<text x="106" y="59" class="stp-g-txt" text-anchor="middle">then shows first legal edit</text>' +
          '<rect x="8" y="90" width="196" height="64" rx="6" class="stp-g-sub"/>' +
          '<text x="106" y="109" class="stp-g-val-green" text-anchor="middle">3b. Ganttalf (walkthrough)</text>' +
          '<text x="106" y="126" class="stp-g-txt" text-anchor="middle">Verifies every step through</text>' +
          '<text x="106" y="141" class="stp-g-txt" text-anchor="middle">the left-packer (no cycles)</text>'
        ) +
      '</div>';

    // Slide 2: Player's overtime board (4.5h): idle gap on Bramble [1.5h..2.5h] + non-specialist sled paint on Pip
    var h2 = renderGanttFrame({
      header: 'Player\'s overtime board (4.5h): idle gap on Bramble + slow sled paint on Pip',
      maxTicks: 9, goldTick: 7, silverTick: 8,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 0, t0: 3, t1: 5, label: 'sled carve', sub: '1h*', color: TOY_SLED },
        { lane: 0, t0: 5, t1: 8, label: 'sled paint', sub: '1.5h (no *)', color: TOY_SLED },
        { lane: 1, t0: 2, t1: 4, label: 'train paint', sub: '1h*', dry: 1, color: TOY_TRAIN },
        { lane: 2, t0: 0, t1: 3, label: 'drum carve', sub: 'locked · 1.5h', color: TOY_DRUM },
        { lane: 2, t0: 5, t1: 7, label: 'train wrap', sub: 'waits 2.5h', color: TOY_TRAIN },
        { lane: 2, t0: 7, t1: 9, label: 'drum wrap', sub: '4.5h overtime!', color: TOY_DRUM, overtime: true }
      ]
    });

    // Slide 3: Mrs. Claus Nudge 1 - move drum wrap before train wrap on Bramble -> 4.0h Silver!
    var h3 = renderGanttFrame({
      header: 'Move 1 (Mrs. Claus): reorder drum wrap before train wrap on Bramble -> 4.0h Silver',
      maxTicks: 9, goldTick: 7, silverTick: 8,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 0, t0: 3, t1: 5, label: 'sled carve', sub: '1h*', color: TOY_SLED },
        { lane: 0, t0: 5, t1: 8, label: 'sled paint', sub: 'move next ->', color: TOY_SLED },
        { lane: 1, t0: 2, t1: 4, label: 'train paint', sub: '1h*', dry: 1, color: TOY_TRAIN },
        { lane: 1, t0: 5, t1: 7, label: 'target slot', ghost: true },
        { lane: 2, t0: 0, t1: 3, label: 'drum carve', sub: 'locked · 1.5h', color: TOY_DRUM },
        { lane: 2, t0: 3, t1: 5, label: 'drum wrap', sub: 'fills gap!', color: TOY_DRUM, landed: true },
        { lane: 2, t0: 5, t1: 7, label: 'train wrap', sub: 'still 2.5h', color: TOY_TRAIN }
      ]
    });

    // Slide 4: Move 2 -> sled paint to Tinsel [5..7] -> 3.5h Gold!
    var h4 = renderGanttFrame({
      header: 'Move 2 (Ganttalf / next nudge): sled paint -> Tinsel (1h*) hits 3.5h Gold!',
      maxTicks: 9, goldTick: 7, silverTick: 8,
      blocks: [
        { lane: 0, t0: 0, t1: 2, label: 'train carve', sub: 'locked · 1h*', color: TOY_TRAIN },
        { lane: 0, t0: 3, t1: 5, label: 'sled carve', sub: '1h*', color: TOY_SLED },
        { lane: 1, t0: 2, t1: 4, label: 'train paint', sub: '1h*', dry: 1, color: TOY_TRAIN },
        { lane: 1, t0: 5, t1: 7, label: 'sled paint', sub: '1h* -> Gold!', color: TOY_SLED, landed: true },
        { lane: 2, t0: 0, t1: 3, label: 'drum carve', sub: 'locked · 1.5h', color: TOY_DRUM },
        { lane: 2, t0: 3, t1: 5, label: 'drum wrap', sub: '1h*', color: TOY_DRUM },
        { lane: 2, t0: 5, t1: 7, label: 'train wrap', sub: '1h* -> Gold!', color: TOY_TRAIN }
      ]
    });

    mountWideDeck(
      root,
      'Guiding players to the closest Gold schedule',
      'How the planner finds the nearest Gold schedule, then steps an overtime board to Gold in two moves',
      [
        {
          pill: '1. Closest Gold',
          svg: h1,
          title: '1. Finding the nearest Gold schedule instead of a canned answer',
          txt: 'The planner first tries keeping every placed task on its current elf (0 elf edits); when an elf swap is needed, branch-and-bound minimizes elf changes and start shifts.'
        },
        {
          pill: '2. Overtime shift',
          svg: h2,
          title: '2. Example: an overtime board stuck at 4.5h',
          txt: 'Putting train wrap before drum wrap leaves Bramble idle from 1.5h to 2.5h while train paint dries (pushing drum wrap to 4.5h), and sled paint on Pip takes 1.5h without specialty.'
        },
        {
          pill: '3. Mrs. Claus nudge',
          svg: h3,
          title: '3. Move 1: tucking drum wrap into Bramble\'s idle gap',
          txt: 'Reordering drum wrap ahead of train wrap fills Bramble\'s 1.5h-2.5h gap without delaying train wrap at 2.5h, bringing the shift inside 4.0h Silver while previewing Tinsel\'s open slot.'
        },
        {
          pill: '4. Ganttalf Gold',
          svg: h4,
          title: '4. Move 2: moving sled paint onto Tinsel hits 3.5h Gold',
          txt: 'Moving sled paint to Tinsel uses her -0.5h paint specialty (2.5h-3.5h), hitting 3.5h Gold in two verified edits while keeping every other placement intact.'
        }
      ]
    );
  }

  mountCspDeck(document.getElementById('gantta-deck-csp'));
  mountPackerDeck(document.getElementById('gantta-deck-packer'));
  mountHintsDeck(document.getElementById('gantta-deck-hints'));
})();
