/* =========================================================
   밤기차 일기 — 클로즈업 (closeups.js)
   장면 속 물건을 누르면 화면 가득 크게 보고, 손으로 작은 동작을 해요.
   밖으로 꺼내는 건 window.Closeup = { open(spot, done) } 하나뿐이에요.
   창이 닫히면 done({ done: 동작을 끝까지 했는지 })를 불러요.

   - 글(caption, doneCaption 등)은 story.js의 explore spot에, 그림은 art.js의 ART.closeup[spot.id]에 있어요.
   - 손동작은 pointer 이벤트(마우스와 터치를 같이). 모든 동작은 누르기(또는 Enter)만으로도 끝까지 할 수 있어요.
   - kind: drag-return(시계) / unfold(접힌 종이) / split(붕어빵) / pull(고양이 밑 종이) /
           peel(엽서 벽) / lift(공중전화) / shake(벚나무) / flip(시계 카드)
   ========================================================= */
(function () {
  'use strict';

  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const esc = (s) => UI.esc(s);

  // 화면 좌표 → 그림(viewBox) 좌표
  function svgPt(svg, e) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 150, y: 150 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  // 누르기·끌기 공통. h = { down(e), move(e), up(e), press(), cancel() }
  // 조금이라도 끌면(8px) 끌기, 아니면 누르기. 키보드 Enter/Space는 누르기
  function bindZone(zone, h) {
    let act = null;
    zone.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      try {
        zone.setPointerCapture(e.pointerId);
      } catch (err) {
        /* 무시 */
      }
      act = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      if (h.down) h.down(e);
    });
    zone.addEventListener('pointermove', (e) => {
      if (!act || e.pointerId !== act.id) return;
      if (!act.moved && Math.hypot(e.clientX - act.x, e.clientY - act.y) > 8) act.moved = true;
      if (act.moved && h.move) h.move(e);
    });
    zone.addEventListener('pointerup', (e) => {
      if (!act || e.pointerId !== act.id) return;
      const moved = act.moved;
      act = null;
      if (moved) {
        if (h.up) h.up(e);
      } else if (h.press) h.press(e); // 포인터로 누르기는 어디를 눌렀는지(e)도 넘겨요
    });
    zone.addEventListener('pointercancel', () => {
      if (!act) return;
      act = null;
      if (h.cancel) h.cancel();
    });
    zone.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (h.press) h.press(null); // 키보드는 null
    });
  }

  // 같은 class를 다시 붙여 CSS 움직임을 처음부터 (흔들림 등)
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }

  /* =========================================================
     되풀이역: 멈춘 시계 — 분침을 끌어 돌리면 따라 돌고, 놓으면 '틱' 7시 30분으로
     누르기만 하면: 누를 때마다 15분 갔다가 돌아와요
     ========================================================= */
  const dragReturn = {
    mount(ctx) {
      const hand = ctx.svg.querySelector('.cu-minute');
      const BASE = 180; // 30분
      let angle = BASE;
      let pointer = null; // 끌기 중 지난 포인터 각도
      const set = (a, smooth) => {
        angle = a;
        hand.style.transition = smooth ? '' : 'none';
        hand.style.transform = 'rotate(' + a + 'deg)';
      };
      const pAngle = (e) => {
        const p = svgPt(ctx.svg, e);
        return (Math.atan2(p.x - 150, -(p.y - 146)) * 180) / Math.PI;
      };
      const snapBack = () => {
        const k = Math.round((angle - BASE) / 360);
        set(BASE + 360 * k, true);
        ctx.later(() => {
          Sound.tick();
          ctx.complete();
        }, REDUCED ? 0 : 380);
      };
      set(BASE, false);
      bindZone(ctx.zone, {
        down(e) {
          pointer = pAngle(e);
        },
        move(e) {
          const a = pAngle(e);
          let d = a - pointer;
          if (d > 180) d -= 360;
          if (d < -180) d += 360;
          pointer = a;
          set(angle + d, false);
        },
        up() {
          snapBack();
        },
        cancel() {
          snapBack();
        },
        press() {
          set(angle + 90, true);
          Sound.tick();
          ctx.later(snapBack, REDUCED ? 250 : 520);
        },
      });
    },
  };

  /* =========================================================
     되풀이역: 접힌 종이 — 누를 때마다 한 번씩 펼쳐져요 (2번). 다 펼치면 주운 일기
     ========================================================= */
  const unfold = {
    mount(ctx) {
      let step = 0;
      ctx.svg.setAttribute('data-step', '0');
      bindZone(ctx.zone, {
        press() {
          if (step >= 2) return;
          step += 1;
          ctx.svg.setAttribute('data-step', String(step));
          Sound.rustle();
          if (step === 2) ctx.complete();
        },
      });
    },
  };

  /* =========================================================
     한입역: 붕어빵 — 옆으로 끌면 반으로 쪼개지며 김이 올라요. 누르기만 하면 두 번
     ========================================================= */
  const split = {
    mount(ctx) {
      let presses = 0;
      let done = false;
      let sx = null;
      const doSplit = () => {
        if (done) return;
        done = true;
        ctx.svg.classList.add('cracked', 'split');
        Sound.rustle();
        ctx.complete();
      };
      bindZone(ctx.zone, {
        down(e) {
          sx = svgPt(ctx.svg, e).x;
        },
        move(e) {
          if (sx === null || done) return;
          ctx.svg.classList.add('cracked');
          if (Math.abs(svgPt(ctx.svg, e).x - sx) > 40) doSplit();
        },
        up() {
          sx = null;
        },
        cancel() {
          sx = null;
        },
        press() {
          if (done) return;
          presses += 1;
          if (presses >= 2) doSplit();
          else {
            ctx.svg.classList.add('cracked');
            replay(ctx.svg, 'nudge');
            Sound.tick();
          }
        },
      });
    },
  };

  /* =========================================================
     한입역: 고양이 — 배 밑 종이를 천천히 끌어내요 (0 → 1). 너무 빨리 끌면 뒤척이고 1초 동안 못 끌어요
     누르기만 하면: 천천히 다섯 번. 빠르게 연타하면 똑같이 뒤척여요
     ========================================================= */
  const pull = {
    mount(ctx) {
      const sheet = ctx.svg.querySelector('.cu-sheet');
      const VX = 70;
      const VY = 50;
      const LEN = Math.hypot(VX, VY);
      let prog = 0;
      let locked = false;
      let done = false;
      let last = null;
      let lastPress = 0;
      const show = (smooth) => {
        sheet.style.transition = smooth ? '' : 'none';
        sheet.style.transform = 'translate(' + (VX * prog).toFixed(1) + 'px,' + (VY * prog).toFixed(1) + 'px)';
      };
      const stir = () => {
        locked = true;
        last = null;
        ctx.svg.classList.add('stir');
        ctx.caption(ctx.cu.stirCaption);
        prog = Math.max(0, prog - 0.15);
        show(true);
        ctx.later(() => {
          locked = false;
          ctx.svg.classList.remove('stir');
          ctx.caption(ctx.cu.caption);
        }, 1000);
      };
      const advance = (d, smooth) => {
        prog = Math.min(1, prog + d);
        show(smooth);
        if (prog >= 1 && !done) {
          done = true;
          Sound.purr();
          ctx.complete();
        }
      };
      show(false);
      bindZone(ctx.zone, {
        down(e) {
          last = { p: svgPt(ctx.svg, e), t: performance.now() };
        },
        move(e) {
          if (locked || done || !last) return;
          const p = svgPt(ctx.svg, e);
          const t = performance.now();
          const proj = ((p.x - last.p.x) * VX + (p.y - last.p.y) * VY) / LEN;
          const dt = Math.max(1, t - last.t);
          last = { p, t };
          if (proj <= 0) return;
          if (proj / dt > 0.45) {
            stir(); // 너무 빨리 끌었어요
            return;
          }
          advance(proj / 150, false);
        },
        up() {
          last = null;
        },
        cancel() {
          last = null;
        },
        press() {
          if (locked || done) return;
          const t = performance.now();
          const quick = t - lastPress < 650;
          lastPress = t;
          if (quick) stir();
          else advance(0.2, true);
        },
      });
    },
  };

  /* =========================================================
     안부역: 엽서 벽 — 맨 앞 엽서를 누르면(또는 위로 끌면) 옆으로 비켜나요. 3장을 들추면 일기 페이지
     ========================================================= */
  const peel = {
    mount(ctx) {
      const cards = Array.from(ctx.svg.querySelectorAll('.cu-card')).sort((a, b) => a.dataset.i - b.dataset.i);
      let n = 0;
      let sy = null;
      const peelOne = () => {
        if (n >= cards.length) return;
        cards[n].classList.add('peeled', n % 2 ? 'to-l' : 'to-r');
        n += 1;
        Sound.rustle();
        if (n === cards.length) {
          ctx.svg.classList.add('revealed');
          ctx.complete();
        }
      };
      bindZone(ctx.zone, {
        down(e) {
          sy = svgPt(ctx.svg, e).y;
        },
        move(e) {
          if (sy === null) return;
          if (sy - svgPt(ctx.svg, e).y > 30) {
            peelOne();
            sy = null;
          }
        },
        up() {
          sy = null;
        },
        cancel() {
          sy = null;
        },
        press() {
          peelOne();
        },
      });
    },
  };

  /* =========================================================
     안부역: 공중전화 — 수화기를 위로 끌거나 누르면 귀에 대듯 커지고 신호음. 다시 누르면 내려놓아요
     창을 닫을 때도 반드시 소리를 꺼요
     ========================================================= */
  const lift = {
    mount(ctx) {
      let up = false;
      let sy = null;
      const toggle = () => {
        up = !up;
        ctx.svg.classList.toggle('lifted', up);
        if (up) {
          Sound.dialTone();
          ctx.complete();
        } else Sound.stopTone();
      };
      ctx.stops.push(() => Sound.stopTone());
      bindZone(ctx.zone, {
        down(e) {
          sy = svgPt(ctx.svg, e).y;
        },
        move(e) {
          if (sy === null || up) return;
          if (sy - svgPt(ctx.svg, e).y > 30) {
            toggle();
            sy = null;
          }
        },
        up() {
          sy = null;
        },
        cancel() {
          sy = null;
        },
        press() {
          toggle();
        },
      });
    },
  };

  /* =========================================================
     노을역: 벚나무 — 가지를 좌우로 흔들면(끌기 2번 또는 누르기 3번) 꽃잎이 쏟아지고,
     한 장이 천천히 내려와요. 그걸 누르면(또는 Enter) 손바닥에 받아요
     ========================================================= */
  const shake = {
    mount(ctx) {
      let state = 'idle'; // idle → falling → caught
      let presses = 0;
      let ext = null;
      let dir = 0;
      const wiggle = () => {
        replay(ctx.svg, 'wiggle');
        Sound.rustle();
      };
      const doShake = () => {
        if (state !== 'idle') return;
        state = 'falling';
        wiggle();
        ctx.svg.classList.add('shaken');
        ctx.later(() => {
          ctx.caption(ctx.cu.fallCaption);
          ctx.svg.classList.add('falling');
        }, REDUCED ? 0 : 700);
      };
      const catchIt = () => {
        state = 'caught';
        ctx.svg.classList.add('caught');
        Sound.found();
        ctx.caption(ctx.cu.doneCaption);
        ctx.later(() => ctx.svg.classList.add('blown'), REDUCED ? 500 : 1800);
        ctx.later(() => ctx.complete(), REDUCED ? 600 : 2000);
      };
      bindZone(ctx.zone, {
        down(e) {
          ext = svgPt(ctx.svg, e).x;
          dir = 0;
        },
        move(e) {
          if (state !== 'idle' || ext === null) return;
          const x = svgPt(ctx.svg, e).x;
          if (dir === 0) {
            if (Math.abs(x - ext) > 18) {
              dir = x > ext ? 1 : -1;
              ext = x;
              wiggle();
            }
            return;
          }
          if ((x - ext) * dir > 0) {
            ext = x; // 같은 쪽으로 더 끌었어요
            return;
          }
          if (Math.abs(x - ext) > 18) doShake(); // 반대쪽으로 한 번 더 = 두 번 흔들기
        },
        up() {
          ext = null;
        },
        cancel() {
          ext = null;
        },
        press() {
          if (state === 'idle') {
            presses += 1;
            if (presses >= 3) doShake();
            else wiggle();
          } else if (state === 'falling') catchIt();
        },
      });
    },
  };

  /* =========================================================
     노을역: 시계 카드 — 카드를 누르면 뒤집혀 뒷면 글이 보여요. 가운데 아래 카드는 일기 페이지
     키보드(Enter)는 아직 안 뒤집은 카드를 차례로 뒤집어요
     ========================================================= */
  const flip = {
    mount(ctx) {
      const cards = Array.from(ctx.svg.querySelectorAll('.cu-cc'));
      const flipCard = (el) => {
        if (el.classList.contains('flipped') || el.classList.contains('flipping')) return;
        Sound.rustle();
        if (REDUCED) el.classList.add('flipped');
        else {
          el.classList.add('flipping');
          ctx.later(() => el.classList.add('flipped'), 230);
          ctx.later(() => el.classList.remove('flipping'), 500);
        }
        if (el.dataset.page === '1') ctx.later(() => ctx.complete(), REDUCED ? 200 : 700);
      };
      bindZone(ctx.zone, {
        press(e) {
          if (e) {
            const p = svgPt(ctx.svg, e);
            const hit = cards.find((c) => Math.abs(p.x - Number(c.dataset.x)) < 42 && Math.abs(p.y - Number(c.dataset.y)) < 54);
            if (hit) flipCard(hit);
            return;
          }
          const next = cards.find((c) => !c.classList.contains('flipped') && !c.classList.contains('flipping'));
          if (next) flipCard(next);
        },
      });
    },
  };

  const KINDS = { 'drag-return': dragReturn, unfold, split, pull, peel, lift, shake, flip };

  /* =========================================================
     공통 창: 화면 가득 그림, 아래에 손글씨 글, 오른쪽 위 [돌아가기] (Esc도 돼요)
     ========================================================= */
  function open(spot, done) {
    const cu = spot.closeup || {};
    const kind = KINDS[cu.kind];
    const art = ART.closeup && ART.closeup[spot.id];
    if (!kind || !art) {
      done({ done: true });
      return;
    }
    let finished = false;
    let completed = false;
    const timers = [];
    const p = UI.Overlay.open(
      'closeup-panel cu-' + spot.id,
      '<div class="cu-bg" style="background:' + art.bg + '"></div>' +
        '<div class="cu-stage"><div class="cu-zone" role="button" tabindex="0" aria-label="' + esc(spot.label) + '">' +
        ART.puzzle.svg('0 0 300 300', art.art(cu), 'cu-svg') +
        '</div></div>' +
        '<div class="cu-vignette" aria-hidden="true"></div>' +
        '<p class="cu-caption hand" aria-live="polite">' + esc(cu.caption || '') + '</p>' +
        '<button type="button" class="btn ghost light small cu-back" data-act="back">' + esc(SCENE_TEXT.back) + '</button>',
      { closable: true, label: spot.label, onClose: () => finish() }
    );
    const backBtn = p.querySelector('[data-act="back"]');
    const captionEl = p.querySelector('.cu-caption');
    const ctx = {
      spot,
      cu,
      panel: p,
      zone: p.querySelector('.cu-zone'),
      svg: p.querySelector('.cu-svg'),
      stops: [], // 창이 닫힐 때 꼭 해야 할 일 (소리 끄기 등)
      later(fn, ms) {
        const t = setTimeout(() => {
          if (!finished) fn();
        }, ms);
        timers.push(t);
        return t;
      },
      caption(text) {
        if (text) captionEl.textContent = text;
      },
      // 동작을 끝까지 했어요: 다 한 글 → 1초 뒤 [돌아가기]가 밝게. 주운 일기면 잠시 뒤 저절로 닫혀요
      complete() {
        if (completed) return;
        completed = true;
        this.caption(cu.doneCaption);
        if (spot.found) {
          // 다 한 글이 있으면 읽을 시간을 조금 더 줘요
          this.later(() => UI.Overlay.close(), cu.doneCaption ? (REDUCED ? 1400 : 2200) : REDUCED ? 300 : 1000);
          return;
        }
        this.later(() => backBtn.classList.add('ready'), REDUCED ? 0 : 1000);
      },
    };

    function finish() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      ctx.stops.forEach((fn) => {
        try {
          fn();
        } catch (e) {
          /* 무시 */
        }
      });
      done({ done: completed });
    }

    backBtn.addEventListener('click', () => UI.Overlay.close());
    kind.mount(ctx);
    // 처음 포커스는 그림(누르는 곳)에
    setTimeout(() => {
      if (!finished) ctx.zone.focus({ preventScroll: true });
    }, REDUCED ? 20 : 120);
  }

  window.Closeup = { open };
})();
