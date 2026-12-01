/* =========================================================
   밤기차 일기 — 퍼즐 (puzzles.js)
   밖으로 꺼내는 건 window.Puzzle = { open(beat, done) } 하나뿐이에요.
   풀거나 건너뛰면 done({ solved: true | false })를 불러요.

   - 퍼즐에 나오는 글(제목, 안내, 이름, 캡션, 엽서 글)은 story.js의 puzzle beat에 있어요.
   - 그림과 정답 자리는 art.js의 ART.puzzle에 있어요.
   - kind: difference(다른 그림 찾기) / hidden(숨은 그림 찾기) / rotate(엽서 돌리기) / order(순서 맞추기)
   - 공통: [힌트]는 15초 뒤에 나타나고, [건너뛰기]는 늘 보여요. 틀려도 벌점은 없어요.
   ========================================================= */
(function () {
  'use strict';

  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const HINT_DELAY = 15000; // [힌트]가 나타나기까지
  const HINT_SHOW = 1500; // 힌트가 빛나는 시간
  const MIN_HIT = 22; // 정답 자리의 최소 반지름 (화면 px). 손가락으로 누르기 쉽게 지름 44px 이상

  const esc = (s) => UI.esc(s);
  const fmt = (tpl, n, total) => String(tpl || '{n} / {total}').replace('{n}', n).replace('{total}', total);

  function stationName(id) {
    const ch = CHAPTERS.find((c) => c.id === id);
    return ch ? ch.name : '';
  }

  /* ---------- 작은 도구들 ---------- */
  // 화면 좌표를 그림(viewBox) 좌표로
  function toBox(el, e, w, h) {
    const r = el.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * w,
      y: ((e.clientY - r.top) / r.height) * h,
      px: e.clientX - r.left,
      py: e.clientY - r.top,
      scale: r.width / w,
    };
  }

  // 누른 자리에 있는 정답 (여러 개가 겹치면 가장 가운데에 가까운 것)
  function pick(spots, pt, skip) {
    let best = null;
    let bestD = 0;
    Object.keys(spots).forEach((id) => {
      if (skip && skip.has(id)) return;
      spots[id].forEach(([x, y, r]) => {
        const d = Math.hypot(pt.x - x, pt.y - y) - Math.max(r, MIN_HIT / pt.scale);
        if (d <= 0 && (best === null || d < bestD)) {
          best = id;
          bestD = d;
        }
      });
    });
    return best;
  }

  function addSvg(svgEl, html, ms) {
    svgEl.insertAdjacentHTML('beforeend', html);
    const el = svgEl.lastElementChild;
    if (ms) setTimeout(() => el.remove(), ms);
    return el;
  }

  // 틀린 곳: 작은 물결 표시만
  function ripple(host, x, y) {
    const i = document.createElement('i');
    i.className = 'pz-ripple';
    i.style.left = x + 'px';
    i.style.top = y + 'px';
    host.appendChild(i);
    setTimeout(() => i.remove(), 800);
  }

  // 함정을 눌렀을 때 뜨는 말풍선 (x, y는 그림 안의 % 위치)
  function bubble(host, x, y, text) {
    const old = host.querySelector('.pz-bubble');
    if (old) old.remove();
    const b = document.createElement('span');
    b.className = 'pz-bubble' + (x < 25 ? ' left' : x > 75 ? ' right' : '');
    b.textContent = text;
    b.style.left = x + '%';
    b.style.top = y + '%';
    host.appendChild(b);
    setTimeout(() => b.remove(), 2400);
    return b;
  }

  // 다 풀었을 때 그림 위로 반짝임
  function sparkle(host) {
    [[12, 20], [30, 72], [48, 14], [62, 58], [80, 26], [90, 76], [22, 46], [72, 88], [54, 36], [8, 84], [40, 92], [94, 44]].forEach(([x, y], i) => {
      const s = document.createElement('i');
      s.className = 'pz-spark';
      s.style.left = x + '%';
      s.style.top = y + '%';
      s.style.animationDelay = i * 0.07 + 's';
      host.appendChild(s);
      setTimeout(() => s.remove(), 2600);
    });
  }

  // 그림 위의 정답 자리를 은은하게 빛내기 (힌트)
  function glow(marks, x, y, r) {
    addSvg(marks, '<circle class="pz-hintglow" cx="' + x + '" cy="' + y + '" r="' + (r + 16) + '" fill="url(#g-glow)"/>', HINT_SHOW);
  }

  // 찾은 곳에 붓으로 동그라미
  function circle(marks, x, y, r) {
    addSvg(marks, '<path class="pz-circle" pathLength="1" d="' + ART.puzzle.brushCircle(x, y, r + 5) + '"/>');
  }

  /* =========================================================
     1. 다른 그림 찾기 (되풀이역)
     ========================================================= */
  const difference = {
    focusSkip: true,
    mount(ctx) {
      const A = ART.puzzle.diff;
      const b = ctx.beat;
      const labels = b.labels || ['', ''];
      const names = {};
      (b.items || []).forEach((it) => (names[it.id] = it.name));
      const ids = Object.keys(A.spots);
      const found = new Set();
      ctx.board.innerHTML =
        '<div class="pz-diff">' +
        [0, 1]
          .map(
            (i) =>
              '<figure class="pz-pic" data-side="' + i + '">' +
              ART.puzzle.svg(A.vb, A.scene(i === 1), 'pz-scene') +
              '<svg class="pz-marks" viewBox="' + A.vb + '" aria-hidden="true"></svg>' +
              '<figcaption class="pz-cap">' + esc(labels[i]) + '</figcaption></figure>'
          )
          .join('') +
        '</div>';
      const pics = Array.from(ctx.board.querySelectorAll('.pz-pic'));
      ctx.progress(0, ids.length);
      pics.forEach((pic) => {
        const scene = pic.querySelector('.pz-scene');
        scene.addEventListener('click', (e) => {
          if (ctx.over) return;
          const pt = toBox(scene, e, A.w, A.h);
          if (pick(A.spots, pt) && found.has(pick(A.spots, pt))) return; // 이미 찾은 곳
          const id = pick(A.spots, pt, found);
          if (id) {
            found.add(id);
            const [x, y, r] = A.spots[id][0];
            pics.forEach((pp) => circle(pp.querySelector('.pz-marks'), x, y, r));
            Sound.found();
            ctx.progress(found.size, ids.length, names[id]);
            if (found.size === ids.length) ctx.solved();
            return;
          }
          if (pick({ trap: A.trap }, pt)) {
            const [tx, ty] = A.trap[0];
            bubble(pic, (tx / A.w) * 100, (ty / A.h) * 100, b.trap || '');
            return;
          }
          ripple(pic, pt.px, pt.py);
        });
      });
      ctx.state = { A, pics, ids, found };
    },
    hint(ctx) {
      const { A, pics, ids, found } = ctx.state;
      const id = ids.find((x) => !found.has(x));
      if (!id) return;
      const [x, y, r] = A.spots[id][0];
      pics.forEach((pp) => glow(pp.querySelector('.pz-marks'), x, y, r));
    },
  };

  /* =========================================================
     2. 숨은 그림 찾기 (한입역)
     ========================================================= */
  // 찾은 재료가 쟁반 빈칸으로 날아가요
  function fly(fromX, fromY, toEl, html, onEnd) {
    if (REDUCED) {
      onEnd();
      return;
    }
    const to = toEl.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'pz-fly';
    f.innerHTML = html;
    f.style.left = fromX - 22 + 'px';
    f.style.top = fromY - 22 + 'px';
    document.body.appendChild(f);
    let doneOnce = false;
    const fin = () => {
      if (doneOnce) return;
      doneOnce = true;
      f.remove();
      onEnd();
    };
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        f.style.transform = 'translate(' + (to.left + to.width / 2 - fromX) + 'px,' + (to.top + to.height / 2 - fromY) + 'px) scale(1.1)';
      })
    );
    f.addEventListener('transitionend', fin);
    setTimeout(fin, 900);
  }

  const hidden = {
    focusSkip: true,
    mount(ctx) {
      const A = ART.puzzle.stall;
      const b = ctx.beat;
      const items = (b.items || []).filter((it) => A.items[it.id]);
      const spots = {};
      items.forEach((it) => (spots[it.id] = A.items[it.id]));
      const found = new Set();
      ctx.board.innerHTML =
        '<div class="pz-hidden">' +
        '<figure class="pz-pic">' + ART.puzzle.svg(A.vb, A.scene(), 'pz-scene') + '<svg class="pz-marks" viewBox="' + A.vb + '" aria-hidden="true"></svg></figure>' +
        '<ul class="pz-tray">' +
        items.map((it) => '<li class="pz-tslot" data-item="' + esc(it.id) + '"><span class="pz-tico">' + A.icon(it.id) + '</span><span class="pz-tname">' + esc(it.name) + '</span></li>').join('') +
        '</ul></div>';
      const pic = ctx.board.querySelector('.pz-pic');
      const scene = pic.querySelector('.pz-scene');
      ctx.progress(0, items.length);
      scene.addEventListener('click', (e) => {
        if (ctx.over) return;
        const pt = toBox(scene, e, A.w, A.h);
        const any = pick(spots, pt);
        if (any && found.has(any)) return;
        const id = pick(spots, pt, found);
        if (id) {
          found.add(id);
          const it = items.find((x) => x.id === id);
          const g = scene.querySelector('[data-item="' + id + '"]');
          if (g) g.classList.add('taken');
          const slot = ctx.board.querySelector('.pz-tslot[data-item="' + id + '"]');
          Sound.found();
          ctx.progress(found.size, items.length, it.name);
          const all = found.size === items.length;
          if (all) ctx.over = true; // 날아가는 동안 더 누르지 않게
          fly(e.clientX, e.clientY, slot, A.icon(id), () => {
            slot.classList.add('got');
            if (all) {
              ctx.over = false;
              ctx.solved();
            }
          });
          return;
        }
        if (pick({ cat: A.trap }, pt)) {
          const [tx, ty] = A.trap[0];
          bubble(pic, (tx / A.w) * 100, (ty / A.h) * 100, b.trap || '');
          const z = document.createElement('i');
          z.className = 'pz-z';
          z.textContent = 'z';
          z.style.left = ((tx - 6) / A.w) * 100 + '%';
          z.style.top = ((ty - 18) / A.h) * 100 + '%';
          pic.appendChild(z);
          setTimeout(() => z.remove(), 2000);
          return;
        }
        ripple(pic, pt.px, pt.py);
      });
      ctx.state = { A, spots, items, found, marks: pic.querySelector('.pz-marks') };
    },
    hint(ctx) {
      const { spots, items, found, marks } = ctx.state;
      const it = items.find((x) => !found.has(x.id));
      if (!it) return;
      const [x, y, r] = spots[it.id][0];
      glow(marks, x, y, r);
    },
  };

  /* =========================================================
     3. 찢어진 엽서 맞추기 (안부역)
     ========================================================= */
  const rotate = {
    mount(ctx) {
      const b = ctx.beat;
      const start = b.start || [0, 0, 0, 0, 0, 0];
      // 몇 번 돌아가 있는지 (90도 단위). 4의 배수면 바른 방향
      const rot = start.map((d) => Math.round((((d % 360) + 360) % 360) / 90));
      ctx.board.innerHTML =
        '<div class="pz-rotate">' +
        '<svg class="pz-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><g id="pz-pc">' + ART.puzzle.postcard.art() + '</g></defs></svg>' +
        '<div class="pz-card"><div class="pz-card-in">' +
        '<div class="pz-front">' +
        rot
          .map((r, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            return (
              '<button type="button" class="pz-piece" data-i="' + i + '" aria-label="조각 ' + (i + 1) + '">' +
              '<span class="pz-piece-in" style="transform:rotate(' + r * 90 + 'deg)">' +
              '<svg class="art" viewBox="' + col * 100 + ' ' + row * 100 + ' 100 100" aria-hidden="true" focusable="false"><use href="#pz-pc"/></svg>' +
              '</span></button>'
            );
          })
          .join('') +
        '<svg class="art pz-whole" viewBox="0 0 300 200" aria-hidden="true" focusable="false"><use href="#pz-pc"/></svg>' +
        '<svg class="art pz-ghost" viewBox="0 0 300 200" aria-hidden="true" focusable="false"><use href="#pz-pc"/></svg>' +
        '</div>' +
        '<div class="pz-back" aria-hidden="true">' +
        '<p class="pz-back-text hand">' + esc(b.back || '') + '</p>' +
        '<div class="pz-back-addr"><span class="pz-back-stamp"></span><i></i><i></i><i></i></div>' +
        '</div>' +
        '</div></div></div>';
      const card = ctx.board.querySelector('.pz-card');
      const pieces = Array.from(ctx.board.querySelectorAll('.pz-piece'));
      const okCount = () => rot.filter((r) => r % 4 === 0).length;
      ctx.progress(okCount(), rot.length);
      pieces.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (ctx.over) return;
          const i = Number(btn.dataset.i);
          rot[i] += 1; // 시계 방향으로 90도
          btn.firstElementChild.style.transform = 'rotate(' + rot[i] * 90 + 'deg)';
          Sound.paper();
          ctx.progress(okCount(), rot.length);
          if (okCount() === rot.length) {
            ctx.over = true;
            pieces.forEach((p) => (p.disabled = true));
            ctx.later(() => {
              card.classList.add('joined'); // 이음매가 사라져요
              ctx.later(() => {
                card.classList.add('flipped'); // 뒤집혀서 뒷면이 나와요
                const back = card.querySelector('.pz-back');
                back.removeAttribute('aria-hidden');
                ctx.live(b.back || '');
                ctx.over = false;
                ctx.solved(REDUCED ? 0 : 1100);
              }, REDUCED ? 80 : 750);
            }, REDUCED ? 50 : 420);
          }
        });
      });
      ctx.state = { card };
    },
    hint(ctx) {
      const card = ctx.state.card;
      card.classList.add('ghost'); // 맞는 그림이 흐리게 겹쳐 보여요
      ctx.later(() => card.classList.remove('ghost'), HINT_SHOW);
    },
  };

  /* =========================================================
     4. 기억 순서 맞추기 (노을역)
     ========================================================= */
  // 사진이 빈 자리로 옮겨 가는 움직임 (처음 자리 → 새 자리)
  function moveTo(el, target) {
    const a = el.getBoundingClientRect();
    target.appendChild(el);
    if (REDUCED) return;
    const z = el.getBoundingClientRect();
    if (!z.width) return;
    el.style.transition = 'none';
    el.style.transformOrigin = '0 0';
    el.style.transform = 'translate(' + (a.left - z.left) + 'px,' + (a.top - z.top) + 'px) scale(' + a.width / z.width + ')';
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el.style.transition = 'transform .55s cubic-bezier(.3, .8, .3, 1)';
        el.style.transform = '';
      })
    );
  }

  const order = {
    mount(ctx) {
      const b = ctx.beat;
      const photos = b.photos || [];
      const start = b.start || photos.map((p, i) => i + 1);
      const tl = b.timeline || ['', ''];
      ctx.board.innerHTML =
        '<div class="pz-order">' +
        '<div class="pz-pile">' +
        start
          .map((n) => {
            const ph = photos[n - 1] || {};
            return (
              '<div class="pz-cell"><button type="button" class="pz-photo" data-n="' + n + '" aria-label="' + esc(ph.caption) + '">' +
              '<span class="pz-ph-img">' + ART.puzzle.photo(ph.id) + '</span>' +
              '<span class="pz-ph-cap hand" aria-hidden="true">' + esc(ph.caption) + '</span></button></div>'
            );
          })
          .join('') +
        '</div>' +
        '<div class="pz-timeline" aria-hidden="true"><span>' + esc(tl[0]) + '</span><i></i><span>' + esc(tl[1]) + '</span></div>' +
        '<ol class="pz-slots">' + photos.map((p, i) => '<li class="pz-slot"><span class="pz-slot-n" aria-hidden="true">' + (i + 1) + '</span></li>').join('') + '</ol>' +
        '</div>';
      const slots = Array.from(ctx.board.querySelectorAll('.pz-slot'));
      const btns = Array.from(ctx.board.querySelectorAll('.pz-photo'));
      // 사진이 빠져나가도 자리가 줄어들지 않게 처음 높이를 기억해요
      const keepCells = () => ctx.board.querySelectorAll('.pz-cell').forEach((c) => (c.style.minHeight = c.offsetHeight + 'px'));
      requestAnimationFrame(keepCells);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => !ctx.over && keepCells());
      let next = 0; // 다음에 놓을 사진 (0부터)
      ctx.progress(0, photos.length);
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (ctx.over || btn.dataset.placed) return;
          const n = Number(btn.dataset.n);
          if (n !== next + 1) {
            // 틀리면 그 사진만 살짝 흔들려요 (앞에서 맞춘 건 그대로)
            btn.classList.remove('shake');
            void btn.offsetWidth;
            btn.classList.add('shake');
            return;
          }
          btn.dataset.placed = '1';
          btn.disabled = true;
          moveTo(btn, slots[next]);
          slots[next].classList.add('filled');
          next += 1;
          Sound.found();
          ctx.progress(next, photos.length, (photos[n - 1] || {}).caption);
          if (next === photos.length) {
            // 빈 사진 자리를 접고, 왼쪽부터 차례로 따뜻하게 빛나요
            ctx.later(() => ctx.board.querySelector('.pz-order').classList.add('done'), REDUCED ? 0 : 600);
            slots.forEach((s, i) => ctx.later(() => s.classList.add('warm'), (REDUCED ? 0 : 700) + i * (REDUCED ? 0 : 260)));
            ctx.solved(REDUCED ? 0 : 1300);
          } else {
            const rest = btns.find((x) => !x.dataset.placed);
            if (rest) rest.focus({ preventScroll: true });
          }
        });
      });
      ctx.state = { btns, get next() { return next; } };
    },
    hint(ctx) {
      const want = ctx.state.next + 1;
      const btn = ctx.state.btns.find((x) => Number(x.dataset.n) === want);
      if (!btn) return;
      btn.classList.add('hinted');
      ctx.later(() => btn.classList.remove('hinted'), HINT_SHOW);
    },
  };

  const KINDS = { difference, hidden, rotate, order };

  /* =========================================================
     공통 창: 제목, 안내, 진행 표시, [힌트] [건너뛰기] → 다 풀면 [계속]
     ========================================================= */
  function open(beat, done) {
    const kind = KINDS[beat.kind];
    if (!kind) {
      done({ solved: false });
      return;
    }
    const p = UI.Overlay.open(
      'paper puzzle-panel pz-k-' + beat.kind,
      '<header class="diary-head"><span>퍼즐</span><span>' + esc(stationName(beat.id)) + '</span></header>' +
        '<h2 class="pz-title">' + esc(beat.title || '') + '</h2>' +
        (beat.guide ? '<p class="pz-guide">' + esc(beat.guide) + '</p>' : '') +
        '<div class="pz-board"></div>' +
        '<p class="sr-only" aria-live="polite" data-live></p>' +
        '<div class="pz-bar"><span class="pz-progress"></span><span class="pz-tools">' +
        '<button type="button" class="btn ghost small" data-act="hint" hidden>힌트</button>' +
        '<button type="button" class="btn ghost small" data-act="skip">건너뛰기</button>' +
        '<button type="button" class="btn primary" data-act="next" hidden>계속</button>' +
        '</span></div>',
      { label: beat.title || '퍼즐' }
    );
    const progEl = p.querySelector('.pz-progress');
    const liveEl = p.querySelector('[data-live]');
    const hintBtn = p.querySelector('[data-act="hint"]');
    const skipBtn = p.querySelector('[data-act="skip"]');
    const nextBtn = p.querySelector('[data-act="next"]');
    let ended = false;
    let solvedOnce = false;

    const ctx = {
      beat,
      panel: p,
      board: p.querySelector('.pz-board'),
      over: false,
      timers: [],
      state: null,
      later(fn, ms) {
        const t = setTimeout(fn, ms);
        this.timers.push(t);
        return t;
      },
      live(text) {
        liveEl.textContent = text;
      },
      progress(n, total, name) {
        const t = fmt(beat.progress, n, total);
        progEl.textContent = t;
        if (name) this.live(name + ', ' + t);
      },
      solved(extra) {
        if (solvedOnce) return;
        solvedOnce = true;
        this.over = true;
        clearTimeout(hintTimer);
        hintBtn.hidden = true;
        skipBtn.hidden = true;
        p.classList.add('pz-solved');
        sparkle(this.board);
        Sound.success();
        this.later(() => {
          nextBtn.hidden = false;
          nextBtn.focus({ preventScroll: true });
        }, (REDUCED ? 300 : 1000) + (extra || 0));
      },
    };

    const end = (solved) => {
      if (ended) return;
      ended = true;
      clearTimeout(hintTimer);
      ctx.timers.forEach(clearTimeout);
      document.querySelectorAll('.pz-fly').forEach((f) => f.remove());
      Sound.paper();
      UI.Overlay.close();
      done({ solved });
    };

    const hintTimer = setTimeout(() => {
      if (!ctx.over) hintBtn.hidden = false;
    }, HINT_DELAY);
    hintBtn.addEventListener('click', () => {
      if (ctx.over || hintBtn.disabled) return;
      hintBtn.disabled = true;
      kind.hint(ctx);
      ctx.later(() => (hintBtn.disabled = false), HINT_SHOW);
    });
    skipBtn.addEventListener('click', () => end(false));
    nextBtn.addEventListener('click', () => end(true));

    kind.mount(ctx);

    // 처음 포커스: 누를 조각이 있는 퍼즐은 첫 조각, 그림을 눌러야 하는 퍼즐은 [건너뛰기]
    setTimeout(() => {
      if (ended) return;
      const f = kind.focusSkip ? skipBtn : ctx.board.querySelector('button:not([disabled])');
      if (f) f.focus({ preventScroll: true });
    }, REDUCED ? 20 : 120);
  }

  window.Puzzle = { open };
})();
