(function () {
  function hexPts(cx, cy, rad, squashY) {
    var sy = squashY || 1;
    var out = [];
    for (var i = 0; i < 6; i++) {
      var a = (Math.PI / 3) * i;
      out.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a) * sy).toFixed(1));
    }
    return out.join(' ');
  }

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

  function splitCard(vb, inner) {
    return '<div class="stp-split-card"><svg viewBox="' + vb + '" class="stp-map-svg" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg></div>';
  }

  // =========================================================================
  // PART 1, DECK A: Island Generation & 5-Bucket Calibration (#solitude-deck-gen)
  // =========================================================================
  function mountGenDeck(root) {
    if (!root) return;

    // 9x9 mini island (cols 0..8, rows 0..8)
    var LAND = {
      '2,1':'mountain','3,1':'mountain','4,1':'grass','5,1':'mountain','6,1':'mountain',
      '1,2':'forest','2,2':'spring','3,2':'forest','4,2':'grass','5,2':'forest','6,2':'spring','7,2':'forest',
      '1,3':'forest','2,3':'stream','3,3':'grass','4,3':'forest','5,3':'grass','6,3':'stream','7,3':'brush',
      '1,4':'grass','2,4':'stream','3,4':'grass','4,4':'grass','5,4':'brush','6,4':'stream','7,4':'grass',
      '1,5':'dune','2,5':'stream','3,5':'berry','4,5':'sand','5,5':'grass','6,5':'stream','7,5':'dune',
      '1,6':'sand','2,6':'mouth','3,6':'sand','4,6':'coast','5,6':'sand','6,6':'mouth','7,6':'driftwood',
      '2,7':'coast','3,7':'coast','4,7':'ocean','5,7':'coast','6,7':'coast'
    };

    var R = 17.5, DX = 1.5 * R, DY = Math.sqrt(3) * R;
    function hx(c) { return 41 + c * DX; }
    function hy(c, r) { return 34 + r * DY + ((c % 2 === 1) ? DY * 0.5 : 0); }

    var SLIDES = [
      {
        pill: '1. Landmarks',
        title: '1. Placing five island landmarks first',
        p1: 'Inside a grass island mask, five landmarks are placed in under 1ms: two inland springs, two southern river mouths, and a calm coastal spot for a fishing dock.',
        p2: 'Pairwise spacing rules keep each spring 5-9 rows uphill of its mouth, separate the two rivers (springs >= 5 hexes apart, mouths >= 6), and hold the dock at least 3 hexes clear of both mouths.'
      },
      {
        pill: '2. Rivers & edges',
        title: '2. Routing bridgeable rivers and matching hex edges',
        p1: 'A small backtracker routes each river downhill from spring to mouth without touching the other river, requiring at least two straight north-south stretches where footbridges can cross.',
        p2: 'Grass riverbanks and smoothed sandy shores let rotated coast, dune, and river tiles drop in cleanly before checking that every shared hex edge on the board matches.'
      },
      {
        pill: '3. 100-pt grading',
        title: '3. Grading five spatial buckets out of 100',
        p1: 'Because you never die even if you run out of food, every run reaches Day 28 - so completion rate cannot tell an interesting island from a flat one.',
        p2: 'Instead, five 20-point checks grade up to six valid islands per seed on Day-1 wood and food reach, steps saved by footbridges, variety across three fog rings, sunny vs. shaded riverbanks, and sheltered cabin count.'
      },
      {
        pill: '4. Easy vs. Hard',
        title: '4. Calibrating Easy, Medium, and Hard cabin spots',
        p1: 'Before accepting a daily seed, the Charter solver counts how many valid sheltered cabin spots exist on the island and how far inland they sit.',
        p2: 'Easy keeps 6+ spots close to gentle shores; Medium targets 3-9 spots further inland with slower regrowth; Hard leaves just 1-4 spots at least 4 steps inland behind thicker brush and shade.'
      }
    ];

    root.innerHTML = deckHeaderHtml(
      'Generating and grading a daily hex island',
      'Landmark placement, river routing, 100-point grading, and difficulty calibration',
      SLIDES
    ) +
    '<div class="stp-body">' +
      '<div class="stp-map-wrap">' +
        '<svg class="stp-map-svg g1-svg" viewBox="0 0 292 314" xmlns="http://www.w3.org/2000/svg"></svg>' +
        '<div class="stp-map-legend g1-legend"></div>' +
      '</div>' +
      '<div class="stp-side">' +
        '<div class="stp-story">' +
          '<div class="stp-slide-title g1-title"></div>' +
          '<p class="stp-p g1-p1"></p>' +
          '<p class="stp-p g1-p2"></p>' +
        '</div>' +
      '</div>' +
    '</div>';

    var svgEl = root.querySelector('.g1-svg');
    var legEl = root.querySelector('.g1-legend');
    var titleEl = root.querySelector('.g1-title');
    var p1El = root.querySelector('.g1-p1');
    var p2El = root.querySelector('.g1-p2');

    function renderSlide(idx, pills) {
      syncPills(pills, idx);
      var s = SLIDES[idx];
      var hexes = [], icons = [], over = [];

      for (var r = 0; r <= 8; r++) {
        for (var c = 0; c <= 8; c++) {
          var raw = LAND[c + ',' + r] || 'ocean';
          // On slide 0 (skeleton), show plain grass silhouette before rivers/beaches/forests are stamped
          var kind = idx === 0 ? (raw === 'ocean' || raw === 'coast' ? 'ocean' : 'grass') : raw;
          var x = hx(c), y = hy(c, r);
          var extraCls = '';
          if (idx === 3 && ((c === 3 && r === 3) || (c === 5 && r === 3))) extraCls = ' is-good-hex';
          if (idx === 3 && c === 4 && r === 2) extraCls = ' is-cabin-hex';
          hexes.push('<polygon class="stp-hex stp-hex-' + kind + extraCls + '" points="' + hexPts(x, y, R - 0.5) + '"/>');

          if (idx >= 1) {
            // Skip icons on hexes that receive a foreground pin/badge on this slide
            var skipIco =
              (idx === 1 && c === 7 && r === 6) ||
              (idx === 2 && ((c === 7 && r === 6) || (c === 3 && r === 5))) ||
              (idx === 3 && ((c === 3 && r === 3) || (c === 5 && r === 3) || (c === 4 && r === 2)));
            if (!skipIco) {
              if (kind === 'mountain') {
                icons.push('<polygon class="stp-mtn" points="' + x.toFixed(1) + ',' + (y - 8).toFixed(1) + ' ' + (x - 7.5).toFixed(1) + ',' + (y + 5.8).toFixed(1) + ' ' + (x + 7.5).toFixed(1) + ',' + (y + 5.8).toFixed(1) + '"/>' +
                  '<polygon class="stp-snow" points="' + x.toFixed(1) + ',' + (y - 8).toFixed(1) + ' ' + (x - 3.2).toFixed(1) + ',' + (y - 1.8).toFixed(1) + ' ' + (x + 3.2).toFixed(1) + ',' + (y - 1.8).toFixed(1) + '"/>');
              } else if (kind === 'forest') {
                icons.push('<rect x="' + (x - 1.2).toFixed(1) + '" y="' + (y + 3).toFixed(1) + '" width="2.4" height="3.6" class="stp-wood"/>' +
                  '<polygon class="stp-pine-d" points="' + x.toFixed(1) + ',' + (y - 8).toFixed(1) + ' ' + (x - 6).toFixed(1) + ',' + (y + 3).toFixed(1) + ' ' + (x + 6).toFixed(1) + ',' + (y + 3).toFixed(1) + '"/>' +
                  '<polygon class="stp-pine-l" points="' + x.toFixed(1) + ',' + (y - 10.2).toFixed(1) + ' ' + (x - 4.4).toFixed(1) + ',' + (y - 1).toFixed(1) + ' ' + (x + 4.4).toFixed(1) + ',' + (y - 1).toFixed(1) + '"/>');
              } else if (kind === 'berry') {
                icons.push('<circle cx="' + (x - 2.5).toFixed(1) + '" cy="' + (y + 1).toFixed(1) + '" r="2.8" class="stp-pine-d"/>' +
                  '<circle cx="' + (x + 2.5).toFixed(1) + '" cy="' + (y + 1).toFixed(1) + '" r="2.8" class="stp-pine-l"/>' +
                  '<circle cx="' + x.toFixed(1) + '" cy="' + (y - 1.8).toFixed(1) + '" r="1.1" fill="#ef4444"/>');
              } else if (kind === 'driftwood') {
                icons.push('<line x1="' + (x - 5).toFixed(1) + '" y1="' + (y + 2.4).toFixed(1) + '" x2="' + (x + 5).toFixed(1) + '" y2="' + (y - 2).toFixed(1) + '" stroke="#92400e" stroke-width="2.2" stroke-linecap="round"/>' +
                  '<line x1="' + (x - 3.4).toFixed(1) + '" y1="' + (y - 2).toFixed(1) + '" x2="' + (x + 4.4).toFixed(1) + '" y2="' + (y + 2.4).toFixed(1) + '" stroke="#b45309" stroke-width="1.8" stroke-linecap="round"/>');
              }
            }
          }
        }
      }

      var rivers = '';
      if (idx >= 1) {
        var r1 = [[2,2],[2,3],[2,4],[2,5],[2,6],[2,7]].map(function (p) { return hx(p[0]).toFixed(1) + ',' + hy(p[0], p[1]).toFixed(1); }).join(' ');
        var r2 = [[6,2],[6,3],[6,4],[6,5],[6,6],[6,7]].map(function (p) { return hx(p[0]).toFixed(1) + ',' + hy(p[0], p[1]).toFixed(1); }).join(' ');
        rivers = '<polyline fill="none" class="stp-riv-bed" points="' + r1 + '"/><polyline fill="none" class="stp-riv-flow" points="' + r1 + '"/>' +
                 '<polyline fill="none" class="stp-riv-bed" points="' + r2 + '"/><polyline fill="none" class="stp-riv-flow" points="' + r2 + '"/>';
      }

      function tagPill(c, r, txt, cls, dyOff) {
        var x = hx(c), y = hy(c, r) + (dyOff || 0);
        var w = Math.max(24, txt.length * 5.2 + 8);
        return '<rect x="' + (x - w / 2).toFixed(1) + '" y="' + (y - 5.5).toFixed(1) + '" width="' + w.toFixed(1) + '" height="11" rx="3" class="' + cls + '"/>' +
               '<text x="' + x.toFixed(1) + '" y="' + (y + 2.1).toFixed(1) + '" class="stp-tag-txt">' + txt + '</text>';
      }

      if (idx === 0) {
        // Separation guide lines drawn UNDER anchor pills
        over.push('<line x1="' + hx(2).toFixed(1) + '" y1="' + (hy(2,2) + 8).toFixed(1) + '" x2="' + hx(2).toFixed(1) + '" y2="' + (hy(2,6) - 8).toFixed(1) + '" class="stp-west-stub"/>');
        over.push('<line x1="' + hx(6).toFixed(1) + '" y1="' + (hy(6,2) + 8).toFixed(1) + '" x2="' + hx(6).toFixed(1) + '" y2="' + (hy(6,6) - 8).toFixed(1) + '" class="stp-west-stub"/>');
        over.push('<line x1="' + (hx(2) + 23).toFixed(1) + '" y1="' + hy(2,2).toFixed(1) + '" x2="' + (hx(6) - 23).toFixed(1) + '" y2="' + hy(6,2).toFixed(1) + '" class="stp-ok-line"/>');
        over.push(tagPill(2, 2, 'spring', 'stp-tag-blue', 0));
        over.push(tagPill(6, 2, 'spring', 'stp-tag-blue', 0));
        over.push(tagPill(2, 6, 'mouth', 'stp-tag-amber', 0));
        over.push(tagPill(6, 6, 'mouth', 'stp-tag-amber', 0));
        over.push(tagPill(4, 6, 'dock', 'stp-tag-green', 0));
        legEl.innerHTML = '<span><i class="stp-dot stp-dot-plan"></i>5-9 rows downhill</span><span>5 island landmarks</span>';
      } else if (idx === 1) {
        // Straight bridgeable segments highlighted + hermit on south shore (7,6)
        over.push('<rect x="' + (hx(2) - 8).toFixed(1) + '" y="' + (hy(2,4) - 4).toFixed(1) + '" width="16" height="8" rx="2" class="stp-bridge-plank"/>');
        over.push('<rect x="' + (hx(6) - 8).toFixed(1) + '" y="' + (hy(6,4) - 4).toFixed(1) + '" width="16" height="8" rx="2" class="stp-bridge-plank"/>');
        var sx = hx(7), sy = hy(7, 6);
        over.push('<g transform="translate(' + sx.toFixed(1) + ',' + sy.toFixed(1) + ')"><circle cx="0" cy="0" r="6.8" class="stp-hermit-halo"/><circle cx="0" cy="-1.9" r="2.8" class="stp-hermit-head"/><path d="M -3.8 4.2 C -3.8 0.8, 3.8 0.8, 3.8 4.2 Z" class="stp-hermit-body"/></g>');
        legEl.innerHTML = '<span>Bridgeable N-S straights</span><span>Matched coast &amp; stream edges</span>';
      } else if (idx === 2) {
        // Concentric fog discovery rings from landing (5,6) + bridge shortcut
        var cx = hx(5), cy = hy(5, 6);
        over.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="52" fill="none" class="stp-plan-ring"/>');
        over.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="104" fill="none" class="stp-ok-line"/>');
        over.push(tagPill(7, 6, 'wood', 'stp-tag-amber', 0));
        over.push(tagPill(3, 5, 'food', 'stp-tag-green', 0));
        legEl.innerHTML = '<span><i class="stp-dot stp-dot-plan"></i>Day-1 reach (&lt;= 5 hops)</span><span>Outer scouting rings</span>';
      } else {
        over.push(tagPill(3, 3, 'easy', 'stp-tag-green', 0));
        over.push(tagPill(5, 3, 'easy', 'stp-tag-green', 0));
        over.push(tagPill(4, 2, 'hard', 'stp-tag-blue', 0));
        legEl.innerHTML = '<span>Green: nearby Easy sites</span><span>Blue: deep Hard site</span>';
      }

      svgEl.innerHTML = '<g>' + hexes.join('') + '</g>' + rivers + '<g>' + icons.join('') + '</g><g>' + over.join('') + '</g>';
      titleEl.textContent = s.title;
      p1El.textContent = s.p1;
      p2El.textContent = s.p2;
    }

    wireDeckControls(root, SLIDES.length, renderSlide);
  }

  // =========================================================================
  // PART 1, DECK B: Live Charter Survey & Shade Trap (#solitude-deck-charter)
  // =========================================================================
  function mountCharterDeck(root) {
    if (!root) return;

    var R = 25, DX = 1.5 * R, DY = Math.sqrt(3) * R;
    function cx(c) { return 46 + c * DX; }
    function cy(c, r) { return 46 + r * DY + ((c % 2 === 1) ? DY * 0.5 : 0); }

    // 6 cols (0..5) x 5 rows (0..4) closeup valley
    // Note odd-q flat-top neighbors of (1,2): NW=(0,2), N=(1,1), NE=(2,2), S=(1,3)
    var BASE = {
      '0,0':'grass','1,0':'mountain','2,0':'grass','3,0':'stream','4,0':'grass','5,0':'grass',
      '0,1':'grass','1,1':'forest','2,1':'grass','3,1':'grass','4,1':'stream','5,1':'grass',
      '0,2':'forest','1,2':'grass','2,2':'grass','3,2':'brush','4,2':'stream','5,2':'grass',
      '0,3':'grass','1,3':'grass','2,3':'grass','3,3':'grass','4,3':'stream','5,3':'grass',
      '0,4':'sand','1,4':'sand','2,4':'sand','3,4':'sand','4,4':'mouth','5,4':'sand'
    };

    var SLIDES = [
      {
        pill: '1. Day-1 setup',
        title: '1. Day 1: a windbreak sapling below a watered garden',
        p1: 'A sheltered cabin at (1,2) needs wind protection on all three north edges and a clear doorway south at (1,3). Natural pines cover (0,2) and (1,1), so you plant a sapling on (2,2).',
        p2: 'One tile north at (2,1), you till a garden watered by the river at (3,0). On Day 1, everything looks great.'
      },
      {
        pill: '2. 3 nights later',
        title: '2. Day 4: the grown pine shades the garden',
        p1: 'Three nights later, sapling (2,2) matures into a tall pine directly south of garden (2,1), blocking sunlight and stalling crop growth on sunny days.',
        p2: 'Solving cabin saplings and gardens together lets the hint solver spot up front that (2,2) sits south of (2,1) and reject pairing cabin (1,2) with garden (2,1).'
      },
      {
        pill: '3. Sunny layout',
        title: '3. Trying open grass before brush clearing or removals',
        p1: 'Instead of shaded (2,1), the solver places sunny gardens at (3,1) and (3,3), clearing brush on (3,2) so a short stone road links them back to cabin (1,2).',
        p2: 'Hints try open grass and natural shelter first, then allow brush clearing and saplings when needed - or point out an earlier build to remove if you boxed yourself in.'
      },
      {
        pill: '4. Under fog',
        title: '4. Pointing into the mist when terrain is still hidden',
        p1: 'Early on, peaks or three-pine pockets are often still under fog (here rows 0-1 are unrevealed), so hints never read hidden tiles.',
        p2: 'Instead, the solver checks visible terrain edges along your mist border and drops explore pins at (1,2) and (3,2) where woods and river edges lead inland.'
      }
    ];

    root.innerHTML = deckHeaderHtml(
      'How live Charter hints catch the shade trap',
      'Sapling shade traps, sunny riverbank placement, and fog-safe explore pins',
      SLIDES
    ) +
    '<div class="stp-body">' +
      '<div class="stp-map-wrap">' +
        '<svg class="stp-map-svg c1-svg" viewBox="0 0 282 296" xmlns="http://www.w3.org/2000/svg"></svg>' +
        '<div class="stp-map-legend c1-legend"></div>' +
      '</div>' +
      '<div class="stp-side">' +
        '<div class="stp-story">' +
          '<div class="stp-slide-title c1-title"></div>' +
          '<p class="stp-p c1-p1"></p>' +
          '<p class="stp-p c1-p2"></p>' +
        '</div>' +
      '</div>' +
    '</div>';

    var svgEl = root.querySelector('.c1-svg');
    var legEl = root.querySelector('.c1-legend');
    var titleEl = root.querySelector('.c1-title');
    var p1El = root.querySelector('.c1-p1');
    var p2El = root.querySelector('.c1-p2');

    function drawPine(x, y) {
      return '<rect x="' + (x - 1.6).toFixed(1) + '" y="' + (y + 3.5).toFixed(1) + '" width="3.2" height="4.4" class="stp-wood"/>' +
        '<polygon class="stp-pine-d" points="' + x.toFixed(1) + ',' + (y - 10.5).toFixed(1) + ' ' + (x - 7.6).toFixed(1) + ',' + (y + 3.5).toFixed(1) + ' ' + (x + 7.6).toFixed(1) + ',' + (y + 3.5).toFixed(1) + '"/>' +
        '<polygon class="stp-pine-l" points="' + x.toFixed(1) + ',' + (y - 13.5).toFixed(1) + ' ' + (x - 5.5).toFixed(1) + ',' + (y - 1).toFixed(1) + ' ' + (x + 5.5).toFixed(1) + ',' + (y - 1).toFixed(1) + '"/>';
    }
    function drawCabin(x, y) {
      var tw = 44;
      return '<rect x="' + (x - 8).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" width="16" height="8.5" rx="1.4" class="stp-cabin-wall"/>' +
        '<polygon points="' + (x - 9.5).toFixed(1) + ',' + (y - 6).toFixed(1) + ' ' + x.toFixed(1) + ',' + (y - 13.5).toFixed(1) + ' ' + (x + 9.5).toFixed(1) + ',' + (y - 6).toFixed(1) + '" class="stp-cabin-roof"/>' +
        '<rect x="' + (x - tw / 2).toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" width="' + tw + '" height="9.8" rx="2.5" class="stp-tag-blue"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (y + 11.0).toFixed(1) + '" class="stp-tag-txt">cabin (1,2)</text>';
    }
    function pillAt(c, r, txt, cls, dyOff) {
      var x = cx(c), y = cy(c, r) + (dyOff || 0);
      var w = Math.max(34, txt.length * 4.9 + 8);
      return '<rect x="' + (x - w / 2).toFixed(1) + '" y="' + (y - 5.2).toFixed(1) + '" width="' + w.toFixed(1) + '" height="10.4" rx="3" class="' + cls + '"/>' +
             '<text x="' + x.toFixed(1) + '" y="' + (y + 2.0).toFixed(1) + '" class="stp-tag-txt">' + txt + '</text>';
    }
    function coordAt(c, r, dyOff, highlight) {
      var x = cx(c), y = cy(c, r) + (dyOff === undefined ? 15.2 : dyOff);
      var cls = highlight ? 'stp-coord-lbl' : 'stp-coord-muted';
      return '<rect x="' + (x - 10.5).toFixed(1) + '" y="' + (y - 6.4).toFixed(1) + '" width="21" height="8.4" rx="2" class="stp-lbl-bg"/>' +
             '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + cls + '">(' + c + ',' + r + ')</text>';
    }

    function renderSlide(idx, pills) {
      syncPills(pills, idx);
      var s = SLIDES[idx];
      var hexes = [], icons = [], roads = [], coords = [], over = [];

      for (var r = 0; r <= 4; r++) {
        for (var c = 0; c <= 5; c++) {
          var inMist = (idx === 3 && r <= 1);
          var kind = inMist ? 'mist' : (BASE[c + ',' + r] || 'grass');
          if ((idx === 1 || idx === 2) && c === 2 && r === 2) kind = 'forest';
          if (idx === 2 && c === 3 && r === 2) kind = 'grass';

          var extra = '';
          if (idx < 3 && c === 1 && r === 2) extra = ' is-cabin-hex';
          if (idx === 0 && c === 2 && r === 2) extra = ' is-warn-hex';
          if (idx === 1 && c === 2 && r === 1) extra = ' is-blocker-hex';
          if (idx === 2 && ((c === 3 && r === 1) || (c === 3 && r === 3))) extra = ' is-good-hex';
          if (idx === 3 && ((c === 1 && r === 2) || (c === 3 && r === 2))) extra = ' is-cabin-hex';

          var x = cx(c), y = cy(c, r);
          hexes.push('<polygon class="stp-hex stp-hex-' + kind + extra + '" points="' + hexPts(x, y, R - 0.8) + '"/>');

          if (!inMist) {
            if (kind === 'mountain') {
              icons.push('<polygon class="stp-mtn" points="' + x.toFixed(1) + ',' + (y - 13).toFixed(1) + ' ' + (x - 9).toFixed(1) + ',' + (y + 3).toFixed(1) + ' ' + (x + 9).toFixed(1) + ',' + (y + 3).toFixed(1) + '"/>' +
                '<polygon class="stp-snow" points="' + x.toFixed(1) + ',' + (y - 13).toFixed(1) + ' ' + (x - 3.8).toFixed(1) + ',' + (y - 5.2).toFixed(1) + ' ' + (x + 3.8).toFixed(1) + ',' + (y - 5.2).toFixed(1) + '"/>');
            } else if (kind === 'forest' && !(idx === 1 && c === 2 && r === 2)) {
              icons.push(drawPine(x, y - 4.5));
            }
          } else {
            icons.push('<text x="' + x.toFixed(1) + '" y="' + (y + 1).toFixed(1) + '" class="stp-coord-muted">mist</text>');
          }

          // Draw clean coordinates on non-channel tiles + (3,0) river head above stream
          var isChannel = (c === 4 && r >= 1) || (c === 1 && r === 2 && idx < 3);
          if (!isChannel) {
            if (c === 3 && r === 0 && !inMist) {
              coords.push(coordAt(3, 0, -10.5, false));
            } else if (c === 2 && r === 1 && idx <= 1) {
              // Keep southern rim of (2,1) open for the shade arrow from (2,2)
              coords.push(coordAt(2, 1, -11.5, true));
            } else {
              var hi = (c === 1 && r === 2) || (c === 2 && r === 2 && idx < 3) ||
                       (idx === 2 && ((c === 3 && r === 1) || (c === 3 && r === 2) || (c === 3 && r === 3))) ||
                       (idx === 3 && c === 3 && r === 2);
              coords.push(coordAt(c, r, 15.2, hi));
            }
          }
        }
      }

      var rivPts = (idx === 3 ? [[4,2],[4,3],[4,4]] : [[3,0],[4,1],[4,2],[4,3],[4,4]])
        .map(function (p) { return cx(p[0]).toFixed(1) + ',' + cy(p[0], p[1]).toFixed(1); }).join(' ');
      var rivSvg = '<polyline fill="none" class="stp-riv-bed" points="' + rivPts + '"/><polyline fill="none" class="stp-riv-flow" points="' + rivPts + '"/>';

      if (idx === 0) {
        over.push(drawCabin(cx(1), cy(1, 2)));
        over.push(pillAt(2, 2, 'sapling', 'stp-tag-amber', -3.5));
        over.push(pillAt(2, 1, 'garden', 'stp-tag-green', 2.5));
        over.push('<polygon points="' + hexPts(cx(1), cy(1, 3), R - 3) + '" fill="none" class="stp-ok-line"/>');
        over.push('<text x="' + cx(1).toFixed(1) + '" y="' + (cy(1, 3) + 0.5).toFixed(1) + '" class="stp-coord-lbl">door</text>');
        legEl.innerHTML = '<span>Amber: NE sapling (2,2)</span><span>Green: watered garden (2,1)</span>';
      } else if (idx === 1) {
        over.push(drawCabin(cx(1), cy(1, 2)));
        over.push(drawPine(cx(2), cy(2, 2) - 9));
        over.push(pillAt(2, 2, 'pine', 'stp-tag-red', 3.5));
        over.push('<line x1="' + cx(2).toFixed(1) + '" y1="' + (cy(2, 2) - 22).toFixed(1) + '" x2="' + cx(2).toFixed(1) + '" y2="' + (cy(2, 1) + 11).toFixed(1) + '" class="stp-sever-line"/>');
        over.push(pillAt(2, 1, 'shaded!', 'stp-tag-red', 2.5));
        legEl.innerHTML = '<span><i class="stp-dot stp-dot-shade"></i>Pine at (2,2) shades garden at (2,1)</span>';
      } else if (idx === 2) {
        var rdPts = [
          (cx(1) + 11).toFixed(1) + ',' + (cy(1, 2) - 1).toFixed(1),
          cx(2).toFixed(1) + ',' + (cy(2, 3) - 3).toFixed(1),
          cx(3).toFixed(1) + ',' + (cy(3, 2) - 3).toFixed(1)
        ].join(' ');
        roads.push('<polyline fill="none" class="stp-road-out" points="' + rdPts + '"/><polyline fill="none" class="stp-road-in" points="' + rdPts + '"/>');
        over.push(drawCabin(cx(1), cy(1, 2)));
        over.push(pillAt(3, 1, 'garden 1', 'stp-tag-green', -3.5));
        over.push(pillAt(3, 3, 'garden 2', 'stp-tag-green', -3.5));
        over.push('<polygon points="' + hexPts(cx(1), cy(1, 3), R - 3) + '" fill="none" class="stp-ok-line"/>');
        over.push('<text x="' + cx(1).toFixed(1) + '" y="' + (cy(1, 3) + 0.5).toFixed(1) + '" class="stp-coord-lbl">door</text>');
        legEl.innerHTML = '<span><i class="stp-dot stp-dot-road"></i>Road via (3,2)</span><span>Unshaded gardens (3,1) &amp; (3,3)</span>';
      } else {
        over.push('<line x1="' + cx(1).toFixed(1) + '" y1="' + (cy(1, 2) - 10).toFixed(1) + '" x2="' + cx(1).toFixed(1) + '" y2="' + (cy(1, 1) + 24).toFixed(1) + '" class="stp-west-stub"/>');
        over.push('<line x1="' + cx(3).toFixed(1) + '" y1="' + (cy(3, 2) - 10).toFixed(1) + '" x2="' + cx(3).toFixed(1) + '" y2="' + (cy(3, 1) + 24).toFixed(1) + '" class="stp-west-stub"/>');
        over.push(pillAt(1, 2, '? explore', 'stp-tag-blue', -3.5));
        over.push(pillAt(3, 2, '? explore', 'stp-tag-blue', -3.5));
        var hx4 = cx(2), hy4 = cy(2, 3) - 3.5;
        over.push('<g transform="translate(' + hx4.toFixed(1) + ',' + hy4.toFixed(1) + ')"><circle cx="0" cy="0" r="6.8" class="stp-hermit-halo"/><circle cx="0" cy="-1.9" r="2.8" class="stp-hermit-head"/><path d="M -3.8 4.2 C -3.8 0.8, 3.8 0.8, 3.8 4.2 Z" class="stp-hermit-body"/></g>');
        legEl.innerHTML = '<span>Blue: explore pins at (1,2), (3,2)</span><span>Gray: unrevealed mist</span>';
      }

      svgEl.innerHTML = '<g>' + hexes.join('') + '</g>' + rivSvg + '<g>' + roads.join('') + '</g><g>' + icons.join('') + '</g><g>' + coords.join('') + '</g><g>' + over.join('') + '</g>';
      titleEl.textContent = s.title;
      p1El.textContent = s.p1;
      p2El.textContent = s.p2;
    }

    wireDeckControls(root, SLIDES.length, renderSlide);
  }

  // =========================================================================
  // PART 2, DECK C: Five-Pass 2.5D Canvas Compositor (#solitude-deck-layers)
  // =========================================================================
  function mountLayersDeck(root) {
    if (!root) return;

    function svgBakedBugs() {
      return '<div class="stp-split stp-split-3">' +
        splitCard('0 0 212 166',
          '<text x="106" y="20" class="stp-g-hdr" text-anchor="middle">1. 60-deg rotation tips props</text>' +
          '<polygon points="' + hexPts(106, 84, 41, 0.88) + '" class="stp-hex stp-hex-grass"/>' +
          '<g transform="translate(106,84) rotate(60)">' +
            '<rect x="-3" y="6" width="6" height="10" class="stp-wood"/>' +
            '<polygon points="0,-23 -15,8 15,8" class="stp-pine-d"/>' +
          '</g>' +
          '<text x="106" y="142" class="stp-g-val-red" text-anchor="middle">Baked tree &amp; shadow tilt sideways</text>' +
          '<text x="106" y="157" class="stp-g-muted" text-anchor="middle">when rotating river/coast edges</text>'
        ) +
        splitCard('0 0 212 166',
          '<text x="106" y="20" class="stp-g-hdr" text-anchor="middle">2. Tabletop tilt squashes walls</text>' +
          '<polygon points="' + hexPts(106, 86, 41, 0.72) + '" class="stp-hex stp-hex-grass"/>' +
          '<g transform="translate(106,88) scale(1.15,0.62)">' +
            '<rect x="-15" y="-4" width="30" height="18" rx="2" class="stp-cabin-wall"/>' +
            '<polygon points="-18,-4 0,-20 18,-4" class="stp-cabin-roof"/>' +
          '</g>' +
          '<text x="106" y="142" class="stp-g-val-red" text-anchor="middle">0.88 ground squash flattens cabin</text>' +
          '<text x="106" y="157" class="stp-g-muted" text-anchor="middle">and clips tall roofs at north edge</text>'
        ) +
        splitCard('0 0 212 166',
          '<text x="106" y="20" class="stp-g-hdr" text-anchor="middle">3. Seams &amp; grid wallpaper</text>' +
          '<polygon points="' + hexPts(82, 78, 26, 0.88) + '" fill="#c7df83" stroke="#ef4444" stroke-width="1.4" stroke-dasharray="3 2"/>' +
          '<polygon points="' + hexPts(122, 99, 26, 0.88) + '" fill="#c7df83" stroke="#ef4444" stroke-width="1.4" stroke-dasharray="3 2"/>' +
          '<polygon points="' + hexPts(122, 57, 26, 0.88) + '" fill="#c7df83" stroke="#ef4444" stroke-width="1.4" stroke-dasharray="3 2"/>' +
          '<text x="106" y="142" class="stp-g-val-red" text-anchor="middle">Hairline cracks between PNGs</text>' +
          '<text x="106" y="157" class="stp-g-muted" text-anchor="middle">plus visible meadow tile repeat</text>'
        ) +
      '</div>';
    }

    function svgRimAndWash() {
      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-hdr" text-anchor="middle">Pass 1: Board rim &amp; 1.016x seam fill</text>' +
          '<polygon points="' + hexPts(160, 108, 54, 0.86) + '" fill="#856a4b" opacity="0.85"/>' +
          '<polygon points="' + hexPts(160, 96, 55, 0.86) + '" class="stp-hex stp-hex-grass"/>' +
          '<text x="160" y="92" class="stp-g-lbl" text-anchor="middle">1.016x solid fill</text>' +
          '<text x="160" y="107" class="stp-g-txt" text-anchor="middle">hides border gaps</text>' +
          '<text x="160" y="170" class="stp-g-muted" text-anchor="middle">Shifted earthen/ocean rim gives tiles thickness</text>'
        ) +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-hdr" text-anchor="middle">Pass 2: Tilted ground (0.88y) + wide wash</text>' +
          '<polygon points="' + hexPts(116, 88, 31, 0.88) + '" class="stp-hex stp-hex-grass"/>' +
          '<polygon points="' + hexPts(163, 112, 31, 0.88) + '" class="stp-hex stp-hex-grass"/>' +
          '<polygon points="' + hexPts(163, 64, 31, 0.88) + '" class="stp-hex stp-hex-sand"/>' +
          '<polygon points="' + hexPts(210, 88, 31, 0.88) + '" class="stp-hex stp-hex-grass"/>' +
          '<ellipse cx="163" cy="90" rx="70" ry="38" fill="#498b4c" fill-opacity="0.18" stroke="#16a34a" stroke-width="1.2" stroke-dasharray="4 3"/>' +
          '<text x="160" y="154" class="stp-g-val-green" text-anchor="middle">2.6x-3.8x color washes (~10% opacity)</text>' +
          '<text x="160" y="170" class="stp-g-muted" text-anchor="middle">Drift across borders; shift to frost blues in winter</text>'
        ) +
      '</div>';
    }

    function svgPainterSweep() {
      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-hdr" text-anchor="middle">Pass 3: Back-to-front screen-y stack</text>' +
          '<line x1="36" y1="62" x2="284" y2="62" class="stp-c-grid"/>' +
          '<text x="40" y="57" class="stp-c-lbl">y = 120</text>' +
          '<line x1="36" y1="106" x2="284" y2="106" class="stp-c-grid"/>' +
          '<text x="40" y="101" class="stp-c-lbl">y = 164</text>' +
          '<line x1="36" y1="150" x2="284" y2="150" class="stp-c-grid"/>' +
          '<text x="40" y="145" class="stp-c-lbl">y = 212</text>' +
          '<polygon points="' + hexPts(176, 62, 33, 0.85) + '" class="stp-hex stp-hex-grass"/>' +
          '<polygon points="' + hexPts(176, 106, 33, 0.85) + '" class="stp-hex stp-hex-grass"/>' +
          '<polygon points="' + hexPts(176, 150, 33, 0.85) + '" class="stp-hex stp-hex-grass"/>' +
          '<rect x="173.5" y="62" width="5" height="8.5" class="stp-wood"/>' +
          '<polygon points="176,32 159,64 193,64" class="stp-pine-d"/>' +
          '<polygon points="176,25 163,49 189,49" class="stp-pine-l"/>' +
          '<g transform="translate(176,102)">' +
            '<circle cx="0" cy="0" r="10" class="stp-hermit-halo"/>' +
            '<circle cx="0" cy="-2.8" r="4" class="stp-hermit-head"/>' +
            '<path d="M -5.5 6.2 C -5.5 1.1, 5.5 1.1, 5.5 6.2 Z" class="stp-hermit-body"/>' +
          '</g>' +
          '<rect x="173.5" y="152" width="5" height="8.5" class="stp-wood"/>' +
          '<polygon points="176,118 159,154 193,154" class="stp-pine-d"/>' +
          '<polygon points="176,110 163,137 189,137" class="stp-pine-l"/>'
        ) +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-hdr" text-anchor="middle">Sorted by screen y each frame</text>' +
          '<rect x="14" y="34" width="292" height="32" rx="5" class="stp-g-sub"/>' +
          '<text x="26" y="54" class="stp-g-val-blue">1. Draw north pine (y = 120)</text>' +
          '<rect x="14" y="74" width="292" height="32" rx="5" class="stp-g-sub"/>' +
          '<text x="26" y="94" class="stp-g-val-amber">2. Draw player (y = 164) in front of north pine</text>' +
          '<rect x="14" y="114" width="292" height="32" rx="5" class="stp-g-sub"/>' +
          '<text x="26" y="134" class="stp-g-val-green">3. Draw south pine (y = 212) over player\'s feet</text>' +
          '<text x="160" y="168" class="stp-g-muted" text-anchor="middle">Sprites stay 1:1 so crowns &amp; roofs never squash</text>'
        ) +
      '</div>';
    }

    function svgGroundedCradles() {
      function cradlePts(cx, cy, rad, sy) {
        var idxOrder = [5, 0, 1, 2, 3, 4];
        return idxOrder.map(function (i) {
          var a = (Math.PI / 3) * i;
          return (cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a) * sy).toFixed(1);
        }).join(' ');
      }
      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-val-red" text-anchor="middle">Full 6-edge outline (cuts tall sprites)</text>' +
          '<polygon points="' + hexPts(160, 110, 44, 0.86) + '" class="stp-hex stp-hex-grass"/>' +
          '<rect x="143" y="84" width="34" height="22" rx="2" class="stp-cabin-wall"/>' +
          '<polygon points="136,84 160,52 184,84" class="stp-cabin-roof"/>' +
          '<polygon points="' + hexPts(160, 110, 42, 0.86) + '" fill="none" stroke="#dc2626" stroke-width="2.8"/>' +
          '<text x="160" y="170" class="stp-g-txt" text-anchor="middle">Top edge (verts[4] -&gt; verts[5]) cuts through roof</text>'
        ) +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-val-green" text-anchor="middle">Pass 4: 5-edge bottom outline</text>' +
          '<polygon points="' + hexPts(160, 110, 44, 0.86) + '" class="stp-hex stp-hex-grass"/>' +
          '<rect x="143" y="84" width="34" height="22" rx="2" class="stp-cabin-wall"/>' +
          '<polygon points="136,84 160,52 184,84" class="stp-cabin-roof"/>' +
          '<polyline points="' + cradlePts(160, 110, 42, 0.86) + '" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<text x="160" y="170" class="stp-g-txt" text-anchor="middle">Skips top edge; rounded ends hug the grass</text>'
        ) +
      '</div>';
    }

    function svgGlazeAndAtlases() {
      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-hdr" text-anchor="middle">Pass 5: Weather &amp; seasonal tints</text>' +
          '<polygon points="' + hexPts(116, 98, 34, 0.86) + '" class="stp-hex stp-hex-grass"/>' +
          '<polygon points="' + hexPts(168, 122, 34, 0.86) + '" class="stp-hex stp-hex-grass"/>' +
          '<polygon points="' + hexPts(168, 74, 34, 0.86) + '" class="stp-hex stp-hex-sand"/>' +
          '<line x1="54" y1="52" x2="124" y2="70" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-dasharray="10 6"/>' +
          '<line x1="72" y1="128" x2="142" y2="146" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-dasharray="10 6"/>' +
          '<line x1="184" y1="50" x2="254" y2="68" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-dasharray="10 6"/>' +
          '<text x="160" y="170" class="stp-g-txt" text-anchor="middle">Wind gusts, rain ripples, hint pins &amp; dusk fade</text>'
        ) +
        splitCard('0 0 320 184',
          '<text x="160" y="20" class="stp-g-hdr" text-anchor="middle">Packing 103 sprites (-91% download)</text>' +
          '<text x="16" y="54" class="stp-g-lbl">Before: 139 loose PNGs (36 unused)</text>' +
          '<rect x="16" y="62" width="288" height="22" rx="4" fill="#dc2626" fill-opacity="0.2" stroke="#dc2626" stroke-width="1.2"/>' +
          '<text x="296" y="77" class="stp-g-val-red" text-anchor="end">8,240 KB · 139 reqs</text>' +
          '<text x="16" y="112" class="stp-g-lbl">After: 3 padded WebP sprite sheets</text>' +
          '<rect x="16" y="120" width="32" height="22" rx="4" fill="#16a34a" fill-opacity="0.28" stroke="#16a34a" stroke-width="1.4"/>' +
          '<text x="58" y="135" class="stp-g-val-green">779 KB · 3 preloaded reqs</text>' +
          '<text x="16" y="158" class="stp-g-muted">Terrain &amp; fog (328 KB) · Upright props (341 KB)</text>' +
          '<text x="16" y="173" class="stp-g-muted">Flora + player (111 KB) · 4px cell padding</text>'
        ) +
      '</div>';
    }

    var SLIDES = [
      {
        pill: '1. Baked-in bugs',
        svg: svgBakedBugs(),
        title: '1. Three bugs from painting props directly onto hex tiles',
        txt: '60-degree edge rotations tipped trees and shadows sideways, the 0.88 board tilt flattened cabins, and anti-aliased PNG borders left hairline cracks across meadows.'
      },
      {
        pill: '2. Rim & ground',
        svg: svgRimAndWash(),
        title: '2. Pass 1-2: sealing seams underneath and drifting washes across borders',
        txt: 'An oversized 1.016x solid fill hides hairline gaps under rotated ground tiles, while wide ~10% opacity washes (frost blue in winter) break up grid repetition.'
      },
      {
        pill: '3. Upright sprites',
        svg: svgPainterSweep(),
        title: '3. Pass 3: sorting 1:1 trees, cabins, and the player by screen y',
        txt: 'Cabins, pines, and peaks draw at 1:1 aspect ratio so crowns overhang northern edges un-squashed, with the player interleaved by screen y to walk behind southern trees.'
      },
      {
        pill: '4. Selection rings',
        svg: svgGroundedCradles(),
        title: '4. Pass 4: skipping the top edge so selection rings hug the grass',
        txt: 'A full 6-sided outline cuts straight through cabin roofs. Skipping the top edge on tall tiles keeps the rounded 5-edge selection ring grounded on the meadow.'
      },
      {
        pill: '5. Weather & sheets',
        svg: svgGlazeAndAtlases(),
        title: '5. Pass 5 tints and packing 103 sprites into three WebP sheets',
        txt: 'Seasonal tints, wind gusts, and dusk fades finish the frame. Pruning 36 leftover PNGs and packing 103 padded sprites into 3 WebP sheets cut cold-load art from 8.24 MB to 779 KB (-91%).'
      }
    ];

    root.innerHTML = deckHeaderHtml(
      'Drawing a 2.5D island frame in five passes',
      'Baked-in tile bugs and each pass of the separated &lt;canvas&gt; renderer',
      SLIDES
    ) +
    '<div class="stp-wide-stage l2-vis"></div>' +
    '<div class="stp-caption-card">' +
      '<div class="stp-slide-title l2-title"></div>' +
      '<p class="stp-p l2-txt"></p>' +
    '</div>';

    var visEl = root.querySelector('.l2-vis');
    var titleEl = root.querySelector('.l2-title');
    var txtEl = root.querySelector('.l2-txt');

    function renderSlide(idx, pills) {
      syncPills(pills, idx);
      var s = SLIDES[idx];
      visEl.innerHTML = s.svg;
      titleEl.textContent = s.title;
      txtEl.textContent = s.txt;
    }

    wireDeckControls(root, SLIDES.length, renderSlide);
  }

  // =========================================================================
  // PART 3, DECK D: December 3 Medium Case Study (#solitude-deck-dec3)
  // =========================================================================
  function mountDec3Deck(root) {
    if (!root) return;

    var TILES = {
      '10,6':'forest','10,7':'forest','10,8':'forest','10,9':'forest','10,10':'grass','10,11':'grass','10,12':'dune','10,13':'sand','10,14':'coast','10,4':'grass','10,5':'grass',
      '11,4':'forest','12,4':'forest','13,4':'dune','14,4':'dune','15,4':'dune','16,4':'sand','17,4':'coast','18,4':'ocean',
      '11,5':'mountain','12,5':'mountain','13,5':'mountain','14,5':'forest','15,5':'dune','16,5':'sand','17,5':'coast','18,5':'ocean',
      '11,6':'forest','12,6':'mountain','13,6':'mountain','14,6':'mountain','15,6':'dune','16,7':'sand','16,6':'sand','17,6':'coast','18,6':'ocean',
      '11,7':'forest','12,7':'grass','13,7':'spring','14,7':'mountain','15,7':'dune','17,7':'sand','18,7':'coast',
      '11,8':'pond','12,8':'grass','13,8':'stream','14,8':'grass','15,8':'grass','16,8':'dune','17,8':'dune','18,8':'coast',
      '11,9':'brush','12,9':'grass','13,9':'stream','14,9':'brush','15,9':'grass','16,9':'grass','17,9':'dune','18,9':'sand',
      '11,10':'grass','12,10':'berry','13,10':'grass','14,10':'stream','15,10':'berry','16,10':'grass','17,10':'grass','18,10':'dune',
      '11,11':'grass','12,11':'brush','13,11':'grass','14,11':'stream','15,11':'stream','16,11':'berry','17,11':'grass','18,11':'dune',
      '11,12':'dune','12,12':'dune','13,12':'dune','14,12':'grass','15,12':'stream','16,12':'grass','17,12':'dune','18,12':'dune',
      '11,13':'sand','12,13':'sand','13,13':'sand','14,13':'dune','15,13':'mouth','16,13':'dune','17,13':'tidepool','18,13':'sand',
      '11,14':'coast','12,14':'coast','13,14':'coast','14,14':'coast','15,14':'ocean','16,14':'coast','17,14':'driftwood','18,14':'driftwood'
    };

    var SC_EARLY = [185,270,290,302,379,519,711,976,973,1074,1281,1313,1342,1410,1458,1502,1525,1602,1594,1574,1641,1666,1701,1726,1736,1771,1831,1838];
    var SC_PINNED = [60,84,66,266,431,460,533,534,486,546,722,1199,1480,1575,1658,1717,1824,1851,1868,1785,1857,1899,1942,2045,2080,2125,2161,2337];
    var SC_V3 = [195,222,337,499,545,791,868,1087,1151,1126,1231,1283,1363,1431,1489,1877,1921,1861,1979,2086,2069,2096,2136,2191,2231,2236,2566,2631];

    var SLIDES = [
      {
        pill: '1. Wood divide',
        day: 1,
        hermit: [18, 14],
        builds: [], roads: [], westStub: false,
        severBridge: false, northDetour: false,
        readout: 'East bank: 5 loose wood · West bank: 21 pine woods',
        title: '1. Day 1: a sharp wood divide across the river',
        p1: 'Landing at (18,14) with 2 driftwood in your satchel, the starting east bank has zero pine trees - just 5 loose wood total - while 21 pine forests and the sheltered (12,8) cabin site sit across the river.',
        p2: 'Short-sighted search sees quick points in building a 2-wood garden and spends its starting driftwood locally, leaving itself short of the 3 wood needed to bridge the river.'
      },
      {
        pill: '2. Beach camp (1,838)',
        day: 12,
        hermit: [12, 8],
        builds: [
          { c: 17, r: 11, kind: 'camp', tag: 'camp' },
          { c: 16, r: 12, kind: 'garden', tag: 'garden' },
          { c: 16, r: 10, kind: 'shed', tag: 'shed' },
          { c: 15, r: 9, kind: 'garden', tag: 'garden' },
          { c: 14, r: 9, kind: 'blocker', tag: 'garden' },
          { c: 14, r: 8, kind: 'blocker', tag: 'vane' },
          { c: 13, r: 8, kind: 'bridge', tag: 'bridge' }
        ],
        roads: [[[17,11],[17,10],[17,9],[16,9],[15,8]]],
        westStub: true, severBridge: true, northDetour: false,
        readout: 'D12: 11 wood stored at camp, no road to (12,8)',
        title: '2. Old beach camp: blocking its own bridge road (1,838)',
        p1: 'After spending 2 wood on camp (17,11) and 2 on garden (16,12), it runs out of wood for a bridge and wastes Days 3-8 planting and chopping its own saplings.',
        p2: 'By Day 12 it owns 11 wood at camp, yet builds on (14,9) and (14,8), which block both east tiles to the bridge (13,8). With a 3-slot satchel and no road to haul camp wood, the 5-wood cabin at (12,8) cannot be built.'
      },
      {
        pill: '3. Inland camp (2,337)',
        day: 12,
        hermit: [12, 8],
        builds: [
          { c: 16, r: 12, kind: 'garden', tag: 'garden' },
          { c: 14, r: 8, kind: 'garden', tag: 'garden' },
          { c: 14, r: 9, kind: 'garden', tag: 'garden' },
          { c: 12, r: 4, kind: 'blocker', tag: 'vane' },
          { c: 12, r: 8, kind: 'cabin', tag: 'cabin' }
        ],
        roads: [],
        westStub: false, severBridge: false, northDetour: true,
        readout: '10 nights without camp + unreachable wind vane',
        title: '3. Old inland camp: a 10-day hike around the peaks (2,337)',
        p1: 'Also short of bridge wood after a Day-1 garden, this opening hikes 16 steps north around the mountains - sleeping rough for 10 nights to camp on (12,8) and upgrade in place for 3 wood.',
        p2: 'On Day 7 along that northern hike, straight-line distance tricks it into placing a wind vane at (12,4) behind the peaks, outside 6-tile road reach (-290 bonus pts, 10/12 Charter).'
      },
      {
        pill: '4. My run (2,496)',
        day: 6,
        hermit: [14, 12],
        builds: [
          { c: 17, r: 11, kind: 'camp', tag: 'camp' },
          { c: 15, r: 12, kind: 'bridge', tag: 'bridge' }
        ],
        roads: [[[17,11],[16,12],[15,12],[14,12]]],
        westStub: false, severBridge: false, northDetour: false,
        readout: 'My run: 2,496 pts vs. old Oracle 2,337',
        title: '4. How my 2,496 run beat old Oracle',
        p1: 'Playing the daily seed myself, I pitched a Day-1 beach camp at (17,11) for cheap suppers and storage, then held onto the next 3 wood strictly for a bridge.',
        p2: 'Bridging (15,12) in the first few days linked a stone road across the river and opened all 21 west-bank pine forests right away - skipping sapling farming and the 10-day mountain detour.'
      },
      {
        pill: '5. Updated v3 (2,631)',
        day: 28,
        hermit: [12, 8],
        builds: [
          { c: 17, r: 11, kind: 'camp', tag: 'camp' },
          { c: 15, r: 12, kind: 'bridge', tag: 'bridge' },
          { c: 16, r: 10, kind: 'shed', tag: 'shed' },
          { c: 15, r: 9, kind: 'garden', tag: 'garden' },
          { c: 14, r: 9, kind: 'garden', tag: 'garden' },
          { c: 13, r: 8, kind: 'bridge', tag: 'bridge' },
          { c: 12, r: 7, kind: 'good', tag: 'vane' },
          { c: 12, r: 8, kind: 'cabin', tag: 'cabin' }
        ],
        roads: [
          [[17,11],[16,12],[15,12],[14,12]],
          [[17,11],[17,10],[17,9],[16,9],[15,8],[14,8],[13,8],[12,9],[12,8]]
        ],
        westStub: false, severBridge: false, northDetour: false,
        readout: 'D28: Updated Oracle 2,631 (12/12) · My run 2,496',
        title: '5. Local wood checks and open bridge approaches (2,631)',
        p1: 'Seeing <= 1 reachable forest across 7 AP of walking, v3 holds optional 2-wood builds until 3 wood is saved - camping on Day 1 and bridging (15,12) on Day 4.',
        p2: 'Keeping (14,8) clear beside bridge (13,8) preserves an unbroken stone road to cabin (12,8), and road-distance scoring places the vane at (12,7) for a full 12/12 clear (2,631 pts).'
      }
    ];

    var R = 17.2, DX = 1.5 * R, DY = Math.sqrt(3) * R;
    function hexX(c) { return 42 + (c - 10) * DX; }
    function hexY(c, r) { return 38 + (r - 4) * DY + ((c % 2 === 1) ? DY * 0.5 : 0); }

    var baseHexSvg = [], terrainIcons = [];
    for (var r = 4; r <= 14; r++) {
      for (var c = 10; c <= 18; c++) {
        var kind = TILES[c + ',' + r] || 'grass';
        var x = hexX(c), y = hexY(c, r);
        baseHexSvg.push('<polygon class="stp-hex stp-hex-' + kind + ' d1-h-' + c + '-' + r + '" points="' + hexPts(x, y, R - 0.5) + '"/>');
        var ico = '';
        if (kind === 'mountain') {
          ico =
            '<polygon class="stp-mtn" points="' + x.toFixed(1) + ',' + (y - 8).toFixed(1) + ' ' + (x - 7.5).toFixed(1) + ',' + (y + 5.8).toFixed(1) + ' ' + (x + 7.5).toFixed(1) + ',' + (y + 5.8).toFixed(1) + '"/>' +
            '<polygon class="stp-snow" points="' + x.toFixed(1) + ',' + (y - 8).toFixed(1) + ' ' + (x - 3.2).toFixed(1) + ',' + (y - 1.8).toFixed(1) + ' ' + (x + 3.2).toFixed(1) + ',' + (y - 1.8).toFixed(1) + '"/>';
        } else if (kind === 'forest') {
          ico =
            '<rect x="' + (x - 1.2).toFixed(1) + '" y="' + (y + 3).toFixed(1) + '" width="2.4" height="3.6" class="stp-wood"/>' +
            '<polygon class="stp-pine-d" points="' + x.toFixed(1) + ',' + (y - 8).toFixed(1) + ' ' + (x - 6).toFixed(1) + ',' + (y + 3).toFixed(1) + ' ' + (x + 6).toFixed(1) + ',' + (y + 3).toFixed(1) + '"/>' +
            '<polygon class="stp-pine-l" points="' + x.toFixed(1) + ',' + (y - 10.2).toFixed(1) + ' ' + (x - 4.4).toFixed(1) + ',' + (y - 1).toFixed(1) + ' ' + (x + 4.4).toFixed(1) + ',' + (y - 1).toFixed(1) + '"/>';
        } else if (kind === 'pond' || kind === 'spring' || kind === 'tidepool') {
          ico = '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="6.5" ry="4.4" class="stp-pond"/>';
        } else if (kind === 'berry') {
          ico =
            '<circle cx="' + (x - 2.5).toFixed(1) + '" cy="' + (y + 1).toFixed(1) + '" r="2.8" class="stp-pine-d"/>' +
            '<circle cx="' + (x + 2.5).toFixed(1) + '" cy="' + (y + 1).toFixed(1) + '" r="2.8" class="stp-pine-l"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + (y - 1.8).toFixed(1) + '" r="1.1" fill="#ef4444"/>';
        } else if (kind === 'driftwood') {
          ico =
            '<line x1="' + (x - 5.2).toFixed(1) + '" y1="' + (y + 2.5).toFixed(1) + '" x2="' + (x + 5.2).toFixed(1) + '" y2="' + (y - 2).toFixed(1) + '" stroke="#92400e" stroke-width="2.2" stroke-linecap="round"/>' +
            '<line x1="' + (x - 3.5).toFixed(1) + '" y1="' + (y - 2).toFixed(1) + '" x2="' + (x + 4.5).toFixed(1) + '" y2="' + (y + 2.5).toFixed(1) + '" stroke="#b45309" stroke-width="1.8" stroke-linecap="round"/>';
        }
        if (ico) terrainIcons.push('<g class="d1-ico d1-ico-' + c + '-' + r + '">' + ico + '</g>');
      }
    }

    var riverPts = [[13,7],[13,8],[13,9],[14,10],[14,11],[15,11],[15,12],[15,13],[15,14]]
      .map(function (p) { return hexX(p[0]).toFixed(1) + ',' + hexY(p[0], p[1]).toFixed(1); }).join(' ');

    var x12_8 = hexX(12), y12_8 = hexY(12, 8);
    var x18_14 = hexX(18), y18_14 = hexY(18, 14);

    root.innerHTML = deckHeaderHtml(
      'December 3 Medium: resource divide and bridge corridors',
      'Improving the oracle',
      SLIDES
    ) +
    '<div class="stp-body">' +
      '<div class="stp-map-wrap">' +
        '<svg class="stp-map-svg" viewBox="0 0 292 384" xmlns="http://www.w3.org/2000/svg">' +
          '<g>' + baseHexSvg.join('') + '</g>' +
          '<polyline fill="none" class="stp-riv-bed" points="' + riverPts + '"/>' +
          '<polyline fill="none" class="stp-riv-flow" points="' + riverPts + '"/>' +
          '<g>' + terrainIcons.join('') + '</g>' +
          '<polygon points="' + hexPts(x12_8, y12_8, R - 1.5) + '" fill="none" class="stp-plan-ring"/>' +
          '<g class="d1-roads"></g>' +
          '<g class="d1-routes"></g>' +
          '<g class="d1-lbl-12-8">' +
            '<rect x="' + (x12_8 - 12).toFixed(1) + '" y="' + (y12_8 + 6.5).toFixed(1) + '" width="24" height="9.2" rx="2.5" class="stp-lbl-bg"/>' +
            '<text x="' + x12_8.toFixed(1) + '" y="' + (y12_8 + 13.2).toFixed(1) + '" class="stp-coord-lbl">(12,8)</text>' +
          '</g>' +
          '<rect x="' + (x18_14 - 13).toFixed(1) + '" y="' + (y18_14 + 16.5).toFixed(1) + '" width="26" height="9.2" rx="2.5" class="stp-lbl-bg"/>' +
          '<text x="' + x18_14.toFixed(1) + '" y="' + (y18_14 + 23.2).toFixed(1) + '" class="stp-coord-muted">(18,14)</text>' +
          '<g class="d1-builds"></g>' +
          '<g class="stp-hermit-g" style="transform:translate(' + x18_14.toFixed(1) + 'px,' + y18_14.toFixed(1) + 'px)">' +
            '<circle cx="0" cy="0" r="6.8" class="stp-hermit-halo"/>' +
            '<circle cx="0" cy="-1.9" r="2.8" class="stp-hermit-head"/>' +
            '<path d="M -3.8 4.2 C -3.8 0.8, 3.8 0.8, 3.8 4.2 Z" class="stp-hermit-body"/>' +
          '</g>' +
        '</svg>' +
        '<div class="stp-map-legend">' +
          '<span><i class="stp-dot stp-dot-road"></i>0-AP stone road</span>' +
          '<span><i class="stp-dot stp-dot-plan"></i>Sheltered cabin site (12,8)</span>' +
        '</div>' +
      '</div>' +
      '<div class="stp-side">' +
        '<div class="stp-story">' +
          '<div class="stp-slide-title"></div>' +
          '<p class="stp-p d1-p1"></p>' +
          '<p class="stp-p d1-p2"></p>' +
        '</div>' +
        '<div class="stp-chart-card">' +
          '<div class="stp-chart-hdr"><span>28-day score curves</span><span class="stp-score-readout"></span></div>' +
          '<svg class="stp-chart-svg" viewBox="0 0 360 116" xmlns="http://www.w3.org/2000/svg"></svg>' +
        '</div>' +
      '</div>' +
    '</div>';

    function q(sel) { return root.querySelector(sel); }
    var roadsG = q('.d1-roads'), routesG = q('.d1-routes'), buildsG = q('.d1-builds'), hermitG = q('.stp-hermit-g');
    var titleEl = q('.stp-slide-title');
    var p1El = q('.d1-p1'), p2El = q('.d1-p2'), lbl12_8 = q('.d1-lbl-12-8');
    var chartSvg = q('.stp-chart-svg'), readoutEl = q('.stp-score-readout');

    function renderChart(dayCap, idx) {
      var x0 = 28, x1 = 286, y0 = 98, y1 = 22;
      function sx(d) { return (x0 + ((d - 1) / 27) * (x1 - x0)).toFixed(1); }
      function sy(v) { return (y0 - (v / 2800) * (y0 - y1)).toFixed(1); }
      function poly(arr) {
        var out = [];
        for (var i = 0; i < 28; i++) out.push(sx(i + 1) + ',' + sy(arr[i]));
        return out.join(' ');
      }
      var yHum = sy(2496);
      var xCur = sx(dayCap);
      var dayAnchor = dayCap <= 3 ? 'start' : (dayCap >= 25 ? 'end' : 'middle');

      // Highlight only the curve being discussed on this slide (Slide 1 shows all four calmly)
      var focusEar = idx === 1;
      var focusPin = idx === 2;
      var focusHum = idx === 3;
      var focusV3  = idx === 4;
      var overview = idx === 0;

      var earLine = '<polyline fill="none" class="' + (focusEar ? 'stp-c-ear' : 'stp-c-ghost-ear') + '"' + (overview ? ' style="stroke-opacity:0.55"' : '') + ' points="' + poly(SC_EARLY) + '"/>';
      var pinLine = '<polyline fill="none" class="' + (focusPin ? 'stp-c-pin' : 'stp-c-ghost-pin') + '"' + (overview ? ' style="stroke-opacity:0.55"' : '') + ' points="' + poly(SC_PINNED) + '"/>';
      var humLine = '<line x1="' + x0 + '" y1="' + yHum + '" x2="' + x1 + '" y2="' + yHum + '" class="' + (focusHum ? 'stp-c-hum' : 'stp-c-ghost-hum') + '"' + (overview ? ' style="stroke-opacity:0.6"' : '') + '/>';
      var v3Line  = '<polyline fill="none" class="' + (focusV3 ? 'stp-c-v3' : 'stp-c-ghost-v3') + '"' + (overview ? ' style="stroke-opacity:0.55"' : '') + ' points="' + poly(SC_V3) + '"/>';

      // Draw dimmed curves first, then the active curve + endpoint dot on top
      var layers = [];
      if (!focusEar) layers.push(earLine);
      if (!focusPin) layers.push(pinLine);
      if (!focusHum) layers.push(humLine);
      if (!focusV3)  layers.push(v3Line);
      if (focusEar) layers.push(earLine + '<circle cx="' + x1 + '" cy="' + sy(1838) + '" r="3.2" class="stp-c-dot-ear"/>');
      if (focusPin) layers.push(pinLine + '<circle cx="' + x1 + '" cy="' + sy(2337) + '" r="3.2" class="stp-c-dot-pin"/>');
      if (focusHum) layers.push(humLine + '<circle cx="' + x1 + '" cy="' + yHum + '" r="3.2" class="stp-c-dot-amber"/>');
      if (focusV3)  layers.push(v3Line  + '<circle cx="' + x1 + '" cy="' + sy(2631) + '" r="3.4" class="stp-c-dot-v3"/>');

      // Right-margin curve labels (spaced cleanly so none ever touch)
      function endLbl(y, txt, activeCls) {
        var cls = activeCls ? activeCls : 'stp-c-lbl';
        return '<text x="292" y="' + y + '" class="' + cls + '" style="font-size:8px">' + txt + '</text>';
      }

      chartSvg.innerHTML =
        '<line x1="' + x0 + '" y1="' + sy(1000) + '" x2="' + x1 + '" y2="' + sy(1000) + '" class="stp-c-grid"/>' +
        '<line x1="' + x0 + '" y1="' + sy(2000) + '" x2="' + x1 + '" y2="' + sy(2000) + '" class="stp-c-grid"/>' +
        '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '" class="stp-c-axis"/>' +
        '<text x="' + (x0 - 4) + '" y="' + (+sy(1000) + 3) + '" class="stp-c-lbl" text-anchor="end">1k</text>' +
        '<text x="' + (x0 - 4) + '" y="' + (+sy(2000) + 3) + '" class="stp-c-lbl" text-anchor="end">2k</text>' +
        '<line x1="' + xCur + '" y1="16" x2="' + xCur + '" y2="' + y0 + '" class="stp-c-playhead"/>' +
        '<text x="' + xCur + '" y="11.5" class="stp-c-playhead-lbl" text-anchor="' + dayAnchor + '">Map: Day ' + dayCap + '</text>' +
        layers.join('') +
        endLbl(27, '2,631 v3', focusV3 ? 'stp-g-num-green' : '') +
        endLbl(39, '2,496 me', focusHum ? 'stp-g-num-amber' : '') +
        endLbl(51, '2,337 inland', focusPin ? 'stp-g-val-blue' : '') +
        endLbl(63, '1,838 beach', focusEar ? 'stp-g-num-red' : '') +
        '<text x="' + sx(1) + '" y="111" class="stp-c-lbl">D1</text>' +
        '<text x="' + sx(8) + '" y="111" class="stp-c-lbl" text-anchor="middle">D8</text>' +
        '<text x="' + sx(16) + '" y="111" class="stp-c-lbl" text-anchor="middle">D16</text>' +
        '<text x="' + sx(28) + '" y="111" class="stp-c-lbl" text-anchor="end">D28</text>';
    }

    function renderSlide(idx, pills) {
      syncPills(pills, idx);
      var s = SLIDES[idx];

      var prev = root.querySelectorAll('.is-blocker-hex, .is-cabin-hex, .is-good-hex');
      for (var k = 0; k < prev.length; k++) prev[k].classList.remove('is-blocker-hex', 'is-cabin-hex', 'is-good-hex');

      var allIcos = root.querySelectorAll('.d1-ico');
      for (var ic = 0; ic < allIcos.length; ic++) allIcos[ic].style.opacity = '1';
      var hermIco = q('.d1-ico-' + s.hermit[0] + '-' + s.hermit[1]);
      if (hermIco) hermIco.style.opacity = '0';

      var hasCabinAt12_8 = false;
      s.builds.forEach(function (b) {
        if (b.c === 12 && b.r === 8) hasCabinAt12_8 = true;
        var bIco = q('.d1-ico-' + b.c + '-' + b.r);
        if (bIco) bIco.style.opacity = '0';
      });

      var rSvg = '';
      s.roads.forEach(function (chain) {
        var pts = chain.map(function (p, pi) {
          var px = hexX(p[0]), py = hexY(p[0], p[1]);
          if (pi === chain.length - 1 && p[0] === 12 && p[1] === 8 && hasCabinAt12_8) py = y12_8 + 15.5;
          if (pi === 0 && p[0] === 17 && p[1] === 11 && chain.length > 1 && chain[1][0] === 16) { px -= 7; py += 3.5; }
          return px.toFixed(1) + ',' + py.toFixed(1);
        }).join(' ');
        rSvg += '<polyline fill="none" class="stp-road-out" points="' + pts + '"/><polyline fill="none" class="stp-road-in" points="' + pts + '"/>';
      });
      if (s.westStub) {
        var wp = [
          hexX(13).toFixed(1) + ',' + hexY(13, 8).toFixed(1),
          hexX(12).toFixed(1) + ',' + hexY(12, 9).toFixed(1),
          x12_8.toFixed(1) + ',' + (y12_8 + 16.5).toFixed(1)
        ].join(' ');
        rSvg += '<polyline fill="none" class="stp-west-stub" points="' + wp + '"/>';
      }
      roadsG.innerHTML = rSvg;

      var rtSvg = '';
      if (s.severBridge) {
        rtSvg += '<line x1="' + hexX(15).toFixed(1) + '" y1="' + hexY(15, 8).toFixed(1) + '" x2="' + hexX(13).toFixed(1) + '" y2="' + hexY(13, 8).toFixed(1) + '" class="stp-sever-line"/>';
      }
      if (s.northDetour) {
        var detHexes = [
          [18,14],[17,13],[17,12],[17,11],[17,10],[16,10],[16,9],[16,8],
          [15,7],[15,6],[15,5],[14,5],[13,4],[12,4],[11,4],[10,5],
          [10,6],[11,6],[11,7],[12,8]
        ];
        var detPts = detHexes.map(function (h) {
          return hexX(h[0]).toFixed(1) + ',' + hexY(h[0], h[1]).toFixed(1);
        }).join(' ');
        rtSvg += '<polyline fill="none" class="stp-sever-line" points="' + detPts + '"/>';
      }
      routesG.innerHTML = rtSvg;

      var bSvg = '';
      var hermitHasBuild = false;
      s.builds.forEach(function (b) {
        if (b.c === s.hermit[0] && b.r === s.hermit[1]) hermitHasBuild = true;
        var x = hexX(b.c), y = hexY(b.c, b.r);
        var tw = Math.max(28, b.tag.length * 4.7 + 6);
        var hEl = q('.d1-h-' + b.c + '-' + b.r);
        if (b.kind === 'blocker' && hEl) hEl.classList.add('is-blocker-hex');
        if (b.kind === 'cabin' && hEl) hEl.classList.add('is-cabin-hex');
        if (b.kind === 'good' && hEl) hEl.classList.add('is-good-hex');

        if (b.kind === 'camp') {
          var hasSwRoad = s.roads.some(function (ch) { return ch.length > 1 && ch[0][0] === 17 && ch[0][1] === 11 && ch[1][0] === 16; });
          var tx = (b.c === 17 && b.r === 11 && hasSwRoad) ? x + 10.5 : x;
          bSvg += '<g class="stp-pop"><polygon points="' + x.toFixed(1) + ',' + (y - 8).toFixed(1) + ' ' + (x - 7.5).toFixed(1) + ',' + (y + 4.5).toFixed(1) + ' ' + (x + 7.5).toFixed(1) + ',' + (y + 4.5).toFixed(1) + '" class="stp-camp-tent"/>' +
            '<rect x="' + (tx - tw / 2).toFixed(1) + '" y="' + (y + 5.2).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="9.2" rx="2.5" class="stp-tag-amber"/>' +
            '<text x="' + tx.toFixed(1) + '" y="' + (y + 11.8).toFixed(1) + '" class="stp-tag-txt">' + b.tag + '</text></g>';
        } else if (b.kind === 'cabin') {
          bSvg += '<g class="stp-pop"><rect x="' + (x - 7).toFixed(1) + '" y="' + (y - 2.5).toFixed(1) + '" width="14" height="8.2" rx="1.2" class="stp-cabin-wall"/>' +
            '<polygon points="' + (x - 8.2).toFixed(1) + ',' + (y - 2.5).toFixed(1) + ' ' + x.toFixed(1) + ',' + (y - 9.5).toFixed(1) + ' ' + (x + 8.2).toFixed(1) + ',' + (y - 2.5).toFixed(1) + '" class="stp-cabin-roof"/>' +
            '<rect x="' + (x - tw / 2).toFixed(1) + '" y="' + (y + 5.8).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="9.2" rx="2.5" class="stp-tag-blue"/>' +
            '<text x="' + x.toFixed(1) + '" y="' + (y + 12.4).toFixed(1) + '" class="stp-tag-txt">' + b.tag + '</text></g>';
        } else if (b.kind === 'bridge') {
          bSvg += '<g class="stp-pop"><rect x="' + (x - 8).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" width="16" height="8" rx="2" class="stp-bridge-plank"/></g>';
        } else if (b.kind === 'blocker') {
          var topPin = (b.c === 12 && b.r === 4);
          var by = topPin ? (y - 26.5) : (y - 5.5);
          bSvg += '<g class="stp-pop">' +
            (topPin ? '<line x1="' + x.toFixed(1) + '" y1="' + (by + 11.2).toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + (y - 3).toFixed(1) + '" stroke="#dc2626" stroke-width="1.5"/><circle cx="' + x.toFixed(1) + '" cy="' + (y - 3).toFixed(1) + '" r="2.6" class="stp-tag-red"/>' : '') +
            '<rect x="' + (x - tw / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + tw.toFixed(1) + '" height="11.2" rx="3" class="stp-tag-red"/>' +
            '<text x="' + x.toFixed(1) + '" y="' + (by + 7.5).toFixed(1) + '" class="stp-tag-txt">' + b.tag + '</text></g>';
        } else {
          var cls = b.kind === 'good' ? 'stp-tag-blue' : 'stp-tag-green';
          bSvg += '<g class="stp-pop"><rect x="' + (x - tw / 2).toFixed(1) + '" y="' + (y - 5.5).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="11" rx="2.5" class="' + cls + '"/>' +
            '<text x="' + x.toFixed(1) + '" y="' + (y + 2).toFixed(1) + '" class="stp-tag-txt">' + b.tag + '</text></g>';
        }
      });
      buildsG.innerHTML = bSvg;
      if (lbl12_8) lbl12_8.style.display = hasCabinAt12_8 ? 'none' : '';

      var onOpen12_8 = (!hermitHasBuild && s.hermit[0] === 12 && s.hermit[1] === 8);
      var hxPos = hexX(s.hermit[0]) + (hermitHasBuild ? -9.5 : 0);
      var hyPos = hexY(s.hermit[0], s.hermit[1]) + (hermitHasBuild ? -4.5 : (onOpen12_8 ? -4.5 : 0));
      hermitG.style.transform = 'translate(' + hxPos.toFixed(1) + 'px,' + hyPos.toFixed(1) + 'px)';

      titleEl.textContent = s.title;
      p1El.textContent = s.p1;
      p2El.textContent = s.p2;
      readoutEl.textContent = s.readout;
      renderChart(s.day, idx);
    }

    wireDeckControls(root, SLIDES.length, renderSlide);
  }

  // =========================================================================
  // PART 3, DECK E: Five Solver Iterations (#solitude-deck-iters)
  // =========================================================================
  function mountItersDeck(root) {
    if (!root) return;

    var V2_ORC = [2851,2496,2711, 2510,2687,2482, 2578,2542,2749, 2748,2412,2587, 2420,2634,2573, 2708,2839,2728, 2391,2337,2760];
    var V3_ORC = [2836,2671,2598, 2788,2732,2558, 2855,2730,2625, 2813,2772,2809, 2734,2669,2659, 2664,2834,2742, 2797,2631,2476];
    var V3_STR = [2181,2043,2016, 2746,2311,1833, 2855,2089,2286, 2200,2413,1745, 2326,2197,2636, 2060,2612,2491, 2411,1823,2437];

    var D7E_V3_STR = [8,124,124,284,548,859,979,1021,1051,1083,1138,1147,1206,1216,1231,1231,1246,1306,1340,1341,1382,1379,1483,1468,1453,1473,1525,1545];
    var D7E_V4_STR = [8,124,124,284,548,645,810,874,892,895,1287,1498,1571,1563,1557,1608,1591,1661,1651,1642,1643,1670,1722,1731,1761,1911,1938,2038];
    var D7E_V3_ORC = [11,105,142,216,477,874,1045,1299,1414,1659,1730,1803,1915,2018,2033,2088,2048,2128,2143,2160,2175,2215,2300,2245,2302,2342,2597,2712];
    var D7E_V4_ORC = [11,105,142,274,388,993,1035,1147,1303,1307,1563,1708,1823,1888,1923,2039,2067,2150,2167,2174,2189,2209,2244,2375,2435,2486,2521,2776];

    var V4W_V3_STR = [2546,1508,1584, 2201,2258,1945, 2300,2366,2311, 1545,2291,2318, 2522,1508,2398, 1834,1544,2173, 1816,2011,2741];
    var V4W_V4_STR = [2659,2303,2175, 2653,2393,2032, 2294,2311,2282, 2038,2544,2270, 2589,1550,2589, 1791,1969,2717, 2106,2353,2559];
    var V4W_V3_ORC = [2779,2711,2572, 2689,2512,2787, 2595,2411,2545, 2712,2641,2638, 2882,2825,2718, 2531,2441,2859, 2747,2831,2777];
    var V4W_V4_ORC = [2707,2815,2595, 2761,2494,2804, 2811,2854,2715, 2776,2799,2507, 2881,2856,2747, 2646,2441,2748, 2703,2791,2838];

    function graphicWidthVsDepth() {
      var clones = [
        ['berries -> driftwood -> garden', '+142'],
        ['driftwood -> berries -> garden', '+140'],
        ['berries -> garden -> driftwood', '+139'],
        ['berries -> driftwood -> tidepool', '+138'],
        ['tidepool -> berries -> garden', '+137'],
        ['driftwood -> tidepool -> berries', '+136']
      ].map(function (r, i) {
        var y = 38 + i * 22;
        return '<line x1="42" y1="102" x2="72" y2="' + (y + 8) + '" stroke="#d97706" stroke-width="1.1"/>' +
          '<rect x="74" y="' + y + '" width="234" height="17" rx="3.5" class="stp-g-sub"/>' +
          '<text x="81" y="' + (y + 11.8) + '" class="stp-g-txt">' + r[0] + '</text>' +
          '<text x="301" y="' + (y + 11.8) + '" class="stp-g-num-amber" text-anchor="end">' + r[1] + '</text>';
      }).join('');

      var depth = [2341,2414,2489,2536,2513];
      var width = [2430,2239,2489,2660,2793,2723,2830];
      var wLbls = ['W3','W6','W12','W24','W48','W96','W192'];
      function dy(v, y0, y1) { return (y0 - ((v - 2150) / 750) * (y0 - y1)).toFixed(1); }
      var dPts = depth.map(function (v, i) { return (26 + i * 67) + ',' + dy(v, 92, 42); }).join(' ');
      var wPts = width.map(function (v, i) { return (26 + i * 44.6).toFixed(1) + ',' + dy(v, 188, 136); }).join(' ');
      var dDots = depth.map(function (v, i) {
        var x = 26 + i * 67, y = dy(v, 92, 42);
        return '<circle cx="' + x + '" cy="' + y + '" r="3" class="stp-c-dot-amber"/>' +
          '<text x="' + x + '" y="' + (+y - 8.5) + '" class="stp-g-num-amber" text-anchor="middle">' + v + '</text>' +
          '<text x="' + x + '" y="104" class="stp-c-lbl" text-anchor="middle">' + (i + 1) + 'd</text>';
      }).join('');
      var wDots = width.map(function (v, i) {
        var x = (26 + i * 44.6).toFixed(1), y = dy(v, 188, 136);
        var dip = i === 1;
        var yOff = dip ? 12 : 9.5;
        return '<circle cx="' + x + '" cy="' + y + '" r="3" class="' + (dip ? 'stp-c-dot-ear' : 'stp-c-dot-v3') + '"/>' +
          '<text x="' + x + '" y="' + (+y - yOff) + '" class="' + (dip ? 'stp-g-num-red' : 'stp-g-num-green') + '" text-anchor="middle">' + v + '</text>' +
          '<text x="' + x + '" y="200" class="stp-c-lbl" text-anchor="middle">' + wLbls[i] + '</text>';
      }).join('');

      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 206',
          '<text x="12" y="19" class="stp-g-hdr">Shore reorderings fill a narrow beam (W = 6)</text>' +
          '<rect x="10" y="91" width="32" height="22" rx="4" class="stp-g-sub"/>' +
          '<text x="26" y="105.5" class="stp-g-lbl" text-anchor="middle">D1</text>' +
          clones +
          '<line x1="26" y1="113" x2="26" y2="184" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="3 2"/>' +
          '<line x1="26" y1="184" x2="72" y2="184" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="3 2"/>' +
          '<rect x="74" y="174" width="234" height="19" rx="3.5" fill="none" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 2"/>' +
          '<text x="81" y="187" class="stp-g-val-red">walk inland -&gt; cabin (12,8)</text>' +
          '<text x="301" y="187" class="stp-g-val-red" text-anchor="end">PRUNED</text>'
        ) +
        splitCard('0 0 320 206',
          '<text x="14" y="19" class="stp-g-hdr">Depth @ W=12 (flat) vs. width @ 3d (+591)</text>' +
          '<line x1="14" y1="92" x2="308" y2="92" class="stp-c-axis"/>' +
          '<polyline fill="none" class="stp-c-amber" points="' + dPts + '"/>' + dDots +
          '<line x1="14" y1="188" x2="308" y2="188" class="stp-c-axis"/>' +
          '<polyline fill="none" class="stp-c-v3" points="' + wPts + '"/>' + wDots
        ) +
      '</div>';
    }

    function graphicCspBeam() {
      var ticks = '';
      for (var d = 1; d <= 28; d++) {
        var x = 14 + (d - 1) * 10.4;
        var isCsp = (d === 1 || d === 8 || d === 15);
        var inWin = (d >= 8 && d <= 10);
        ticks += '<rect x="' + x.toFixed(1) + '" y="96" width="8.6" height="24" rx="2" fill="' +
          (inWin ? '#16a34a' : isCsp ? '#2563eb' : 'none') + '" fill-opacity="' + (inWin ? '0.24' : isCsp ? '0.2' : '0') +
          '" stroke="' + (inWin ? '#16a34a' : isCsp ? '#2563eb' : '#94a3b8') + '" stroke-width="' + (inWin || isCsp ? '1.3' : '0.8') + '"/>' +
          (d === 1 || d === 8 || d === 15 || d === 22 || d === 28
            ? '<text x="' + (x + 4.3).toFixed(1) + '" y="136" class="stp-c-lbl" text-anchor="middle">D' + d + '</text>'
            : '');
      }
      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 206',
          '<text x="14" y="19" class="stp-g-hdr">Outer loop: Charter CSP ("where")</text>' +
          '<rect x="14" y="42" width="96" height="24" rx="4" class="stp-g-sub"/><text x="62" y="57.5" class="stp-g-val-blue" text-anchor="middle">D1: solve layout</text>' +
          '<line x1="18.3" y1="66" x2="18.3" y2="96" stroke="#2563eb" stroke-width="1.4"/>' +
          '<rect x="122" y="42" width="174" height="24" rx="4" class="stp-g-sub"/><text x="209" y="57.5" class="stp-g-val-blue" text-anchor="middle">D8 &amp; D15: re-solve layout</text>' +
          '<line x1="91.1" y1="81" x2="91.1" y2="96" stroke="#2563eb" stroke-width="1.4"/>' +
          '<line x1="163.9" y1="81" x2="163.9" y2="96" stroke="#2563eb" stroke-width="1.4"/>' +
          '<line x1="91.1" y1="81" x2="209" y2="81" stroke="#2563eb" stroke-width="1.4"/>' +
          '<line x1="209" y1="66" x2="209" y2="81" stroke="#2563eb" stroke-width="1.4"/>' +
          ticks +
          '<text x="160" y="168" class="stp-g-txt" text-anchor="middle">Oracle re-solves targets at D8/D15 around placed builds;</text>' +
          '<text x="160" y="186" class="stp-g-muted" text-anchor="middle">Strategist re-solves each time 6+ fog tiles clear</text>'
        ) +
        splitCard('0 0 320 206',
          '<text x="14" y="19" class="stp-g-hdr">Inner loop: rolling beam ("when")</text>' +
          '<rect x="14" y="42" width="56" height="28" rx="4" fill="#16a34a" fill-opacity="0.18" stroke="#16a34a" stroke-width="1.4"/>' +
          '<text x="42" y="59.5" class="stp-g-val-green" text-anchor="middle">D8</text>' +
          '<rect x="76" y="42" width="56" height="28" rx="4" fill="#16a34a" fill-opacity="0.18" stroke="#16a34a" stroke-width="1.4"/>' +
          '<text x="104" y="59.5" class="stp-g-val-green" text-anchor="middle">D9</text>' +
          '<rect x="138" y="42" width="56" height="28" rx="4" fill="#16a34a" fill-opacity="0.18" stroke="#16a34a" stroke-width="1.4"/>' +
          '<text x="166" y="59.5" class="stp-g-val-green" text-anchor="middle">D10</text>' +
          '<text x="252" y="59.5" class="stp-g-muted" text-anchor="middle">play D8 -&gt; slide</text>' +
          '<rect x="14" y="88" width="292" height="44" rx="5" class="stp-g-sub"/>' +
          '<text x="24" y="107" class="stp-g-val-green">Oracle: 3-day window, W = 12 (~1s / opening)</text>' +
          '<text x="24" y="123" class="stp-g-muted">Simulates walk + act moves and nightly camp meals</text>' +
          '<rect x="14" y="144" width="292" height="44" rx="5" class="stp-g-sub"/>' +
          '<text x="24" y="163" class="stp-g-val-amber">Strategist: 2-day window, W = 6 (~0.5s total)</text>' +
          '<text x="24" y="179" class="stp-g-muted">Plans strictly over revealed tiles and known weather</text>'
        ) +
      '</div>';
    }

    function graphicFogOpenings() {
      var realGrid = '', maskGrid = '';
      for (var c = 0; c < 4; c++) {
        for (var r = 0; r < 2; r++) {
          var rx = 34 + c * 28, ry = 76 + r * 30 + (c % 2 ? 14 : 0);
          var mx = 192 + c * 28, my = ry;
          var vis = (c === 0 && r === 1);
          realGrid += '<polygon points="' + hexPts(rx, ry, 14) + '" class="stp-hex stp-hex-forest"/>' +
            '<polygon points="' + rx + ',' + (ry - 6) + ' ' + (rx - 5) + ',' + (ry + 4) + ' ' + (rx + 5) + ',' + (ry + 4) + '" fill="#2f6839"/>';
          maskGrid += '<polygon points="' + hexPts(mx, my, 14) + '" class="stp-hex ' + (vis ? 'stp-hex-forest' : 'stp-hex-grass') + '"/>' +
            (vis ? '<polygon points="' + mx + ',' + (my - 6) + ' ' + (mx - 5) + ',' + (my + 4) + ' ' + (mx + 5) + ',' + (my + 4) + '" fill="#2f6839"/>' : '');
        }
      }
      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 206',
          '<text x="14" y="19" class="stp-g-hdr">Strategist: scrubbing hidden fog</text>' +
          '<text x="74" y="48" class="stp-g-lbl" text-anchor="middle">Real (40 pines)</text>' +
          realGrid +
          '<line x1="143" y1="98" x2="165" y2="98" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>' +
          '<polyline fill="none" stroke="#64748b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" points="160,93.5 165.5,98 160,102.5"/>' +
          '<text x="234" y="48" class="stp-g-lbl" text-anchor="middle">Masked (grass)</text>' +
          maskGrid +
          '<rect x="14" y="148" width="292" height="46" rx="6" class="stp-g-sub"/>' +
          '<text x="160" y="167" class="stp-g-lbl" text-anchor="middle">Tracks only player\'s own felled/planted count</text>' +
          '<text x="160" y="184" class="stp-g-txt" text-anchor="middle">Avoids fake -36 clear-cut panic on Turn 1</text>'
        ) +
        splitCard('0 0 320 206',
          '<text x="12" y="19" class="stp-g-hdr">Oracle: trying both opening plans</text>' +
          '<rect x="8" y="94" width="44" height="26" rx="5" class="stp-g-sub"/>' +
          '<text x="30" y="111" class="stp-g-lbl" text-anchor="middle">Day 1</text>' +
          '<path d="M 52 102 L 72 64 L 80 64" fill="none" stroke="#2563eb" stroke-width="1.8"/>' +
          '<rect x="80" y="42" width="122" height="44" rx="6" class="stp-g-sub"/>' +
          '<text x="141" y="60" class="stp-g-val-blue" text-anchor="middle">Inland camp</text>' +
          '<text x="141" y="76" class="stp-g-txt" text-anchor="middle">3-wood upgrade in place</text>' +
          '<path d="M 52 112 L 72 150 L 80 150" fill="none" stroke="#16a34a" stroke-width="1.8"/>' +
          '<rect x="80" y="128" width="122" height="44" rx="6" class="stp-g-sub"/>' +
          '<text x="141" y="146" class="stp-g-val-green" text-anchor="middle">Beach camp</text>' +
          '<text x="141" y="162" class="stp-g-txt" text-anchor="middle">D1 camp + 5-wood road</text>' +
          '<path d="M 202 64 L 214 64 L 214 87" fill="none" stroke="#2563eb" stroke-width="1.6"/>' +
          '<path d="M 202 150 L 214 150 L 214 127" fill="none" stroke="#16a34a" stroke-width="1.6"/>' +
          '<rect x="206" y="87" width="106" height="40" rx="5" class="stp-g-sub"/>' +
          '<text x="259" y="104" class="stp-g-lbl" text-anchor="middle">Pick the</text>' +
          '<text x="259" y="118" class="stp-g-lbl" text-anchor="middle">winning one</text>'
        ) +
      '</div>';
    }

    function graphicScarcity() {
      var x0 = 38, x1 = 530, y0 = 152, y1 = 14;
      function ix(i) { return (x0 + (i + 0.5) * ((x1 - x0) / 21)).toFixed(1); }
      function iy(v) { return (y0 - ((v - 1500) / 1500) * (y0 - y1)).toFixed(1); }
      var dates = ['11/27','11/28','11/29','11/30','12/01','12/02','12/03'];
      var groups = dates.map(function (dt, g) {
        var gx = x0 + (g * 3 + 1.5) * ((x1 - x0) / 21);
        var sep = g > 0 ? '<line x1="' + (x0 + g * 3 * ((x1 - x0) / 21)).toFixed(1) + '" y1="' + y1 + '" x2="' + (x0 + g * 3 * ((x1 - x0) / 21)).toFixed(1) + '" y2="' + y0 + '" class="stp-c-grid"/>' : '';
        return sep + '<text x="' + gx.toFixed(1) + '" y="169" class="stp-c-lbl" text-anchor="middle">' + dt + '</text>';
      }).join('');
      var segs = V3_ORC.map(function (v3, i) {
        var x = ix(i);
        var up = v3 >= V2_ORC[i];
        return '<line x1="' + x + '" y1="' + iy(V2_ORC[i]) + '" x2="' + x + '" y2="' + iy(v3) + '" stroke="' + (up ? '#16a34a' : '#94a3b8') + '" stroke-width="2" stroke-opacity="0.8"/>' +
          '<circle cx="' + x + '" cy="' + iy(V2_ORC[i]) + '" r="2.6" class="stp-c-dot-muted"/>' +
          '<circle cx="' + x + '" cy="' + iy(v3) + '" r="3.5" class="stp-c-dot-v3"/>' +
          '<circle cx="' + x + '" cy="' + iy(V3_STR[i]) + '" r="2.7" class="stp-c-dot-amber"/>';
      }).join('');
      return '<div class="stp-stage-hdr">21 daily seeds (Nov 27 - Dec 3, E·M·H): Oracle v2 (gray) -&gt; Oracle v3 (green, 2,713) &amp; Strategist v3 (amber, 2,271)</div>' +
        '<svg viewBox="0 0 540 176" class="stp-map-svg" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="' + x0 + '" y1="' + iy(1500) + '" x2="' + x1 + '" y2="' + iy(1500) + '" class="stp-c-axis"/>' +
        '<line x1="' + x0 + '" y1="' + iy(2000) + '" x2="' + x1 + '" y2="' + iy(2000) + '" class="stp-c-grid"/>' +
        '<line x1="' + x0 + '" y1="' + iy(2500) + '" x2="' + x1 + '" y2="' + iy(2500) + '" class="stp-c-grid"/>' +
        '<line x1="' + x0 + '" y1="' + iy(3000) + '" x2="' + x1 + '" y2="' + iy(3000) + '" class="stp-c-grid"/>' +
        '<text x="' + (x0 - 5) + '" y="' + (+iy(1500) + 3) + '" class="stp-c-lbl" text-anchor="end">1.5k</text>' +
        '<text x="' + (x0 - 5) + '" y="' + (+iy(2000) + 3) + '" class="stp-c-lbl" text-anchor="end">2.0k</text>' +
        '<text x="' + (x0 - 5) + '" y="' + (+iy(2500) + 3) + '" class="stp-c-lbl" text-anchor="end">2.5k</text>' +
        '<text x="' + (x0 - 5) + '" y="' + (+iy(3000) + 3) + '" class="stp-c-lbl" text-anchor="end">3.0k</text>' +
        groups +
        segs +
      '</svg>';
    }

    function graphicBerryRoads() {
      // Left card: Dec 7 Easy 28-day score trajectories (v3 vs v4 for Strategist & Oracle)
      var lx0 = 32, lx1 = 250, ly0 = 182, ly1 = 44;
      function lx(i) { return (lx0 + (i / 27) * (lx1 - lx0)).toFixed(1); }
      function ly(v) { return (ly0 - (v / 3000) * (ly0 - ly1)).toFixed(1); }
      function lpoly(arr) { return arr.map(function (v, i) { return lx(i) + ',' + ly(v); }).join(' '); }
      var lGrid = [0, 1000, 2000, 3000].map(function (v) {
        var y = ly(v);
        return '<line x1="' + lx0 + '" y1="' + y + '" x2="' + lx1 + '" y2="' + y + '" class="' + (v === 0 ? 'stp-c-axis' : 'stp-c-grid') + '"/>' +
          '<text x="' + (lx0 - 4) + '" y="' + (+y + 3) + '" class="stp-c-lbl" text-anchor="end">' + (v === 0 ? '0' : (v / 1000) + 'k') + '</text>';
      }).join('');
      var lDays = [0, 7, 14, 21, 27].map(function (d) {
        return '<text x="' + lx(d) + '" y="196" class="stp-c-lbl" text-anchor="middle">D' + (d + 1) + '</text>';
      }).join('');
      var leftSvg =
        '<text x="12" y="19" class="stp-g-hdr">Dec 7 Easy: v3 (dashed) -&gt; v4 (solid)</text>' +
        '<text x="12" y="32" class="stp-g-muted">Strategist +493 (7-&gt;10/12) · Oracle +64 (12/12)</text>' +
        lGrid + lDays +
        '<polyline fill="none" stroke="#94a3b8" stroke-width="1.35" stroke-dasharray="3 2.5" points="' + lpoly(D7E_V3_ORC) + '"/>' +
        '<polyline fill="none" stroke="#d97706" stroke-width="1.35" stroke-dasharray="3 2.5" stroke-opacity="0.7" points="' + lpoly(D7E_V3_STR) + '"/>' +
        '<polyline fill="none" class="stp-c-v3" points="' + lpoly(D7E_V4_ORC) + '"/>' +
        '<polyline fill="none" class="stp-c-amber" points="' + lpoly(D7E_V4_STR) + '"/>' +
        '<circle cx="' + lx1 + '" cy="' + ly(2776) + '" r="3" class="stp-c-dot-v3"/>' +
        '<circle cx="' + lx1 + '" cy="' + ly(2712) + '" r="2.2" class="stp-c-dot-muted"/>' +
        '<circle cx="' + lx1 + '" cy="' + ly(2038) + '" r="3" class="stp-c-dot-amber"/>' +
        '<circle cx="' + lx1 + '" cy="' + ly(1545) + '" r="2.2" class="stp-c-dot-muted"/>' +
        '<text x="' + (lx1 + 5) + '" y="' + (+ly(2776) - 2) + '" class="stp-g-num-green">2,776 v4</text>' +
        '<text x="' + (lx1 + 5) + '" y="' + (+ly(2712) + 8) + '" class="stp-c-lbl">2,712 v3</text>' +
        '<text x="' + (lx1 + 5) + '" y="' + (+ly(2038) + 3) + '" class="stp-g-num-amber">2,038 v4</text>' +
        '<text x="' + (lx1 + 5) + '" y="' + (+ly(1545) + 3) + '" class="stp-c-lbl">1,545 v3</text>';

      // Right card: 21 daily seeds (Dec 4 - Dec 10, E·M·H): v3 -> v4 (Strategist & Oracle)
      var rx0 = 32, rx1 = 310, ry0 = 182, ry1 = 44;
      function rx(i) { return (rx0 + (i + 0.5) * ((rx1 - rx0) / 21)).toFixed(1); }
      function ry(v) { return (ry0 - ((v - 1400) / 1600) * (ry0 - ry1)).toFixed(1); }
      var rDates = ['12/4','12/5','12/6','12/7','12/8','12/9','12/10'];
      var rGroups = rDates.map(function (dt, g) {
        var gx = rx0 + (g * 3 + 1.5) * ((rx1 - rx0) / 21);
        var sep = g > 0 ? '<line x1="' + (rx0 + g * 3 * ((rx1 - rx0) / 21)).toFixed(1) + '" y1="' + ry1 + '" x2="' + (rx0 + g * 3 * ((rx1 - rx0) / 21)).toFixed(1) + '" y2="' + ry0 + '" class="stp-c-grid"/>' : '';
        return sep + '<text x="' + gx.toFixed(1) + '" y="196" class="' + (g === 3 ? 'stp-g-num-amber' : 'stp-c-lbl') + '" text-anchor="middle">' + dt + '</text>';
      }).join('');
      var d7x = rx0 + 9 * ((rx1 - rx0) / 21);
      var d7Band = '<rect x="' + d7x.toFixed(1) + '" y="' + ry1 + '" width="' + ((rx1 - rx0) / 21).toFixed(1) + '" height="' + (ry0 - ry1) + '" fill="#d97706" fill-opacity="0.11"/>';
      var rSegs = V4W_V4_STR.map(function (s4, i) {
        var x = rx(i), s3 = V4W_V3_STR[i], o3 = V4W_V3_ORC[i], o4 = V4W_V4_ORC[i];
        var strUp = s4 >= s3, orcUp = o4 >= o3;
        return '<line x1="' + x + '" y1="' + ry(o3) + '" x2="' + x + '" y2="' + ry(o4) + '" stroke="' + (orcUp ? '#16a34a' : '#94a3b8') + '" stroke-width="1.6" stroke-opacity="0.8"/>' +
          '<circle cx="' + x + '" cy="' + ry(o3) + '" r="1.9" class="stp-c-dot-muted"/>' +
          '<circle cx="' + x + '" cy="' + ry(o4) + '" r="2.6" class="stp-c-dot-v3"/>' +
          '<line x1="' + x + '" y1="' + ry(s3) + '" x2="' + x + '" y2="' + ry(s4) + '" stroke="' + (strUp ? '#d97706' : '#94a3b8') + '" stroke-width="1.6" stroke-opacity="0.85"/>' +
          '<circle cx="' + x + '" cy="' + ry(s3) + '" r="1.9" class="stp-c-dot-muted"/>' +
          '<circle cx="' + x + '" cy="' + ry(s4) + '" r="2.6" class="stp-c-dot-amber"/>';
      }).join('');
      var rGrid = [1500, 2000, 2500, 3000].map(function (v) {
        var y = ry(v);
        return '<line x1="' + rx0 + '" y1="' + y + '" x2="' + rx1 + '" y2="' + y + '" class="stp-c-grid"/>' +
          '<text x="' + (rx0 - 4) + '" y="' + (+y + 3) + '" class="stp-c-lbl" text-anchor="end">' + (v / 1000).toFixed(1) + 'k</text>';
      }).join('');
      var rightSvg =
        '<text x="12" y="19" class="stp-g-hdr">21 seeds (Dec 4 - Dec 10, E·M·H): v3 -&gt; v4</text>' +
        '<text x="12" y="32" class="stp-g-muted">Strat 2,082 -&gt; 2,294 (+212) · Orc 2,676 -&gt; 2,728 (17/21)</text>' +
        d7Band +
        '<line x1="' + rx0 + '" y1="' + ry0 + '" x2="' + rx1 + '" y2="' + ry0 + '" class="stp-c-axis"/>' +
        rGrid + rGroups + rSegs;

      return '<div class="stp-split stp-split-2">' +
        splitCard('0 0 320 206', leftSvg) +
        splitCard('0 0 320 206', rightSvg) +
      '</div>';
    }

    var SLIDES = [
      {
        pill: '1. Width vs. depth',
        svg: graphicWidthVsDepth(),
        title: '1. Shore reorderings crowd out narrow beams',
        txt: 'Gathering shore food and wood in different orders creates near-duplicate states that crowd out slower cabin plans. Across 7 Medium islands, going from 3d to 5d at W=12 barely moves (2,489 to 2,513), while widening a 3d beam climbs to 2,830 (W=192). Small dips (W=6, W=96, 5d) happen because the 3-to-5-day evaluator is only an estimate, so a wider or deeper window can occasionally prefer a greedy line that ages worse by Day 28.'
      },
      {
        pill: '2. CSP + beam',
        svg: graphicCspBeam(),
        title: '2. Charter CSP picks "where", rolling beam picks "when"',
        txt: 'Part 1\'s Charter solver picks target tiles for the cabin, saplings, gardens, dock, and vane on Day 1, then re-solves as the board changes (at D8/D15 for Oracle around placed builds, or whenever 6+ fog tiles clear for Strategist). Inside that layout, a small rolling beam orders daily moves.'
      },
      {
        pill: '3. Fog & openings',
        svg: graphicFogOpenings(),
        title: '3. Scrubbing Strategist\'s fog and hedging Oracle\'s opening',
        txt: 'Strategist overwrites hidden tiles with grass, blanks unseen weather, and scores only the player\'s own felled/planted tree count. Oracle runs both inland-camp and beach-camp openings end-to-end and picks the winning one.'
      },
      {
        pill: '4. Local wood (v3)',
        svg: graphicScarcity(),
        title: '4. Local wood checks across 21 daily islands',
        txt: 'Saving 3 wood for bridges on tree-poor banks, keeping bridge road tiles open, and checking true road distance lifted Strategist from 2,125 to 2,271 and Oracle from 2,607 to 2,713 (18/21 full 12/12 clears), with slight dips on a few wood-rich seeds from W=12 pruning.'
      },
      {
        pill: '5. Berry roads (v4)',
        svg: graphicBerryRoads(),
        title: '5. Atomic berry-bush road clearing (v4)',
        txt: 'On December 7\'s Easy island, berry bushes sealed a valley pinch point and a bridge bank, and an off-plan wind vane blocked the lone revealed river crossing. Adding an atomic clear-and-path macro step (remove bush + lay road in one search step) plus lone-crossing bank protection lifted Dec 7 Easy Strategist from 1,545 (7/12) to 2,038 (10/12) and Oracle from 2,712 to 2,776, and raised 21-seed Dec 4 - Dec 10 averages from 2,082 to 2,294 (Strategist) and 2,676 to 2,728 (Oracle, 14/21 -> 17/21 full clears).'
      }
    ];

    root.innerHTML = deckHeaderHtml(
      'Five steps to Master Strategist and Island Oracle',
      'Width vs. depth, Charter CSP + beam, fog scrubbing, local wood (v3), and berry-bush roads (v4)',
      SLIDES
    ) +
    '<div class="stp-wide-stage d2-vis"></div>' +
    '<div class="stp-caption-card">' +
      '<div class="stp-slide-title d2-title"></div>' +
      '<p class="stp-p d2-txt"></p>' +
    '</div>';

    var visEl = root.querySelector('.d2-vis');
    var titleEl = root.querySelector('.d2-title');
    var txtEl = root.querySelector('.d2-txt');

    function renderSlide(idx, pills) {
      syncPills(pills, idx);
      var s = SLIDES[idx];
      visEl.innerHTML = s.svg;
      titleEl.textContent = s.title;
      txtEl.textContent = s.txt;
    }

    wireDeckControls(root, SLIDES.length, renderSlide);
  }

  mountGenDeck(document.getElementById('solitude-deck-gen'));
  mountCharterDeck(document.getElementById('solitude-deck-charter'));
  mountLayersDeck(document.getElementById('solitude-deck-layers'));
  mountDec3Deck(document.getElementById('solitude-deck-dec3'));
  mountItersDeck(document.getElementById('solitude-deck-iters'));
})();
