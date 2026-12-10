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

  function splitCard(vb, inner) {
    return '<div class="stp-split-card"><svg viewBox="' + vb + '" class="stp-map-svg" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg></div>';
  }

  function toneStyle(tone) {
    if (tone === 'green') return { bg: 'var(--stp-green-bg)', stroke: 'var(--stp-green)', cls: 'stp-g-val-green' };
    if (tone === 'blue') return { bg: 'var(--stp-blue-bg)', stroke: 'var(--stp-blue)', cls: 'stp-g-val-blue' };
    if (tone === 'amber') return { bg: 'var(--stp-amber-bg)', stroke: 'var(--stp-amber)', cls: 'stp-g-val-amber' };
    if (tone === 'red') return { bg: 'var(--stp-red-bg)', stroke: 'var(--stp-red)', cls: 'stp-g-val-red' };
    return { bg: 'var(--stp-sub)', stroke: 'var(--stp-border)', cls: 'stp-g-lbl' };
  }

  function varNode(x, y, w, h, name, dom, tone) {
    var t = toneStyle(tone);
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + t.bg + '" stroke="' + t.stroke + '" stroke-width="1.4"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + 15) + '" class="' + t.cls + '" text-anchor="middle">' + name + '</text>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + 29) + '" class="stp-g-muted" text-anchor="middle">' + dom + '</text>';
  }

  function summaryCard(catchHead, catchLine, statusTag, statusTone, statusHead, statusLine) {
    var t = toneStyle(statusTone);
    return splitCard('0 0 328 164',
      '<text x="14" y="20" class="stp-g-muted">Pruning power</text>' +
      '<rect x="14" y="28" width="300" height="48" rx="7" class="stp-g-sub"/>' +
      '<text x="26" y="47" class="stp-g-hdr">' + catchHead + '</text>' +
      '<text x="26" y="64" class="stp-g-txt">' + catchLine + '</text>' +
      '<text x="14" y="96" class="stp-g-muted">' + statusTag + '</text>' +
      '<rect x="14" y="104" width="300" height="48" rx="7" fill="' + t.bg + '" stroke="' + t.stroke + '" stroke-width="1.2"/>' +
      '<text x="26" y="123" class="' + t.cls + '" style="font-size:10.5px">' + statusHead + '</text>' +
      '<text x="26" y="140" class="stp-g-txt">' + statusLine + '</text>'
    );
  }

  function mountVariantsDeck(root) {
    if (!root) return;

    // Slide 1: Binary
    var sBinary = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 328 164',
        '<text x="14" y="20" class="stp-g-hdr">4-cell row: 6 pairwise != constraints</text>' +
        '<line x1="118" y1="56" x2="210" y2="56" stroke="var(--stp-blue)" stroke-width="1.8"/>' +
        '<line x1="76" y1="74" x2="76" y2="112" stroke="var(--stp-blue)" stroke-width="1.8"/>' +
        '<line x1="112" y1="74" x2="216" y2="112" stroke="var(--stp-blue)" stroke-width="1.8"/>' +
        '<line x1="252" y1="74" x2="252" y2="112" stroke="var(--stp-border)" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<line x1="118" y1="130" x2="210" y2="130" stroke="var(--stp-border)" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<line x1="216" y1="74" x2="112" y2="112" stroke="var(--stp-border)" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<rect x="150" y="45" width="28" height="16" rx="3" fill="var(--stp-card)" stroke="var(--stp-blue)" stroke-width="1"/>' +
        '<text x="164" y="56.5" class="stp-g-val-blue" style="font-size:8.6px" text-anchor="middle">!=</text>' +
        varNode(34, 38, 84, 36, 'A = 1', 'assigned', 'blue') +
        varNode(210, 38, 84, 36, 'B', '{2, 3, 4}', 'sub') +
        varNode(34, 112, 84, 36, 'C', '{2, 3, 4}', 'sub') +
        varNode(210, 112, 84, 36, 'D', '{2, 3, 4}', 'sub')
      ) +
      summaryCard(
        'Direct pairs only',
        'A = 1 prunes 1 from B, C, D; misses 3-cell traps',
        'Tuned since 2023', 'blue',
        'Dropped Set()/Clear() in Supported()',
        'Read-only bitset scan; 24x-25x faster than 2023'
      ) +
    '</div>';

    // Slide 2: Basic
    var sBasic = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 328 164',
        '<text x="14" y="20" class="stp-g-hdr">4-cell row: 1 constraint scanning peers</text>' +
        '<rect x="14" y="34" width="300" height="116" rx="8" fill="none" stroke="var(--stp-green)" stroke-width="1.3" stroke-dasharray="4 3"/>' +
        varNode(24, 48, 64, 38, 'A = 1', 'set', 'green') +
        varNode(96, 48, 64, 38, 'B', 'check 2?', 'blue') +
        varNode(168, 48, 64, 38, 'C', '{2} forced', 'amber') +
        varNode(240, 48, 64, 38, 'D', '{2, 3, 4}', 'sub') +
        '<path d="M 128 92 L 128 108 L 200 108 L 200 90" fill="none" stroke="var(--stp-amber)" stroke-width="1.6"/>' +
        '<text x="164" y="130" class="stp-g-val-amber" text-anchor="middle">C has LiveLeft() == 1 -> blocks 2 on B</text>'
      ) +
      summaryCard(
        'Assigned + forced (1-value) cells',
        'Rescans all N peers on every Supported() poll',
        'Untouched since 2023', 'amber',
        'Shared bitset engine gains only',
        'Still uses fallback polling (~1.8x faster on 16x16)'
      ) +
    '</div>';

    // Slide 3: Sparse
    var sSparse = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 328 164',
        '<text x="14" y="20" class="stp-g-hdr">A = 1 pushes one bit-clear to each peer</text>' +
        varNode(16, 36, 74, 38, 'A = 1', 'assigned', 'blue') +
        '<text x="112" y="44" class="stp-g-muted">claimCounts[]</text>' +
        '<rect x="112" y="49" width="44" height="25" rx="4" fill="var(--stp-blue-bg)" stroke="var(--stp-blue)" stroke-width="1.3"/>' +
        '<text x="134" y="65" class="stp-g-val-blue" text-anchor="middle">1: 1</text>' +
        '<rect x="162" y="49" width="44" height="25" rx="4" class="stp-g-sub"/>' +
        '<text x="184" y="65" class="stp-g-muted" text-anchor="middle">2: 0</text>' +
        '<rect x="212" y="49" width="44" height="25" rx="4" class="stp-g-sub"/>' +
        '<text x="234" y="65" class="stp-g-muted" text-anchor="middle">3: 0</text>' +
        '<rect x="262" y="49" width="44" height="25" rx="4" class="stp-g-sub"/>' +
        '<text x="284" y="65" class="stp-g-muted" text-anchor="middle">4: 0</text>' +
        '<line x1="53" y1="74" x2="53" y2="108" stroke="var(--stp-blue)" stroke-width="1.6"/>' +
        '<line x1="53" y1="94" x2="262" y2="94" stroke="var(--stp-blue)" stroke-width="1.6"/>' +
        '<line x1="158" y1="94" x2="158" y2="108" stroke="var(--stp-blue)" stroke-width="1.6"/>' +
        '<line x1="262" y1="94" x2="262" y2="108" stroke="var(--stp-blue)" stroke-width="1.6"/>' +
        varNode(16, 110, 88, 36, 'B', 'prune bit 1', 'sub') +
        varNode(116, 110, 88, 36, 'C', 'prune bit 1', 'sub') +
        varNode(216, 110, 88, 36, 'D', 'prune bit 1', 'sub')
      ) +
      summaryCard(
        'Assigned cells only',
        'Triggers on Set(); waits on unassigned forced cells',
        'Tuned since 2023', 'blue',
        'Flat count slice + custom Propagate()',
        'Skips candidate polling; hits ~2M steps/s on 25x25'
      ) +
    '</div>';

    // Slide 4: Pigeonhole
    var sPigeonhole = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 328 164',
        '<text x="14" y="20" class="stp-g-hdr">Global value count across the row</text>' +
        '<rect x="14" y="34" width="300" height="52" rx="6" fill="var(--stp-green-bg)" stroke="var(--stp-green)" stroke-width="1.1"/>' +
        '<text x="26" y="52" class="stp-g-val-green">Caught: A, B, C = {1, 2}</text>' +
        '<text x="26" y="70" class="stp-g-txt">Only 2 distinct values left for 3 cells -> dead end</text>' +
        '<rect x="14" y="96" width="300" height="54" rx="6" fill="var(--stp-amber-bg)" stroke="var(--stp-amber)" stroke-width="1.1"/>' +
        '<text x="26" y="114" class="stp-g-val-amber">Missed: A,B={1,2} | C,D={1,3,4} (test C=1)</text>' +
        '<text x="26" y="132" class="stp-g-txt">Sees 4 values overall, even though A and B collide</text>'
      ) +
      summaryCard(
        'Global shortages, not split subsets',
        'Keeps step counts low (634 median on 25x25)',
        'Untouched since 2023', 'red',
        'Allocates a fresh map per Supported() call',
        'Non-incremental; now 3.0x-4.1x slower than Bipartite'
      ) +
    '</div>';

    // Slide 5: Bipartite
    var sBipartite = '<div class="stp-split stp-split-2">' +
      splitCard('0 0 328 164',
        '<text x="14" y="20" class="stp-g-hdr">Cells matched to values (Hopcroft-Karp)</text>' +
        '<line x1="84" y1="45" x2="230" y2="73" stroke="var(--stp-border)" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<line x1="84" y1="73" x2="230" y2="45" stroke="var(--stp-border)" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<line x1="84" y1="101" x2="230" y2="45" stroke="var(--stp-red)" stroke-width="1.5" stroke-dasharray="3 2"/>' +
        '<line x1="84" y1="101" x2="230" y2="129" stroke="var(--stp-border)" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<line x1="84" y1="129" x2="230" y2="101" stroke="var(--stp-border)" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<line x1="84" y1="45" x2="230" y2="45" stroke="var(--stp-green)" stroke-width="2.4"/>' +
        '<line x1="84" y1="73" x2="230" y2="73" stroke="var(--stp-green)" stroke-width="2.4"/>' +
        '<line x1="84" y1="101" x2="230" y2="101" stroke="var(--stp-green)" stroke-width="2.4"/>' +
        '<line x1="84" y1="129" x2="230" y2="129" stroke="var(--stp-green)" stroke-width="2.4"/>' +
        '<rect x="26" y="34" width="58" height="22" rx="5" fill="var(--stp-amber-bg)" stroke="var(--stp-amber)" stroke-width="1.3"/><text x="55" y="48.5" class="stp-g-val-amber" text-anchor="middle">A {1,2}</text>' +
        '<rect x="26" y="62" width="58" height="22" rx="5" fill="var(--stp-amber-bg)" stroke="var(--stp-amber)" stroke-width="1.3"/><text x="55" y="76.5" class="stp-g-val-amber" text-anchor="middle">B {1,2}</text>' +
        '<rect x="26" y="90" width="58" height="22" rx="5" fill="var(--stp-sub)" stroke="var(--stp-border)" stroke-width="1.2"/><text x="55" y="104.5" class="stp-g-lbl" text-anchor="middle">C {1,3,4}</text>' +
        '<rect x="26" y="118" width="58" height="22" rx="5" fill="var(--stp-sub)" stroke="var(--stp-border)" stroke-width="1.2"/><text x="55" y="132.5" class="stp-g-lbl" text-anchor="middle">D {1,3,4}</text>' +
        '<rect x="230" y="34" width="44" height="22" rx="11" fill="var(--stp-green-bg)" stroke="var(--stp-green)" stroke-width="1.3"/><text x="252" y="48.5" class="stp-g-val-green" text-anchor="middle">1</text>' +
        '<rect x="230" y="62" width="44" height="22" rx="11" fill="var(--stp-green-bg)" stroke="var(--stp-green)" stroke-width="1.3"/><text x="252" y="76.5" class="stp-g-val-green" text-anchor="middle">2</text>' +
        '<rect x="230" y="90" width="44" height="22" rx="11" fill="var(--stp-green-bg)" stroke="var(--stp-green)" stroke-width="1.3"/><text x="252" y="104.5" class="stp-g-val-green" text-anchor="middle">3</text>' +
        '<rect x="230" y="118" width="44" height="22" rx="11" fill="var(--stp-green-bg)" stroke="var(--stp-green)" stroke-width="1.3"/><text x="252" y="132.5" class="stp-g-val-green" text-anchor="middle">4</text>' +
        '<text x="164" y="156" class="stp-g-val-red" style="font-size:8.8px" text-anchor="middle">Pinning C = 1 leaves A, B fighting for 2 -> pruned</text>'
      ) +
      summaryCard(
        'Every infeasible subset',
        'Strongest pruning; zero backtracks on 60% of 36x36',
        'Tuned since 2023', 'green',
        'Bitset edges + in-place pin + O(1) hit',
        'Dropped adj map; 4x-5x faster (36x36 in 1.3 s)'
      ) +
    '</div>';

    var slides = [
      {
        pill: '1. Binary',
        svg: sBinary,
        title: '1. Binary: pairwise not-equals constraints',
        txt: 'Adds one A != B constraint for every pair of cells in a row, column, or box (120 constraints per 16-cell row, 300 per 25-cell row). It only catches direct conflicts, and sped up sharply once Supported() stopped temporarily calling Set() and Clear().'
      },
      {
        pill: '2. Basic',
        svg: sBasic,
        title: '2. Basic: single constraint scanning forced cells',
        txt: 'Replaces all those pairs with one constraint per row, column, or box. Each Supported() call loops over peers with one live value left (assigned or not), so it prunes a step earlier than Sparse, but stays non-incremental.'
      },
      {
        pill: '3. Sparse',
        svg: sSparse,
        title: '3. Sparse: incremental counts and direct pruning',
        txt: 'Tracks assigned values incrementally in a flat count slice. With a custom Propagate() method, assigning a cell crosses off only that one value from each unassigned peer instead of polling every remaining candidate.'
      },
      {
        pill: '4. Pigeonhole',
        svg: sPigeonhole,
        title: '4. Pigeonhole: counting distinct values left',
        txt: 'Counts how many distinct values remain across the other cells in the row, column, or box and fails whenever fewer values remain than cells. It catches simple shortages like three cells sharing {1, 2}, misses split traps, and still allocates a fresh map on every poll.'
      },
      {
        pill: '5. Bipartite',
        svg: sBipartite,
        title: '5. Bipartite: incremental maximum matching',
        txt: 'Matches cells to candidate values in a bipartite graph using Hopcroft-Karp and only succeeds when a full matching still exists - catching every dead end the other variants miss. It now reads edges straight from live domain bitsets, pins candidates in place, and short-circuits already-matched pairs in constant time.'
      }
    ];

    root.innerHTML = deckHeaderHtml(
      'The five all-different variants',
      'How each implementation checks a Sudoku row, column, or box',
      slides
    ) +
      '<div class="stp-caption-card stp-caption-top">' +
        '<div class="stp-slide-title gw-title"></div>' +
        '<p class="stp-p gw-txt"></p>' +
      '</div>' +
      '<div class="stp-wide-stage gw-vis" style="margin-bottom:0"></div>';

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

  mountVariantsDeck(document.getElementById('alldiff-deck-variants'));
})();
