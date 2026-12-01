/* =========================================================
   밤기차 일기 — 시점 연출 (cinema.js)
   주인공 눈으로 보는 장면. 화면 전체를 덮는 층(#cinema)에서 진행해요.
   밖으로 꺼내는 건 window.Cinema = { play(id, done), run(script, done, opts), has(id) }.

   - 장면 글은 story.js의 CINEMA에, 그림은 art.js의 ART.cine에 있어요.
   - 장면 하나 = async 함수 (k) => { ... }. k(도구 모음)로 눈꺼풀, 흐림, 기울기, 둘러보기, 걸음,
     내 손, 문, 하얀 빛, 모자 챙, 자막, 소리를 다뤄요.
   - [건너뛰기]를 누르면 기다림·자막·소리가 모두 건너뛰어지고, 장면 함수는 끝까지 바로 달려서 마지막 상태가 돼요.
   - '움직임 줄이기' 환경: 움직임 없이 장면이 부드럽게 바뀌고 자막만 이어져요. requestAnimationFrame은 쓰지 않아요.
   ========================================================= */
(function () {
  'use strict';

  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const esc = (s) => UI.esc(s);
  const SCENES = {};
  let active = null;

  function strongSkip() {
    const demo = new URLSearchParams(location.search).get('demo') === '1';
    return demo || !!(window.Diary && Diary.data && Diary.data.previous);
  }

  // 모자 챙 그림자: 엔딩 B 동안 계속 (시점 연출이 끝나도 남아요)
  function brimEl() {
    let el = document.getElementById('cn-brim');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cn-brim';
      el.className = 'cn-brim';
      el.setAttribute('aria-hidden', 'true');
      document.getElementById('app').appendChild(el);
    }
    return el;
  }

  function run(script, done, opts) {
    const o = opts || {};
    const app = document.getElementById('app');
    const root = document.createElement('div');
    root.id = 'cinema';
    root.className = 'cinema' + (REDUCED ? ' reduced' : '');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', o.label || '장면');
    root.innerHTML =
      '<div class="cn-view"><div class="cn-bob"><div class="cn-shots"></div><div class="cn-doors"></div><div class="cn-hands"></div></div><div class="cn-dip" aria-hidden="true"></div></div>' +
      '<div class="cn-white" aria-hidden="true"></div>' +
      '<div class="cn-lids" aria-hidden="true"><i class="cn-lid top"></i><i class="cn-lid bot"></i></div>' +
      '<div class="cn-sub" hidden><span class="cn-who" hidden></span><p class="cn-text"></p><span class="cn-next" aria-hidden="true" hidden>▼</span></div>' +
      '<i class="cn-bar top" aria-hidden="true"></i><i class="cn-bar bot" aria-hidden="true"></i>' + // 영화 띠
      '<p class="sr-only cn-sr" aria-live="polite"></p>' +
      '<button type="button" class="cn-skip' + (o.strongSkip || strongSkip() ? ' strong' : '') + '">' + esc(CINEMA.skip) + '</button>';
    app.appendChild(root);
    app.classList.add('in-cinema');
    void root.offsetWidth;
    root.classList.add('bars'); // 위아래 검은 띠가 0.5초 동안 들어와요
    UI.Dialogue.hide();

    const $ = (sel) => root.querySelector(sel);
    const view = $('.cn-view');
    const bob = $('.cn-bob');
    const subEl = $('.cn-sub');
    const whoEl = $('.cn-who');
    const textEl = $('.cn-text');
    const nextEl = $('.cn-next');
    const srEl = $('.cn-sr');
    const skipBtn = $('.cn-skip');
    let skipping = false;
    let ended = false;
    let pending = null; // { kind: 'time' | 'sub' | 'tap', advance(), force() }
    const timers = new Set();
    const state = { blur: 0, tilt: 0 };
    const dipEl = $('.cn-dip');
    let tone = 'night'; // 장면 전환 때 잠깐 빠지는 색: 밤에는 어둡게('night'), 새벽에는 따뜻한 흰색('dawn')

    const later = (fn, ms) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
      return t;
    };
    const ms = (v) => (skipping || REDUCED ? 0 : v);
    const settle = (el, dur) => {
      el.style.transitionDuration = ms(dur) + 'ms';
    };

    // ---------- 자막 ----------
    let typing = false;
    let typeTimer = null;
    let full = '';
    const finishTyping = () => {
      typing = false;
      clearTimeout(typeTimer);
      textEl.textContent = full;
      nextEl.hidden = false;
    };
    const hideSub = () => {
      typing = false;
      clearTimeout(typeTimer);
      subEl.hidden = true;
    };
    function sub(kind, text, who) {
      if (skipping) return Promise.resolve();
      full = String(text || '');
      subEl.hidden = false;
      subEl.className = 'cn-sub kind-' + kind;
      whoEl.hidden = !who;
      whoEl.textContent = who || '';
      srEl.textContent = (who ? who + ': ' : '') + full;
      nextEl.hidden = true;
      if (REDUCED || CONFIG.typingSpeed <= 0) finishTyping();
      else {
        typing = true;
        let i = 0;
        const chars = Array.from(full);
        textEl.textContent = '';
        const tick = () => {
          if (!typing) return;
          i += 1;
          textEl.textContent = chars.slice(0, i).join('');
          if (i >= chars.length) {
            finishTyping();
            return;
          }
          const ch = chars[i - 1];
          let d = CONFIG.typingSpeed;
          if ('.?!…'.indexOf(ch) >= 0) d *= 7;
          else if (',·\n'.indexOf(ch) >= 0) d *= 4;
          typeTimer = setTimeout(tick, d);
        };
        tick();
      }
      return new Promise((res) => {
        pending = {
          kind: 'sub',
          advance() {
            if (typing) {
              finishTyping();
              return false;
            }
            hideSub();
            res();
            return true;
          },
          force() {
            hideSub();
            res();
          },
        };
      });
    }

    function resolvePending(force) {
      if (!pending) return;
      const p = pending;
      if (force) {
        pending = null;
        p.force();
        return;
      }
      if (p.advance() !== false) pending = null;
    }

    // ---------- 도구 모음 ----------
    const k = {
      root,
      REDUCED,
      get skipped() {
        return skipping;
      },
      later,
      // ms 동안 기다려요 (건너뛰면 바로)
      wait(t) {
        if (skipping || !t) return Promise.resolve();
        return new Promise((res) => {
          const id = later(() => {
            if (pending && pending.id === id) pending = null;
            res();
          }, t);
          pending = {
            id,
            kind: 'time',
            advance: () => false, // 화면을 눌러도 시간은 그대로 흘러요
            force() {
              clearTimeout(id);
              timers.delete(id);
              res();
            },
          };
        });
      },
      say: (text, who) => sub('say', text, who || '차장'),
      narr: (text) => sub('narr', text),
      // 기다리지 않는 흐린 자막 (깜깜할 때 '덜컹, 덜컹.' 같은 것). null이면 지워요
      note(text) {
        if (skipping || !text) {
          hideSub();
          return;
        }
        subEl.hidden = false;
        subEl.className = 'cn-sub kind-note';
        whoEl.hidden = true;
        nextEl.hidden = true;
        textEl.textContent = text;
        srEl.textContent = text;
      },
      // 기다리지 않는 지문 (그림 속 무언가를 직접 누를 때까지 떠 있어요). null이면 지워요
      show(text) {
        if (skipping || !text) {
          hideSub();
          return;
        }
        typing = false;
        clearTimeout(typeTimer);
        full = String(text);
        subEl.hidden = false;
        subEl.className = 'cn-sub kind-narr kind-show';
        whoEl.hidden = true;
        nextEl.hidden = true;
        textEl.textContent = full;
        srEl.textContent = full;
      },
      // 그림 한 장. 다른 그림으로 바뀔 때는 두 그림을 겹쳐 녹이지 않아요:
      // 잠깐(0.22초) 어두워졌다가(새벽에는 따뜻한 흰색) 앞 그림을 통째로 지우고 새 그림으로 밝아져요.
      // cls에 'cut'이 있으면 바로 바꿔요 (같은 그림에서 표정만 바뀔 때). 새 그림은 바로 DOM에 들어가니 k.$로 바로 찾을 수 있어요
      shot(html, cls) {
        const shots = $('.cn-shots');
        const s = document.createElement('div');
        s.className = 'cn-shot in' + (cls ? ' ' + cls : '');
        s.innerHTML = html;
        const olds = Array.from(shots.children);
        const cut = skipping || !olds.length || (' ' + (cls || '') + ' ').indexOf(' cut ') >= 0;
        // 앞 그림의 것은 하나도 남기지 않아요: 내려가던 손도 그 자리에서 바로 화면 밖으로
        const clearOld = () => {
          olds.forEach((x) => x.remove());
          bob.classList.remove('stepdown');
          const hb = $('.cn-hands');
          if (olds.length && !hb.classList.contains('up')) {
            hb.style.transitionDuration = '0s';
            void hb.offsetWidth;
            later(() => {
              hb.style.transitionDuration = '';
            }, 40);
          }
        };
        if (cut) {
          clearOld();
          shots.appendChild(s);
          return s;
        }
        s.classList.add('pending'); // 어두워지는 동안은 안 보여요
        shots.appendChild(s);
        k.dip(() => {
          clearOld();
          s.classList.remove('pending');
          $('.cn-doors').classList.remove('pending');
        });
        return s;
      },
      // 잠깐 어두워졌다 밝아지기. mid()는 가장 어두울 때 (그림을 바꾸는 자리)
      dip(mid) {
        if (skipping) {
          if (mid) mid();
          return;
        }
        dipEl.className = 'cn-dip on ' + tone;
        later(() => {
          if (mid) mid();
          dipEl.classList.remove('on');
        }, 240);
      },
      tone(t) {
        tone = t === 'dawn' ? 'dawn' : 'night';
      },
      // 지금 그림 안에서 찾기
      $(sel) {
        const s = $('.cn-shots').lastElementChild;
        return s ? s.querySelector(sel) : null;
      },
      // 지금 그림 안 요소에 class 붙이기/떼기 (움직임은 CSS가)
      $all(sel) {
        const s = $('.cn-shots').lastElementChild;
        return s ? Array.from(s.querySelectorAll(sel)) : [];
      },
      on(sel, cls) {
        const els = k.$all(sel);
        els.forEach((el) => el.classList.add(cls));
        return els[0] || null;
      },
      off(sel, cls) {
        const els = k.$all(sel);
        els.forEach((el) => el.classList.remove(cls));
        return els[0] || null;
      },
      // 눈꺼풀: 0 = 감음, 1 = 다 뜸
      // 눈꺼풀: 0 = 감음 (위아래가 겹쳐 완전히 깜깜), 1 = 다 뜸. 가장자리가 오목해서 가운데부터 렌즈 모양으로 열려요
      lids(open, t) {
        const pct = Math.max(0, Math.min(1, open)) * 100;
        root.querySelectorAll('.cn-lid').forEach((lid) => {
          settle(lid, t || 0);
          lid.style.transform = 'translateY(' + (lid.classList.contains('top') ? -1 : 1) * pct + '%)';
        });
      },
      blur(px, t) {
        state.blur = px;
        settle(view, t || 0);
        view.style.filter = px ? 'blur(' + px + 'px)' : 'none';
      },
      tilt(deg, t) {
        state.tilt = deg;
        settle(view, t || 0);
        view.style.transform = deg ? 'rotate(' + deg + 'deg) scale(1.12)' : 'none';
      },
      // 둘러보기: 지금 그림 안 .cn-pan을 x%만큼 옮겨요 (+ = 왼쪽을 봄)
      pan(x, t) {
        const el = k.$('.cn-pan');
        if (!el) return;
        settle(el, t || 0);
        el.style.transform = 'translateX(' + x + '%)';
      },
      // 걸음 흔들림 (한 걸음마다 아래위로)
      walk(on) {
        bob.classList.toggle('walking', !!on && !REDUCED && !skipping);
      },
      // 내가 한 칸 내려설 때: 눈높이가 내려가며 장면이 조금 올라가고 그대로 있어요
      stepDown() {
        if (skipping || REDUCED) return;
        bob.classList.add('stepdown');
      },
      // 한 칸 내려설 때 화면이 한 번 덜컹
      jolt() {
        if (skipping || REDUCED) return;
        bob.classList.remove('jolt');
        void bob.offsetWidth;
        bob.classList.add('jolt');
        later(() => bob.classList.remove('jolt'), 700);
      },
      steps(n, gap) {
        if (skipping) return Promise.resolve();
        k.footsteps(n, gap);
        return k.wait(n * gap);
      },
      // 기다리지 않고 발소리만 (자막과 같이 걸을 때)
      footsteps(n, gap) {
        if (skipping) return;
        for (let i = 0; i < n; i++) later(() => !skipping && Sound.step(), i * gap);
      },
      // 내 손: html(손과 쥔 것)을 아래에서 올려요. null이면 내려요
      hands(html, cls) {
        const box = $('.cn-hands');
        if (html) {
          box.className = 'cn-hands' + (cls ? ' ' + cls : '');
          box.innerHTML = html;
          void box.offsetWidth;
          box.classList.add('up');
        } else box.classList.remove('up');
        return box;
      },
      // 든 손을 천천히 내려요 (t ms 동안)
      lower(t) {
        const box = $('.cn-hands');
        box.style.transitionDuration = ms(t) + 'ms';
        box.classList.remove('up', 'closer');
        later(() => {
          box.style.transitionDuration = '';
        }, ms(t) + 60);
      },
      // 어둡게(새벽이면 따뜻한 흰색) 덮은 채로 두기: 시점 연출이 끝나며 층이 걷힐 때 '어두워졌다 밝아지기'가 돼요
      blackout() {
        dipEl.className = 'cn-dip on ' + tone;
      },
      // 문 두 짝: 'closed' / 'open' / null(치움). 문은 지금 그림의 .cn-box 자리에 맞춰 서요
      doors(mode, t) {
        const box = $('.cn-doors');
        if (!mode) {
          box.innerHTML = '';
          return;
        }
        if (!box.firstChild) {
          box.innerHTML = '<div class="cn-door l">' + ART.cine.doorLeaf('l') + '</div><div class="cn-door r">' + ART.cine.doorLeaf('r') + '</div>';
          // 새 그림으로 바뀌는 중(어두워지는 중)이면 문짝도 가장 어두울 때 같이 나타나요 (앞 그림 위에 먼저 뜨지 않게)
          const last = $('.cn-shots').lastElementChild;
          box.classList.toggle('pending', !!(last && last.classList.contains('pending')));
          void box.offsetWidth;
        }
        box.querySelectorAll('.cn-door').forEach((d) => settle(d, t || 0));
        box.classList.toggle('open', mode === 'open');
      },
      white(on, t) {
        const el = $('.cn-white');
        settle(el, t || 0);
        el.classList.toggle('on', !!on);
      },
      dark(on, t) {
        settle(view, t || 0);
        view.classList.toggle('dark', !!on);
      },
      // 모자 챙 (엔딩 B 동안 계속, 시점 연출이 끝나도 남아요)
      brim(on) {
        const el = brimEl();
        el.style.transitionDuration = ms(900) + 'ms';
        void el.offsetWidth;
        el.classList.toggle('on', !!on);
        document.getElementById('app').classList.toggle('brim-on', !!on); // [건너뛰기]가 챙 아래로 비켜요
      },
      // 소리 (건너뛰는 중이면 안 내요). muffle은 건너뛰어도 상태는 맞춰요
      sound(name) {
        if (skipping || !window.Sound || typeof Sound[name] !== 'function') return;
        const args = Array.prototype.slice.call(arguments, 1);
        Sound[name].apply(Sound, args);
      },
      muffle(on, sec) {
        Sound.muffle(on, skipping ? 0.05 : sec);
      },
      buzz(p) {
        if (!skipping) Sound.buzz(p);
      },
      // 그림 속 요소를 직접 누를 때까지 (Space/Enter도 돼요)
      tap(el, label) {
        if (skipping || !el) return Promise.resolve();
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        if (label) el.setAttribute('aria-label', label);
        el.classList.add('cn-tap');
        return new Promise((res) => {
          const finish = () => {
            el.removeEventListener('click', onTap);
            el.classList.remove('cn-tap');
            res();
          };
          const onTap = (e) => {
            e.stopPropagation();
            if (pending && pending.kind === 'tap') {
              pending = null;
              finish();
            }
          };
          el.addEventListener('click', onTap);
          pending = { kind: 'tap', advance: () => (finish(), true), force: finish };
          setTimeout(() => {
            try {
              el.focus({ preventScroll: true });
            } catch (err) {
              /* 무시 */
            }
          }, 50);
        });
      },
    };

    // ---------- 입력 ----------
    root.addEventListener('click', (e) => {
      if (e.target.closest('.cn-skip')) return;
      if (pending && pending.kind === 'sub') resolvePending(false);
    });
    const onKey = (e) => {
      if (ended || UI.Overlay.isOpen()) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.target && e.target.closest && e.target.closest('button, input, textarea, a')) return;
      e.preventDefault();
      e.stopPropagation(); // 대사 상자나 엔딩 화면이 같이 넘어가지 않게
      if (pending && (pending.kind === 'sub' || pending.kind === 'tap')) resolvePending(false);
    };
    document.addEventListener('keydown', onKey, true);

    function skip() {
      if (skipping || ended) return;
      skipping = true;
      root.classList.add('skipping');
      skipBtn.disabled = true;
      hideSub();
      timers.forEach(clearTimeout);
      timers.clear();
      resolvePending(true);
    }
    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      skip();
    });

    function finish() {
      if (ended) return;
      ended = true;
      active = null;
      timers.forEach(clearTimeout);
      timers.clear();
      document.removeEventListener('keydown', onKey, true);
      Sound.muffle(false, 0.6); // 장면이 돌아오면 또렷하게
      app.classList.remove('in-cinema');
      root.classList.remove('bars'); // 띠가 빠져나가요
      // 다음 화면이 아래에서 먼저 시작하고, 시점 연출 층은 그 위에서 천천히 걷혀요
      if (done) done();
      root.classList.add('out');
      setTimeout(() => root.remove(), REDUCED || skipping ? 350 : 900);
    }

    active = { skip };
    Promise.resolve()
      .then(() => script(k))
      .catch((err) => {
        // 장면에 문제가 있어도 게임은 멈추지 않게
        if (window.console) console.error(err);
      })
      .then(finish);
    return active;
  }

  /* =========================================================
     장면에서 같이 쓰는 그림 묶음
     ========================================================= */
  // 게임 화면의 그림을 복사해서 시점 연출에 다시 써요 (id는 겹치지 않게 지워요)
  function copyLayer(sel) {
    const src = document.querySelector('#scene ' + sel);
    if (!src) return '';
    const c = src.cloneNode(true);
    c.removeAttribute('id');
    c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    c.querySelectorAll('[data-who], [data-spot]').forEach((n) => {
      n.removeAttribute('data-who');
      n.removeAttribute('data-spot');
    });
    c.style.opacity = '1';
    return c.outerHTML;
  }

  // 크게 그린 인물은 불투명하게: 같은 그림을 필터 없이 밑칠로 한 번 깔고, 그 위에 수채화 결을 올려요 (뒤 배경이 비치지 않게)
  function solid(svgHtml) {
    return '<div class="cn-solid">' + svgHtml.replace('class="art ', 'class="art cn-under ') + svgHtml + '</div>';
  }

  // 차장 얼굴 크게 + 뒤에 흐릿한 객차 (o: ART.cine.face 옵션). bg: 뒤에 깔 장면 층 (없으면 객차 안, '.station-layer'면 승강장)
  function faceShot(o, cls, bg) {
    const station = bg === '.station-layer';
    return '<div class="cn-backdrop' + (station ? ' at-station' : '') + '">' + copyLayer(bg || '.window-layer') + '</div><div class="cn-face ' + (cls || '') + '">' + solid(ART.cine.face(o)) + '</div>';
  }

  // 객차 안을 좌우로 넓게: 왼쪽 통로와 미닫이 문(둥근 유리창, '3'), 맞은편 빈 좌석 / 가운데 지금 객차 / 오른쪽 창문 하나 더
  function cabinWide() {
    return (
      '<div class="cn-pan cn-cabin">' +
      '<div class="cn-cab-left cn-wall"><div class="wainscot"></div><div class="cn-aisle"></div>' +
      '<div class="cn-cabdoor">' + ART.cine.cabinDoor() + '</div><div class="cn-seat"></div></div>' +
      '<div class="cn-cab-center">' + copyLayer('.window-layer') + '</div>' +
      '<div class="cn-cab-right cn-wall"><div class="wainscot"></div><div class="cn-sidewin">' + ART.cine.sideWindow() + '</div></div>' +
      '<div class="cn-walker">' + solid(ART.cine.conductor({ lantern: false })) + '</div>' +
      '</div>'
    );
  }

  /* =========================================================
     2. 오프닝: 눈 뜨기 — 깜깜 → 껌뻑 두 번 → 눈 뜸 → 두리번 → 승차권 → 차장 등장
     ========================================================= */
  SCENES.wake = async (k) => {
    const W = CINEMA.wake;
    // 0.0초: 깜깜함. 먹먹한 레일 소리. 창에 머리를 기대고 자던 자세 (흐리고 기울어짐)
    k.lids(0, 0);
    k.blur(6, 0);
    k.tilt(8, 0);
    k.muffle(true, 0.1);
    k.shot(cabinWide(), 'cut');
    k.note(W.clack);
    await k.wait(2000);
    // 2.0초: 첫 번째 껌뻑 (15%만, 0.4초 뒤 닫힘). 틈으로 흐릿한 노란 불빛
    k.lids(0.15, 260);
    await k.wait(660);
    k.lids(0, 260);
    await k.wait(940);
    // 3.6초: 두 번째 껌뻑 (40%, 0.8초 뒤 닫힘)
    k.lids(0.4, 320);
    await k.wait(1120);
    k.lids(0, 300);
    await k.wait(480);
    // 5.2초: 눈을 뜸 (1.2초). 흐림이 걷히고 기울기가 바로 서며, 소리가 또렷해져요
    k.note(null);
    k.lids(1, 1200);
    k.blur(0, 1200);
    k.tilt(0, 1200);
    k.muffle(false, 1.2);
    await k.wait(1400);
    // 6.6초: 가운데
    await k.narr(W.awake);
    // 왼쪽으로 둘러봄: 맞은편 빈 좌석, 통로, 닫힌 객차 문
    k.pan(14, 2400);
    await k.wait(2800);
    // 오른쪽으로 둘러봄: 창밖 달, 흐르는 불빛
    k.pan(-14, 3200);
    await k.wait(3000);
    await k.narr(W.window);
    // 가운데로 돌아와 아래를 내려다봄: 무릎 위 빈 일기장, 내 손이 승차권을 들어 올림
    k.pan(0, 1400);
    await k.wait(900);
    k.shot('<div class="cn-lapview">' + ART.cine.lap() + '</div>', 'look-down');
    await k.wait(700);
    k.sound('paper');
    k.hands('<div class="cn-held">' + Ticket.html({}) + '</div>' + ART.cine.hands('hold'), 'with-ticket');
    await k.wait(900);
    await k.narr(W.lap);
    // 승차권을 조금 더 가까이
    const hands = k.root.querySelector('.cn-hands');
    hands.classList.add('closer');
    await k.wait(700);
    await k.narr(W.blank);
    // 승차권을 든 손이 천천히 내려가며: 이름도, 어디서 탔는지도 기억나지 않는다.
    k.lower(2600);
    await k.narr(W.forget);
    // 왼쪽 객차 문이 드르륵 열리고, 차장이 왼쪽 통로를 따라 걸어온다 (발은 바닥선 위, 몸 전체가 보이게)
    k.hands(null);
    k.shot(cabinWide(), 'from-lap');
    k.pan(14, 0);
    await k.wait(900);
    k.sound('doorSlide');
    k.on('.cn-cabdoor', 'open');
    await k.wait(700);
    k.on('.cn-walker', 'come');
    await k.steps(4, 680);
    await k.wait(300);
    // 걸어오던 그림을 키우지 않고, 잠깐 어두워졌다 밝아지며 얼굴 장면으로. 얼굴이 뜨는 순간 바로: 아, 깨셨네요.
    k.shot(faceShot({}, 'cn-lean'));
    await k.wait(260);
    await k.say(W.hello);
    await k.wait(400);
    // 잠깐 어두워졌다 밝아지며 평소 객차 장면으로 (대사 상자는 그다음 줄부터)
    k.blackout();
    await k.wait(300);
  };

  // 객차 문 앞에서 본 바깥 (문 두 짝은 k.doors로 따로). 바깥(새벽 승강장)은 화면 전체이고, 그 위에 문 구멍이 뚫린 벽과 문틀(.cn-wallset).
  // o.person: 승강장의 차장 (ART.cine.conductor 옵션), o.back: 뒷모습으로 시작, o.at: 처음 자리 class ('at-door' | 'stepped', 숨겨 두려면 'hide'도)
  function doorScene(o) {
    const p = o || {};
    const fig = p.person ? (p.back ? ART.cine.conductorBack() : ART.cine.conductor(p.person)) : '';
    return (
      '<div class="cn-doorway">' +
      '<div class="cn-outside"><div class="cn-outbg">' + copyLayer('.station-layer') + '</div>' +
      (p.person ? '<div class="cn-person' + (p.at ? ' ' + p.at : '') + '">' + solid(fig) + '</div>' : '') +
      '</div>' +
      '<div class="cn-wallset"><div class="cn-wall"></div><div class="cn-box cn-frame"></div></div>' +
      '</div>'
    );
  }
  // 승강장 차장의 자리 (class 하나만): 'at-door'(문턱) → 'stepped'(한 칸 내려섬) → 'framed'(닫힌 문 유리창 안)
  function personAt(k, cls) {
    k.$all('.cn-person').forEach((el) => {
      el.classList.remove('at-door', 'stepped', 'framed');
      if (cls) el.classList.add(cls);
    });
  }
  // 승강장 차장을 다른 모습으로 바꿔 그려요 (돌아서기, 손 흔들기). 팔을 더하지 않고 그림째 바꿔요
  function personAs(k, svgHtml) {
    const el = k.$('.cn-person');
    if (el) el.innerHTML = solid(svgHtml);
  }

  // 모자 벗기 (엔딩 A·B 같이): 가슴 위까지 보이는 구도, 팔은 화면 밖. 모자가 위로 들려 올라가 화면 밖으로 사라지고
  // 모자에 눌린 머리가 드러나요. 챙 양 끝에 손끝만 살짝 보여요 (팔이 더 생기지 않게). bg: faceShot의 뒤 배경
  async function capOff(k, bg) {
    k.shot(faceShot({ under: true, tips: true }, '', bg), 'cut');
    await k.wait(800);
    k.on('.cn-cap', 'lift-off');
    await k.wait(1600);
  }

  // 낡은 수첩 (펼치면 첫 장에 손글씨). 글은 story.js에서
  function notebookHtml(title, lines, open) {
    return (
      '<div class="cn-held"><div class="cn-notebook' + (open ? ' open' : '') + '">' +
      '<div class="nb-page nb-left"></div>' +
      '<div class="nb-page nb-right"><p class="nb-title hand">' + esc(title) + '</p>' +
      (lines || []).map((l) => '<p class="nb-line hand">' + esc(l) + '</p>').join('') +
      '</div><div class="nb-cover"></div></div></div>'
    );
  }

  /* =========================================================
     3. 엔딩 B — 모자 씌워 주기 (capB), 문 너머 배웅 (leaveB), 손님을 깨우는 나 (loopB)
     ========================================================= */
  SCENES.capB = async (k) => {
    const C = CINEMA.capB;
    // 1. 차장 얼굴이 화면 가득 (모자 쓴 채). 잠깐 말없이 나를 본다
    k.shot(faceShot({}, 'cn-lean'));
    await k.wait(1900);
    // 2. 모자를 벗는다 (팔은 화면 밖, 모자가 위로 들려 사라짐) → 처음 보는 맨머리, 눌린 머리
    await capOff(k);
    await k.narr(C.bare);
    // 3. 모자의 안쪽(안감, 땀받이 띠)이 화면 위 가운데에서 다가오며 커지고 → 위쪽이 잠깐 어두워졌다가 → 얇게 휜 챙 그림자만 맨 위에 남아요.
    //    모자 안쪽은 가장 어두울 때 통째로 지워요 (지나간 뒤 반투명한 호가 남지 않게)
    k.shot(faceShot({ cap: false }) + '<div class="cn-lining">' + ART.cine.capLining() + '</div><div class="cn-capshade"></div>', 'cut');
    await k.wait(150);
    k.on('.cn-lining', 'near');
    await k.wait(1250);
    k.on('.cn-capshade', 'on');
    await k.wait(520);
    const lining = k.$('.cn-lining');
    if (lining) lining.remove();
    k.brim(true); // 이제부터 엔딩 B가 끝날 때까지 (엔딩 화면까지) 화면 맨 위에 같은 챙
    k.off('.cn-capshade', 'on');
    await k.wait(900);
    await k.narr(C.cap);
    // 4. 차장이 눈을 감고 웃는다
    k.shot(faceShot({ cap: false, eyes: 'closed', laugh: true, blush: true }));
    await k.wait(1000);
    await k.say(C.suits);
    // 5. 내 두 손에 수첩. 펼쳐진다
    k.hands(notebookHtml(C.notebookTitle, C.notebookLines, false) + ART.cine.hands('hold'), 'with-notebook');
    await k.wait(1100);
    const nb = k.root.querySelector('.cn-notebook');
    if (nb) nb.classList.add('open');
    k.sound('rustle');
    await k.wait(900);
    await k.narr(C.notebook);
    await k.say(C.oneQuestion);
    // 6. 수첩이 덮이고 손이 내려간다. 차장 얼굴(모자 없이)
    if (nb) nb.classList.remove('open');
    await k.wait(400);
    k.hands(null);
    k.shot(faceShot({ cap: false }));
    await k.wait(900);
    await k.say(C.write);
  };

  SCENES.leaveB = async (k) => {
    const L = CINEMA.leaveB;
    k.brim(true);
    // 1~2. 차장 얼굴 (모자 없이)
    k.shot(faceShot({ cap: false }), 'cut');
    await k.wait(700);
    await k.say(L.first);
    await k.say(L.bye);
    // 3. 객차 문 앞 (얼굴에서 어두워졌다 밝아지며). 문턱에 선 차장의 뒷모습 → 한 칸 내려서며 몸이 조금 내려가고 작아짐 →
    //    승강장에서 돌아서서 → 손을 흔든다 (흔드는 팔은 기본 팔을 바꿔 그려요. 팔이 하나 더 생기지 않게). 뒤로 새벽 승강장
    k.shot(doorScene({ person: { cap: false }, back: true, at: 'at-door' }));
    k.doors('open', 0);
    await k.wait(1100);
    k.sound('step');
    personAt(k, 'stepped');
    await k.wait(950);
    personAs(k, ART.cine.conductor({ cap: false, lantern: false, laugh: true }));
    await k.wait(650);
    personAs(k, ART.cine.conductor({ cap: false, wave: true, laugh: true }));
    await k.wait(300);
    await k.narr(L.wave);
    // 4. 문 두 짝이 닫힌다. 유리창 안에 손 흔드는 차장이 액자처럼
    k.sound('doorSlide');
    k.doors('closed', 1100);
    personAt(k, 'framed');
    await k.wait(1500);
    // 5. 기차가 움직인다. 유리창 속 차장과 승강장이 왼쪽으로 흘러가며 작아진다
    k.sound('rumble', 0.8);
    k.buzz([20, 40, 20]);
    k.on('.cn-outside', 'away');
    await k.wait(3600);
    // 6. 창밖이 다시 어두워진다 (먹먹하게)
    k.dark(true, 1400);
    k.muffle(true, 1.2);
    await k.wait(1700);
  };

  SCENES.loopB = async (k) => {
    const L = CINEMA.loopB;
    k.brim(true);
    // 1. 어두운 객차 통로를 걷는다
    k.shot('<div class="cn-fill cn-hall">' + ART.cine.aisle() + '</div>', 'cut');
    k.on('.cn-fill', 'moving');
    k.walk(true);
    k.footsteps(6, 620);
    await k.narr(L.run);
    // 2. 3호차 창가 자리 앞. 오프닝과 같은 객차(창, 커튼, 좌석)에서 창에 머리를 기대고 잠든 손님.
    //    통로 쪽에서 살짝 내려다보는 구도. 창밖은 오프닝처럼 밤이에요 (새 손님의 첫 밤이니 테마도 프롤로그로)
    k.walk(false);
    document.getElementById('app').dataset.theme = 'prologue';
    k.shot(
      '<div class="cn-fill cn-sleeper sl-sleep"><div class="cn-sl-room">' + copyLayer('.window-layer') + '</div>' +
        '<div class="cn-sl-seat"></div><div class="cn-passenger">' + solid(ART.cine.passenger()) + '</div></div>'
    );
    await k.wait(1300);
    await k.narr(L.seat);
    // 3. 손님의 눈이 껌뻑인다 (닫힘 → 살짝 → 닫힘 → 뜸). 오프닝에서 내가 했던 그대로, 이번엔 바깥에서
    const sl = k.$('.cn-sleeper');
    const eyes = (c) => {
      if (sl) sl.className = 'cn-fill cn-sleeper ' + c;
    };
    await k.wait(500);
    eyes('sl-peeking');
    await k.wait(450);
    eyes('sl-sleep');
    await k.wait(800);
    eyes('sl-awake');
    await k.wait(900);
    await k.narr(L.open);
    await k.say(L.hello, L.who);
    await k.say(L.blank, L.who);
    // 6. 내 손이 수첩을 펼친다. 첫 장 "오늘 하루는 어땠어요?"
    k.hands(notebookHtml(CINEMA.capB.notebookTitle, [], false) + ART.cine.hands('hold'), 'with-notebook');
    await k.wait(1000);
    const nb = k.root.querySelector('.cn-notebook');
    if (nb) nb.classList.add('open');
    k.sound('rustle');
    await k.wait(700);
    await k.narr(L.notebook);
  };

  /* =========================================================
     4. 엔딩 A — 같이 내리기 (getOffA)
        모자 벗기 → 고리에 걸기(가까이) → 표 끊기(찰칵, 구멍으로 새벽빛) → 문이 열리며 하얀 빛 → 먼저 내려서는 차장 →
        내가 내려서기(문틀이 양옆으로) → 뒤돌아보기(떠나는 빈 기차) → 차장의 이름 → 나란히 걷기와 마지막 물음 → '손님의 이야기'
     ========================================================= */
  // '{name}{이에요}' → 이름 끝 글자에 받침이 있으면 '이에요', 없으면 '예요' (엔딩의 fillDestination과 같은 방식)
  function fillName(tpl, name) {
    const n = String(name || '').trim();
    const last = n.slice(-1);
    const code = last ? last.charCodeAt(0) - 0xac00 : -1;
    const josa = code >= 0 && code < 11172 && code % 28 !== 0 ? '이에요' : '예요';
    return String(tpl || '').replace('{name}', n).replace('{이에요}', josa);
  }

  // 고정 비율(4:3) 무대: 화면을 덮도록 커지고 넘치는 곳은 잘려요. cls로 장면마다 배경과 움직임
  function stage(cls, inner) {
    return '<div class="cn-stagebox"><div class="cn-stage ' + cls + '">' + inner + '</div></div>';
  }
  // 표 한 장에 펀치, 구멍, 빛줄기를 붙여요 (표 그림은 ending.js의 Ticket)
  function addPunch(wrap) {
    if (!wrap) return;
    const t = wrap.querySelector('.ticket');
    if (t) t.insertAdjacentHTML('beforeend', '<i class="cn-hole" aria-hidden="true"></i>');
    wrap.insertAdjacentHTML('beforeend', '<i class="cn-beam" aria-hidden="true"></i><div class="cn-punch">' + ART.cine.puncher() + '</div>');
  }
  // 찰칵: 오른쪽에서 은색 펀치가 들어와 구멍을 뚫고, 그 구멍으로 따뜻한 빛줄기가 화면을 가로질러 점점 넓어져요
  async function punchTicket(k, wrap) {
    if (!wrap) return;
    const $w = (s) => wrap.querySelector(s);
    const punch = $w('.cn-punch');
    if (punch) punch.classList.add('in');
    await k.wait(1000);
    if (punch) punch.classList.add('snap');
    k.sound('punch');
    k.buzz(15);
    const hole = $w('.cn-hole');
    if (hole) hole.classList.add('on');
    await k.wait(280);
    const beam = $w('.cn-beam');
    if (beam) beam.classList.add('on');
    if (punch) punch.classList.remove('in', 'snap');
    await k.wait(700);
    if (beam) beam.classList.add('wide');
    await k.wait(900);
  }

  SCENES.getOffA = async (k) => {
    const A = CINEMA.getOffA;
    const v = Diary.getAnswer('destination');
    const dest = Diary.isAnswered(v) ? String(v) : null;
    // 2. 차장 얼굴 (모자 쓴 채)
    k.shot(faceShot({}), 'cut');
    await k.wait(700);
    await k.say(A.first);
    await k.say(A.alsoMe);
    // 3. 모자 벗기: 가슴 위까지, 팔은 화면 밖. 모자가 위로 들려 사라지고 눌린 머리 (엔딩 B와 같은 그림)
    await capOff(k);
    // 4. 고리에 걸기 (가까이): 놋쇠 고리만 크게. 위에서 모자가 내려와 걸리고 두어 번 흔들리다 멈춰요. 팔·사람은 안 보여요
    k.shot(stage('st-hookclose', ART.cine.hookClose() + '<div class="cn-hangcap"><div class="cn-hangcap-in">' + ART.cine.capSide() + '</div></div>'));
    await k.wait(900);
    k.on('.cn-hangcap', 'on');
    await k.wait(760);
    k.sound('tick');
    k.on('.cn-hangcap', 'swing');
    await k.wait(1500);
    await k.say(A.hang);
    // 5. 표 끊기: 내 두 손이 내 승차권을 들고, 오른쪽에서 은색 펀치만 (짙은 남색 소매 끝 + 손 하나)
    k.shot('<div class="cn-backdrop">' + copyLayer('.window-layer') + '</div>');
    await k.wait(300); // 장면이 바뀌며 잠깐 어두워지는 게 다 지나간 뒤에 표를 올려요 (표가 보이다가 까맣게 가려지지 않게)
    k.sound('paper');
    k.hands('<div class="cn-held">' + Ticket.html({ dest }) + '</div>' + ART.cine.hands('hold'), 'with-ticket');
    const mine = k.root.querySelector('.cn-hands .ticket-wrap');
    addPunch(mine);
    await k.wait(1300);
    await punchTicket(k, mine);
    await k.say(A.arrive);
    // 6. 문이 열리며 빛: 문 두 짝이 열리고 하얀 새벽빛이 0.6초 가득 찼다가 걷히며 승강장
    k.hands(null);
    k.shot(doorScene({ person: { cap: false }, back: true, at: 'at-door hide' })); // 문이 닫혀 있는 동안은 유리창에 안 비치게 숨겨 둬요
    k.doors('closed', 0);
    await k.wait(900);
    k.tone('dawn'); // 이제부터 장면이 바뀔 때는 따뜻한 흰색으로
    k.sound('doorSlide');
    k.doors('open', 1100);
    await k.wait(420);
    k.white(true, 260);
    k.muffle(true, 0.4);
    await k.wait(260 + 300);
    k.off('.cn-person', 'hide'); // 빛이 가득한 사이에 차장이 문턱에 서 있어요 (벽 뒤에서 걸어 나오지 않게)
    await k.wait(300);
    k.white(false, 1000);
    k.muffle(false, 1.2);
    k.sound('birds');
    // 7. 먼저 내려서는 차장: 문턱에 선 뒷모습 → 한 칸 내려서며 몸이 조금 내려가고 → 돌아서서, 웃으며 기다린다
    await k.wait(1900);
    k.sound('step');
    personAt(k, 'stepped');
    await k.wait(800);
    personAs(k, ART.cine.conductor({ cap: false, lantern: false, eyes: 'open', laugh: true }));
    await k.wait(500);
    await k.narr(A.wait);
    // 8. 내가 내려서기: 화면이 한 칸 내려앉는 걸음과 함께, 문틀이 화면 양옆으로 빠져나가며 승강장으로. 손은 안 나와요
    k.doors(null);
    k.sound('step');
    k.stepDown();
    k.on('.cn-wallset', 'out');
    k.on('.cn-outside', 'near');
    await k.wait(1500);
    // 9. 뒤돌아보기 (앞 장면의 문틀은 완전히 지워요): 불 켜진 빈 기차, 문 유리창 안 고리에 걸린 모자 → 문이 닫히고 떠나요
    k.shot(stage('st-train ts-open', ART.cine.trainSide()));
    await k.wait(2000);
    k.sound('doorSlide');
    k.off('.cn-stage', 'ts-open');
    await k.wait(1300);
    k.sound('rumble', 0.6);
    k.on('.cn-stage', 'go');
    await k.wait(1500);
    await k.narr(A.leave);
    await k.wait(1200);
    k.sound('rumble', 0.08); // 레일 소리가 멀어져요
    // 10. 이름: 차장 얼굴 (모자 없이, 눌린 머리, 눈웃음)
    k.shot(faceShot({ cap: false, eyes: 'smile', laugh: true, blush: true }, '', '.station-layer'));
    await k.wait(900);
    await k.say(fillName(A.name, CONFIG.creator));
    // 11. 나란히 걷기: 뒤에서 본 두 사람, 손은 잡지 않고 한 뼘 떨어져 해 뜨는 쪽으로. 화면이 걸음에 맞춰 아주 살짝 흔들려요
    k.shot(stage('st-back', ART.cine.backView()));
    await k.wait(150);
    k.on('.cn-stage', 'pull');
    k.walk(true);
    k.footsteps(16, 760);
    k.sound('birds');
    await k.wait(1400);
    await k.say(A.walk);
    await k.wait(2000); // 자막 없이 걷기
    await k.say(A.ask1);
    await k.say(A.ask2);
    await k.say(A.ask3);
    // 12. 천천히 밝아지며 엔딩 화면 ('손님의 이야기' = 내가 쓴 문장들)
    k.white(true, 2600);
    await k.wait(2800);
    k.walk(false);
  };

  function play(id, done, opts) {
    const scene = SCENES[id];
    if (!scene) {
      if (done) done();
      return null;
    }
    return run(scene, done, opts);
  }

  window.Cinema = {
    play,
    run,
    has: (id) => !!SCENES[id],
    scenes: SCENES, // 장면은 아래 단계에서 더해요
    get active() {
      return !!active;
    },
  };
})();
