/* =========================================================
   밤기차 일기 — 게임 진행 (main.js)
   장면 전환, 대사 타자 효과, 둘러보기, 대답 고르기, 퍼즐(puzzles.js), 역 도장,
   일기 질문, 일기장, 발표 모드
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const params = new URLSearchParams(location.search);
  const DEMO = params.get('demo') === '1';
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const app = $('#app');
  const stage = $('#stage');
  const sceneEl = $('#scene');
  const signEl = $('#sign');
  const propsEl = $('#props');
  const hud = $('#hud');
  const progressEl = $('#progress');
  const titleEl = $('#title');

  function esc(s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // 두 번 눌러야 실행되는 버튼 (지우기 같은 되돌릴 수 없는 동작용)
  function confirmButton(btn, armedText, action) {
    const original = btn.textContent;
    let timer = null;
    btn.addEventListener('click', () => {
      if (btn.dataset.armed === '1') {
        clearTimeout(timer);
        btn.dataset.armed = '';
        action();
        return;
      }
      btn.dataset.armed = '1';
      btn.textContent = armedText;
      btn.classList.add('armed');
      timer = setTimeout(() => {
        btn.dataset.armed = '';
        btn.textContent = original;
        btn.classList.remove('armed');
      }, 4000);
    });
  }

  /* =========================================================
     대사 상자
     ========================================================= */
  const Dialogue = {
    box: $('#dialogue'),
    who: $('#speaker'),
    text: $('#line'),
    sr: $('#sr-line'),
    choices: $('#choices'),
    hint: $('#next-hint'),
    typing: false,
    timer: null,
    full: '',
    idx: 0,
    cb: null,

    show(kind, who, text, cb) {
      this.stop();
      this.box.className = 'dialogue kind-' + kind; // 'off'(숨김)도 같이 지워져요
      this.who.textContent = who || '';
      this.who.hidden = !who;
      Cast.set(who);
      this.clearChoices();
      this.full = text || '';
      // 글이 다 써졌을 때의 높이를 미리 잡아 둬요 (타자 중에 줄이 늘어도 선택지와 ▼가 움직이지 않게)
      this.text.style.minHeight = '';
      this.text.textContent = this.full;
      if (this.full) this.text.style.minHeight = this.text.offsetHeight + 'px';
      this.idx = 0;
      this.cb = cb || null;
      this.hint.hidden = true;
      this.sr.textContent = this.full ? (who ? who + ': ' : '') + this.full : '';
      if (REDUCED || CONFIG.typingSpeed <= 0 || !this.full) {
        this.finish();
        return;
      }
      this.text.textContent = '';
      this.typing = true;
      if (who) Cast.talking(true);
      this.tick();
    },
    tick() {
      if (!this.typing) return;
      this.idx += 1;
      this.text.textContent = this.full.slice(0, this.idx);
      if (this.idx >= this.full.length) {
        this.finish();
        return;
      }
      const ch = this.full.charAt(this.idx - 1);
      let delay = CONFIG.typingSpeed;
      if ('.?!…'.indexOf(ch) >= 0) delay *= 7;
      else if (',·\n'.indexOf(ch) >= 0) delay *= 4;
      this.timer = setTimeout(() => this.tick(), delay);
    },
    finish() {
      this.stop();
      this.text.textContent = this.full;
      this.hint.hidden = !this.cb;
    },
    stop() {
      this.typing = false;
      clearTimeout(this.timer);
      Cast.talking(false);
    },
    advance() {
      if (this.typing) {
        this.finish();
        return;
      }
      if (this.cb) {
        const cb = this.cb;
        this.cb = null;
        this.hint.hidden = true;
        cb();
      }
    },
    blank() {
      this.show('narr', '', '', null);
    },
    // 숨겨도 자리는 그대로 (display를 끄지 않아요. 장면은 대사 상자와 상관없이 늘 화면 전체)
    hide() {
      this.stop();
      this.cb = null;
      this.box.classList.add('off');
    },
    isHidden() {
      return this.box.classList.contains('off');
    },
    // 선택지가 상자 안에 다 안 들어가면 선택지만 상자 바로 위에 떠 있는 패널로 (상자 크기는 그대로). 화면 크기가 바뀌면 다시 재요
    fitChoices() {
      if (this.choices.hidden) return;
      this.choices.classList.remove('float');
      if (this.choices.getBoundingClientRect().bottom > this.box.getBoundingClientRect().bottom - 6) this.choices.classList.add('float');
    },
    clearChoices() {
      this.choices.innerHTML = '';
      this.choices.hidden = true;
      this.choices.classList.remove('float');
    },
    // who가 있으면 그 사람이 묻는 말로 나와요 (초상화, 장면 속 인물 강조)
    setChoices(prompt, items, who) {
      this.show(who ? 'say' : 'choice', who || '', prompt, null);
      items.forEach((it) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'choice' + (it.done ? ' done' : '') + (it.primary ? ' primary' : '');
        b.textContent = it.label;
        if (it.done) b.setAttribute('aria-label', it.label + ' (둘러봄)');
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          it.onClick();
        });
        this.choices.appendChild(b);
      });
      this.choices.dataset.n = String(items.length);
      this.choices.hidden = false;
      this.fitChoices();
      const first = this.choices.querySelector('.choice.primary') || this.choices.querySelector('.choice:not(.done)');
      if (first) first.focus({ preventScroll: true });
    },
  };

  /* =========================================================
     겹쳐 뜨는 창 (일기 쓰기, 주운 일기, 승차권, 일기장)
     ========================================================= */
  const Overlay = {
    el: $('#overlay'),
    panel: null,
    onClose: null,
    closable: false,
    hideTimer: null,
    lastFocus: null,

    open(cls, html, opts) {
      const o = opts || {};
      clearTimeout(this.hideTimer);
      if (!this.isOpen()) this.lastFocus = document.activeElement;
      this.el.innerHTML =
        '<div class="panel ' + cls + '" role="dialog" aria-modal="true"' + (o.label ? ' aria-label="' + esc(o.label) + '"' : '') + '>' + html + '</div>';
      this.panel = this.el.firstElementChild;
      this.closable = !!o.closable;
      this.onClose = o.onClose || null;
      this.el.hidden = false;
      stage.inert = true;
      hud.inert = true;
      void this.el.offsetWidth;
      this.el.classList.add('show');
      const f = this.panel.querySelector('[autofocus]') || this.panel.querySelector('textarea, input, button');
      if (f) {
        setTimeout(() => {
          try {
            f.focus({ preventScroll: true });
          } catch (e) {
            /* 무시 */
          }
        }, REDUCED ? 0 : 80);
      }
      return this.panel;
    },
    close() {
      if (!this.isOpen()) return;
      this.el.classList.remove('show');
      stage.inert = false;
      hud.inert = false;
      const cb = this.onClose;
      this.onClose = null;
      this.hideTimer = setTimeout(() => {
        this.el.hidden = true;
        this.el.innerHTML = '';
        this.panel = null;
      }, REDUCED ? 0 : 260);
      const lf = this.lastFocus;
      this.lastFocus = null;
      if (lf && lf !== document.body && document.contains(lf) && lf.focus) {
        try {
          lf.focus({ preventScroll: true });
        } catch (e) {
          /* 무시 */
        }
      }
      if (cb) cb();
    },
    isOpen() {
      return !this.el.hidden && this.el.classList.contains('show');
    },
  };

  window.addEventListener('resize', () => Dialogue.fitChoices());

  // ending.js에서도 쓰도록 꺼내 둬요
  window.UI = { Overlay, Dialogue, esc, confirmButton };

  /* =========================================================
     역마다의 그림 (art.js에서 그려요)
     ========================================================= */
  const CLOCK = ART.clock;
  const PROPS = ART.props;

  // 말하는 사람: 대사 상자의 얼굴 그림, 장면 속 인물 강조, 차장 등장
  const Cast = {
    portrait: $('#portrait'),
    actor: $('#actor'),
    current: '',
    set(who) {
      const name = who || '';
      const art = name ? ART.portrait(name) : '';
      if (name !== this.current) {
        this.current = name;
        this.portrait.innerHTML = art;
        this.portrait.hidden = !art;
        this.portrait.classList.remove('pop');
        if (art && !REDUCED) {
          void this.portrait.offsetWidth;
          this.portrait.classList.add('pop');
        }
      }
      Dialogue.box.classList.toggle('has-portrait', !!art);
      if (name === '차장') this.actor.classList.add('on');
      document.querySelectorAll('#scene [data-who]').forEach((el) => {
        const on = !!name && el.getAttribute('data-who') === name;
        el.classList.toggle('speaking', on);
        if (!on) el.classList.remove('talking');
      });
    },
    talking(on) {
      this.portrait.classList.toggle('talking', on);
      document.querySelectorAll('#scene [data-who].speaking').forEach((el) => el.classList.toggle('talking', on));
    },
    showActor() {
      this.actor.classList.add('on');
    },
    hideActor() {
      this.actor.classList.remove('on', 'speaking', 'talking');
    },
  };
  window.UI.Cast = Cast; // 엔딩 B에서 차장이 먼저 내릴 때 써요

  function addClockCard(text) {
    const wall = $('#clockwall');
    if (!wall) return;
    const old = wall.querySelector('.mine');
    if (old) old.remove();
    const card = document.createElement('div');
    card.className = 'ccard mine';
    card.innerHTML = '<span>' + (text ? esc(text) : '&nbsp;') + '</span>';
    wall.appendChild(card);
  }

  function buildLights() {
    const L = [[14, 4, 9, 0], [28, 3, 6, 2], [60, 5, 11, 4], [72, 3, 7, 1], [44, 3, 5, 3], [84, 5, 12, 6], [22, 3, 8, 5], [54, 4, 10, 7], [36, 3, 6.5, 0.5], [66, 3, 9, 8], [78, 3, 5.5, 2.5], [48, 5, 13, 9]];
    $('#lights').innerHTML = L.map(([top, s, d, delay]) => '<i style="--top:' + top + '%;--s:' + s + 'px;--d:' + d + 's;--delay:-' + delay + 's"></i>').join('');
  }

  /* =========================================================
     진행
     ========================================================= */
  const state = { ch: 0, beat: 0, running: false };
  const chapter = () => CHAPTERS[state.ch];

  function setMode(mode) {
    sceneEl.classList.remove('mode-train', 'mode-travel', 'mode-station');
    sceneEl.classList.add('mode-' + mode);
  }

  function renderSign(sign) {
    if (!sign) {
      signEl.innerHTML = '';
      return;
    }
    signEl.innerHTML =
      '<div class="sign-main"><span class="sign-name">' + (esc(sign.name) || '&nbsp;') + '</span>' +
      '<span class="sign-roman">' + (esc(sign.roman) || '&nbsp;') + '</span></div>' +
      '<div class="sign-bar"><span>' + (sign.prev ? '← ' + esc(sign.prev) : '') + '</span><span>' + (sign.next ? esc(sign.next) + ' →' : '') + '</span></div>';
  }

  function updateProgress() {
    const ch = chapter();
    progressEl.innerHTML =
      '<span class="dots">' + CHAPTERS.map((c, i) => '<i class="' + (i < state.ch ? 'past' : i === state.ch ? 'now' : '') + '"></i>').join('') + '</span>' +
      '<span class="progress-name">' + esc(ch.name) + '</span>';
    progressEl.setAttribute('aria-label', '진행 ' + (state.ch + 1) + ' / ' + CHAPTERS.length + ', ' + ch.name);
  }

  function startChapter(i) {
    state.ch = i;
    state.beat = 0;
    const ch = chapter();
    app.dataset.theme = ch.theme;
    Diary.setProgress(i);
    updateProgress();
    renderSign(ch.sign);
    signEl.classList.remove('show');
    propsEl.innerHTML = PROPS[ch.id] ? PROPS[ch.id]() : '';
    clearCues();
    Cast.hideActor();
    document.querySelectorAll('.pass-answer').forEach((el) => el.remove());
    setMode('train');
    Sound.rumble(ch.id === 'prologue' ? 0.55 : 0.45);
    runBeat();
  }

  function next() {
    state.beat += 1;
    runBeat();
  }

  function clearCues() {
    Array.from(app.classList)
      .filter((c) => c.indexOf('cue-') === 0)
      .forEach((c) => app.classList.remove(c));
  }

  // 주운 일기 (차장의 일기) 찾은 장수
  const foundTotal = () => CHAPTERS.filter((c) => c.found).length;
  const foundCount = () => CHAPTERS.filter((c) => c.found && Diary.hasFound(c.found.id)).length;
  // 밤 10시 ~ 새벽 4시 59분. 주소에 ?night=1을 붙이면 언제든 밤 (확인·발표용)
  function isNight() {
    if (params.get('night') === '1') return true;
    const h = new Date().getHours();
    return h >= 22 || h < 5;
  }

  // 두 번째 탑승: 지난번 그 장에서 내가 쓴 답 (비워 뒀으면 null)
  function minePage(ch) {
    const prev = Diary.data.previous;
    if (!prev || !prev.answers || !ch) return null;
    const q = ch.beats.find((b) => b.t === 'question');
    if (!q) return null;
    const v = prev.answers[q.key];
    if (!Diary.isAnswered(v)) return null;
    const lines = typeof v === 'object' ? [v.to ? 'To. ' + v.to : '', v.line || ''].filter(Boolean) : [String(v)];
    return { lines, date: prev.date || '' };
  }
  // 지난번 내 페이지를 이번에 한 장이라도 봤는지 (그 역의 주운 일기를 찾았고, 지난번 답이 있으면)
  const sawMinePage = () => CHAPTERS.some((c) => c.found && Diary.hasFound(c.found.id) && minePage(c));

  function checkIf(cond) {
    if (cond === 'night') return isNight();
    if (cond === 'second') return !!Diary.data.previous;
    if (cond === 'second:found') return !!Diary.data.previous && sawMinePage();
    if (cond === 'found:all') return foundCount() >= foundTotal();
    if (cond === 'found:some') return foundCount() < foundTotal();
    const parts = cond.split(':');
    const answered = Diary.isAnswered(Diary.getAnswer(parts[1]));
    return parts[0] === 'answered' ? answered : !answered;
  }

  function runBeat() {
    const beat = chapter().beats[state.beat];
    if (!beat) return;
    if (beat.if && !checkIf(beat.if)) {
      next();
      return;
    }
    // 장면 연출 켜기/끄기 (style.css의 #app.cue-이름)
    if (beat.cueOn) app.classList.add('cue-' + beat.cueOn);
    if (beat.cueOff) app.classList.remove('cue-' + beat.cueOff);
    // 효과음 (story.js의 sfx: 'slurp' 등)
    if (beat.sfx && typeof Sound[beat.sfx] === 'function') Sound[beat.sfx]();
    switch (beat.t) {
      case 'narr':
      case 'say':
      case 'announce':
      case 'note':
        showLine(beat, next);
        break;
      case 'ticket':
        showTicket(next);
        break;
      case 'arrive':
        arrive(beat, next);
        break;
      case 'explore':
        explore(beat, next);
        break;
      case 'question':
        ask(beat, next);
        break;
      case 'choice':
        choose(beat, next);
        break;
      case 'puzzle':
        puzzle(beat, next);
        break;
      case 'stamp':
        stamp(beat, next);
        break;
      case 'cinema':
        // 시점 연출 (cinema.js). 끝나면 다음 줄로
        if (!window.Cinema || !Cinema.has(beat.id)) playLines(beat.fallback || [], next);
        else
          Cinema.play(beat.id, () => {
            if (beat.actor) Cast.showActor();
            next();
          });
        break;
      case 'depart':
        depart(beat);
        break;
      case 'ending':
        Ending.start();
        break;
      default:
        next();
    }
  }

  function showLine(b, cb) {
    if (b.t === 'announce') Sound.chime();
    if (b.actor) Cast.showActor();
    const who = b.t === 'say' ? b.who : b.t === 'announce' ? '안내 방송' : '';
    Dialogue.show(b.t, who, b.text, cb);
  }

  function playLines(lines, done) {
    let i = 0;
    const step = () => {
      if (i >= lines.length) {
        done();
        return;
      }
      showLine(lines[i++], step);
    };
    step();
  }

  function arrive(beat, cb) {
    sceneEl.classList.remove('departing');
    Sound.rumble(0.08);
    Cast.hideActor();
    setMode('station');
    Dialogue.blank();
    setTimeout(() => {
      signEl.classList.add('show');
      if (beat.chime === 'soft') Sound.chime(true);
    }, REDUCED ? 0 : 500);
    setTimeout(cb, REDUCED ? 200 : 1400);
  }

  // 창밖으로 스치는 내 답: 그 장에서 방금 쓴 답(비워 두지 않았을 때만)이 불빛 사이로 희미하게 한 번 지나가요
  function passAnswer() {
    const q = chapter().beats.find((b) => b.t === 'question');
    if (!q) return;
    const v = Diary.getAnswer(q.key);
    if (!Diary.isAnswered(v)) return;
    let text = String(typeof v === 'object' ? v.line || v.to || '' : v).replace(/\s+/g, ' ').trim();
    if (!text) return;
    const chars = Array.from(text);
    if (chars.length > 24) text = chars.slice(0, 24).join('') + '…';
    const win = $('.train-window');
    if (!win) return;
    const el = document.createElement('div');
    el.className = 'pass-answer hand';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = esc(text);
    win.appendChild(el);
    if (!REDUCED) el.addEventListener('animationend', () => el.remove());
    setTimeout(() => el.remove(), REDUCED ? 4000 : 12000); // 움직임 줄이기: 가운데에 잠깐 보였다가 사라져요
  }

  function depart(beat) {
    const go = () => {
      setMode('travel');
      // 승강장이 다 사라진 뒤에 제자리로 (보이는 동안 되돌아가지 않게)
      setTimeout(() => sceneEl.classList.remove('departing'), REDUCED ? 0 : 1400);
      Sound.rumble(1);
      passAnswer();
      Dialogue.show('narr', '', beat.text || '기차가 다시 달린다.', () => {
        if (state.ch + 1 < CHAPTERS.length) startChapter(state.ch + 1);
      });
    };
    signEl.classList.remove('show');
    Cast.hideActor();
    Sound.buzz([20, 40, 20]); // 기차 출발 (진동이 되는 휴대폰만)
    // 역마다 배웅: 창밖 달리는 장면으로 바뀌기 전에, 승강장이 왼쪽으로 미끄러져 가고 그 역 사람이 손을 흔들어요
    if (beat.wave && ART.wave && ART.wave(chapter().id, sceneEl)) {
      Sound.rumble(0.5);
      void sceneEl.offsetWidth;
      sceneEl.classList.add('departing');
      Dialogue.show('narr', '', beat.wave, go);
      return;
    }
    go();
  }

  function explore(beat, cb) {
    if (beat.talkTo) {
      exploreScene(beat, cb);
      return;
    }
    const visited = new Set();
    const show = () => {
      const allDone = visited.size === beat.spots.length;
      const items = allDone
        ? [{ label: beat.continueLabel || '계속', primary: true, onClick: cb }]
        : beat.spots.map((s, i) => ({ label: s.label, done: visited.has(i), onClick: () => visit(i) }));
      Dialogue.setChoices(allDone ? '다 둘러봤다.' : beat.prompt || '어디를 둘러볼까요?', items);
    };
    const visit = (i) => {
      const s = beat.spots[i];
      playLines(s.lines, () => {
        visited.add(i);
        if (s.found && chapter().found) openFound(chapter().found, show);
        else show();
      });
    };
    show();
  }

  /* ---------- 장면 직접 만지기 (explore에 talkTo가 있을 때) ----------
     대사 상자를 숨기고 장면 전체를 보여 줘요. 반짝이는 물건(data-spot)을 누르면 클로즈업(closeups.js),
     인물(talkTo)을 누르면 에피소드로. 빈 곳을 눌러도 아무 일도 없어요. Tab으로 고르고 Enter로 열어요 */
  function showNote(text) {
    const note = document.createElement('div');
    note.className = 'scene-note hand';
    note.setAttribute('role', 'status');
    note.textContent = text;
    stage.appendChild(note);
    setTimeout(() => note.classList.add('out'), 3000);
    setTimeout(() => note.remove(), REDUCED ? 3100 : 3800);
  }

  function exploreScene(beat, cb) {
    const ch = chapter();
    const ac = new AbortController();
    const sig = { signal: ac.signal };
    const visited = new Set();
    const spots = []; // { s, el }
    let busy = false; // 클로즈업이나 대사가 나오는 중
    let idleTimer = null;
    let ask = null;

    Dialogue.hide();
    sceneEl.classList.add('exploring');
    sceneEl.removeAttribute('aria-hidden');

    // 12초 동안 아무것도 안 누르면 반짝임이 조금 더 강해져요
    const armIdle = () => {
      clearTimeout(idleTimer);
      sceneEl.classList.remove('glint-strong');
      idleTimer = setTimeout(() => sceneEl.classList.add('glint-strong'), 12000);
    };
    const asButton = (el, label, fn) => {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', label);
      el.classList.add('touchable');
      el.addEventListener(
        'click',
        (e) => {
          if (busy) return; // 대사가 나오는 중이면 화면 누르기(다음 대사)로 넘겨요
          e.stopPropagation();
          fn();
        },
        sig
      );
      el.addEventListener(
        'keydown',
        (e) => {
          if (busy || (e.key !== 'Enter' && e.key !== ' ')) return;
          e.preventDefault();
          e.stopPropagation();
          fn();
        },
        sig
      );
    };
    const closeAsk = () => {
      if (ask) ask.remove();
      ask = null;
    };
    const back = () => {
      Dialogue.hide();
      busy = false;
      armIdle();
    };

    const openSpot = (s, el) => {
      busy = true;
      closeAsk();
      clearTimeout(idleTimer);
      sceneEl.classList.remove('glint-strong');
      const after = (ok) => {
        if (ok) {
          visited.add(s.id);
          el.classList.add('seen'); // 반짝임은 사라지지만 다시 눌러 볼 수 있어요
        }
        if (ok && s.lines && s.lines.length) playLines(s.lines, back);
        else back();
      };
      const closed = (res) => {
        const ok = !!(res && res.done);
        if (ok && s.found && ch.found) openFound(ch.found, () => after(ok));
        else after(ok);
      };
      if (window.Closeup) Closeup.open(s, closed);
      else closed({ done: true });
    };

    beat.spots.forEach((s) => {
      const el = propsEl.querySelector('[data-spot="' + s.id + '"]');
      if (!el) return;
      spots.push({ s, el });
      asButton(el, s.label, () => openSpot(s, el));
    });

    const person = propsEl.querySelector('[data-who="' + beat.talkTo + '"]');
    const talkEl = person ? person.closest('#props > *') || person : null;

    const cleanup = () => {
      ac.abort();
      clearTimeout(idleTimer);
      closeAsk();
      sceneEl.classList.remove('exploring', 'glint-strong');
      sceneEl.setAttribute('aria-hidden', 'true');
      spots.map((x) => x.el).concat(talkEl ? [talkEl] : []).forEach((el) => {
        el.removeAttribute('role');
        el.removeAttribute('tabindex');
        el.removeAttribute('aria-label');
        el.classList.remove('touchable', 'talk-target');
      });
    };
    const startTalk = () => {
      cleanup();
      cb();
    };
    // 안 본 물건이 남았으면 인물 옆에 작은 말풍선: [더 둘러보기] [말 걸기]
    const showAsk = () => {
      closeAsk();
      const r = talkEl.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      ask = document.createElement('div');
      ask.className = 'talk-ask';
      ask.setAttribute('role', 'group');
      ask.setAttribute('aria-label', SCENE_TEXT.notYet);
      ask.innerHTML =
        '<p>' + esc(SCENE_TEXT.notYet) + '</p>' +
        '<div class="talk-ask-btns">' +
        '<button type="button" class="btn ghost small" data-a="more">' + esc(SCENE_TEXT.lookMore) + '</button>' +
        '<button type="button" class="btn primary small" data-a="talk">' + esc(SCENE_TEXT.talk) + '</button></div>';
      const cx = Math.min(Math.max(r.left + r.width / 2 - sr.left, 130), sr.width - 130);
      const top = r.top - sr.top + r.height * 0.15;
      ask.style.left = cx + 'px';
      ask.style.top = Math.max(top, 150) + 'px';
      stage.appendChild(ask);
      ask.addEventListener('click', (e) => e.stopPropagation());
      ask.querySelector('[data-a="more"]').addEventListener('click', () => {
        closeAsk();
        armIdle();
        talkEl.focus({ preventScroll: true });
      });
      ask.querySelector('[data-a="talk"]').addEventListener('click', startTalk);
      ask.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        closeAsk();
        talkEl.focus({ preventScroll: true });
      });
      ask.querySelector('[data-a="more"]').focus({ preventScroll: true });
    };
    const tryTalk = () => {
      const left = spots.filter((x) => !visited.has(x.s.id));
      if (left.length) showAsk();
      else startTalk();
    };
    if (talkEl) {
      talkEl.classList.add('talk-target');
      asButton(talkEl, beat.talkLabel || beat.talkTo, tryTalk);
    }
    // 말풍선 밖을 누르면 말풍선만 닫혀요
    stage.addEventListener('click', () => closeAsk(), sig);

    // 첫 탑승, 첫 역에서만 작은 쪽지 (발표 모드는 매번)
    const first = CHAPTERS.find((c) => c.beats.some((b) => b.t === 'explore' && b.talkTo));
    if (first && first.id === ch.id && (DEMO || !Diary.data.hintSeen)) {
      Diary.data.hintSeen = true;
      Diary.save();
      showNote(SCENE_TEXT.firstHint);
    }
    if (!talkEl) {
      startTalk(); // 인물 그림이 없으면 (잘못 적은 talkTo) 멈추지 않게 그냥 넘어가요
      return;
    }
    armIdle();
  }

  /* ---------- 대답 고르기 ---------- */
  function choose(beat, cb) {
    let picked = false;
    const items = (beat.options || []).map((o) => ({
      label: o.label,
      onClick: () => {
        if (picked) return;
        picked = true;
        playLines(o.lines || [], cb);
      },
    }));
    Dialogue.setChoices(beat.prompt, items, beat.who);
  }

  /* ---------- 퍼즐 (puzzles.js) ---------- */
  function puzzle(beat, cb) {
    Dialogue.blank();
    const finish = (res) => {
      Diary.setPuzzle(beat.id, res && res.solved ? 'solved' : 'skipped');
      cb();
    };
    if (!window.Puzzle) {
      finish({ solved: false });
      return;
    }
    Puzzle.open(beat, finish);
  }

  /* ---------- 역 도장 ---------- */
  function stamp(beat, cb) {
    const id = beat.station;
    Dialogue.blank();
    Sound.paper();
    const before = Diary.data.stamps.filter((s) => s !== id);
    const p = Overlay.open(
      'ticket-panel stamp-panel',
      '<p class="overlay-kicker">' + esc(beat.text || '') + '</p>' + Ticket.html({ stamps: before }) +
        '<div class="actions center"><button type="button" class="btn primary light" data-act="ok" hidden>' + esc(beat.button || '승차권 챙기기') + '</button></div>',
      { label: '승차권 도장' }
    );
    const slot = p.querySelector('.ts-slot[data-st="' + id + '"]');
    const btn = p.querySelector('[data-act="ok"]');
    setTimeout(() => {
      if (slot) {
        slot.classList.add('got');
        const sr = slot.querySelector('.ts-sr');
        if (sr) sr.textContent = sr.textContent.replace(' 도장 칸, 비어 있음', ' 도장');
      }
      Sound.stamp();
      Sound.buzz(30); // 진동 (되는 휴대폰만)
      Diary.addStamp(id);
      setTimeout(() => {
        btn.hidden = false;
        btn.focus({ preventScroll: true });
      }, REDUCED ? 0 : 650);
    }, REDUCED ? 150 : 900);
    btn.addEventListener('click', () => {
      Sound.paper();
      Overlay.close();
      cb();
    }, { once: true });
  }

  /* ---------- 승차권 (프롤로그) ---------- */
  function showTicket(cb) {
    Sound.paper();
    const p = Overlay.open(
      'ticket-panel',
      '<p class="overlay-kicker">손에 쥐여 있던 승차권</p>' + Ticket.html({}) +
        '<p class="overlay-hint">행선지 칸이 비어 있다.</p>' +
        '<div class="actions center"><button type="button" class="btn primary light" data-act="ok">일기장 사이에 끼워 둔다</button></div>',
      { label: '승차권' }
    );
    p.querySelector('[data-act="ok"]').addEventListener('click', () => {
      Sound.paper();
      Overlay.close();
      cb();
    });
  }

  /* ---------- 손글씨로 써지는 일기 (주운 일기, 두 번째 탑승의 내 글씨 페이지) ----------
     한 글자씩 써지듯 (글자당 45ms, 줄바꿈에서 잠깐 멈춤). 아직 안 써진 글은 투명하게 깔아 두어 종이 크기가 그대로예요.
     종이를 누르거나 Space/Enter면 바로 다 보여요. 다 써지면 done() */
  function handwrite(panel, parts, done) {
    const items = parts
      .filter((x) => x.el)
      .map((x) => {
        const chars = Array.from(String(x.text || ''));
        const on = document.createElement('span');
        const off = document.createElement('span');
        const sr = document.createElement('span');
        on.setAttribute('aria-hidden', 'true');
        off.setAttribute('aria-hidden', 'true');
        off.className = 'hw-off';
        sr.className = 'sr-only';
        sr.textContent = chars.join('');
        x.el.textContent = '';
        x.el.append(on, off, sr);
        return { chars, on, off };
      });
    let k = 0;
    let i = 0;
    let timer = null;
    let ended = false;
    const set = (it, n) => {
      it.on.textContent = it.chars.slice(0, n).join('');
      it.off.textContent = it.chars.slice(n).join('');
    };
    const onTap = (e) => {
      if (!e.target.closest('button')) finish();
    };
    const onKey = (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.target && e.target.closest && e.target.closest('button, input, textarea')) return;
      e.preventDefault();
      e.stopPropagation();
      finish();
    };
    function finish() {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      items.forEach((it) => set(it, it.chars.length));
      panel.removeEventListener('click', onTap);
      document.removeEventListener('keydown', onKey, true);
      done();
    }
    if (REDUCED || !items.length) {
      finish();
      return;
    }
    items.forEach((it) => set(it, 0));
    const tick = () => {
      const it = items[k];
      if (!it) {
        finish();
        return;
      }
      i += 1;
      set(it, i);
      if (i >= it.chars.length) {
        k += 1;
        i = 0;
        timer = setTimeout(tick, 420);
        return;
      }
      timer = setTimeout(tick, it.chars[i - 1] === '\n' ? 420 : 45);
    };
    panel.addEventListener('click', onTap);
    document.addEventListener('keydown', onKey, true);
    Sound.rustle();
    timer = setTimeout(tick, 350);
  }
  // 다 써진 뒤에 버튼이 나타나요
  function showAfterWriting(btn) {
    btn.hidden = false;
    setTimeout(() => btn.focus({ preventScroll: true }), REDUCED ? 0 : 60);
  }

  /* ---------- 주운 일기 ---------- */
  function openFound(found, done) {
    Sound.paper();
    const p = Overlay.open(
      'found-panel',
      '<p class="found-kicker">주운 일기 페이지</p>' +
        '<article class="found-paper">' +
        (found.date ? '<p class="found-date">' + esc(found.date) + '</p>' : '') +
        '<p class="found-text">' + esc(found.text) + '</p></article>' +
        '<div class="actions center"><button type="button" class="btn primary light" data-act="keep" hidden>일기장에 끼워 두기</button></div>',
      { label: '주운 일기 페이지' }
    );
    const finish = () => {
      Sound.paper();
      Overlay.close();
      done();
    };
    handwrite(p, [{ el: p.querySelector('.found-text'), text: found.text }], () => showAfterWriting(p.querySelector('[data-act="keep"]')));
    p.querySelector('[data-act="keep"]').addEventListener('click', () => {
      Diary.addFound(found.id);
      const mine = minePage(chapter());
      if (!mine) {
        finish();
        return;
      }
      // 두 번째 탑승: 차장의 페이지 아래에서 지난번 내 글씨 페이지가 한 장 더 미끄러져 나와요 (사각 소리는 handwrite가)
      p.querySelector('.actions').remove();
      p.insertAdjacentHTML(
        'beforeend',
        '<div class="mine-sheet">' +
          '<p class="found-kicker mine-intro">' + esc(SECOND_TEXT.minePageIntro) + '</p>' +
          '<article class="found-paper mine-paper">' +
          (mine.date ? '<p class="found-date">' + esc(mine.date) + '</p>' : '') +
          mine.lines.map((l) => '<p class="hand mine-text">' + esc(l) + '</p>').join('') +
          '</article>' +
          '<div class="actions center"><button type="button" class="btn primary light" data-act="mine" hidden>' + esc(SECOND_TEXT.minePageKeep) + '</button></div>' +
          '</div>'
      );
      const btn = p.querySelector('[data-act="mine"]');
      btn.addEventListener('click', finish);
      const lines = Array.from(p.querySelectorAll('.mine-text')).map((el, i) => ({ el, text: mine.lines[i] }));
      handwrite(p, lines, () => showAfterWriting(btn));
    });
  }

  /* ---------- 일기 질문 ---------- */
  function ask(beat, cb) {
    Dialogue.blank();
    const ui = beat.ui || 'line';
    if (ui === 'postcard') {
      askPostcard(beat, cb);
      return;
    }
    const prev = Diary.getAnswer(beat.key);
    const p = Overlay.open(
      'paper diary-panel' + (ui === 'clock' ? ' clock-panel' : ''),
      '<header class="diary-head"><span>' + (ui === 'clock' ? '시계 카드' : '나의 일기') + '</span><span>' + esc(chapter().name) + '</span></header>' +
        (ui === 'clock' ? '<div class="clock-icon">' + CLOCK + '</div>' : '') +
        '<p class="diary-q" id="q-text">' + esc(beat.text) + '</p>' +
        '<textarea id="answer" class="hand lined" rows="3" maxlength="200" aria-labelledby="q-text" placeholder="' + esc(beat.placeholder || '한 줄이면 충분해요.') + '">' +
        esc(typeof prev === 'string' ? prev : '') + '</textarea>' +
        '<p class="diary-help">한 줄이면 충분해요. 나중에 일기장에서 고칠 수 있어요.</p>' +
        '<div class="actions">' +
        '<button type="button" class="btn ghost" data-act="skip">지금은 비워 둘게요</button>' +
        '<button type="button" class="btn primary" data-act="save">' + (ui === 'clock' ? '벽에 걸기' : '적어 두기') + '</button>' +
        '</div>',
      { label: '일기 쓰기' }
    );
    const ta = p.querySelector('#answer');
    const finish = (val) => {
      Diary.setAnswer(beat.key, val);
      Sound.paper();
      if (ui === 'clock') addClockCard(val || '');
      Overlay.close();
      cb();
    };
    p.querySelector('[data-act="save"]').addEventListener('click', () => finish(ta.value.trim() || null));
    p.querySelector('[data-act="skip"]').addEventListener('click', () => finish(null));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        p.querySelector('[data-act="save"]').click();
      }
    });
  }

  function askPostcard(beat, cb) {
    const prev = Diary.getAnswer(beat.key) || {};
    const p = Overlay.open(
      'postcard-panel',
      '<div class="pc-stamp" aria-hidden="true">우표</div>' +
        '<p class="pc-kicker">' + esc(chapter().name) + '에서 쓰는 엽서</p>' +
        '<p class="diary-q" id="q-text">' + esc(beat.text) + '</p>' +
        '<label class="pc-to"><span>To.</span><input id="pc-to" class="hand" maxlength="20" autocomplete="off" placeholder="' + esc(beat.placeholderTo || '받는 사람') + '" value="' + esc(prev.to || '') + '"></label>' +
        '<textarea id="pc-line" class="hand lined" rows="2" maxlength="120" aria-labelledby="q-text" placeholder="' + esc(beat.placeholder || '하고 싶은 말 한 줄') + '">' + esc(prev.line || '') + '</textarea>' +
        '<p class="diary-help">진짜로 보내지지는 않아요.</p>' +
        '<div class="actions">' +
        '<button type="button" class="btn ghost" data-act="skip">지금은 비워 둘게요</button>' +
        '<button type="button" class="btn primary" data-act="save">우체통에 넣기</button>' +
        '</div>',
      { label: '엽서 쓰기' }
    );
    const to = p.querySelector('#pc-to');
    const line = p.querySelector('#pc-line');
    const finish = (val) => {
      Diary.setAnswer(beat.key, val);
      Sound.paper();
      if (val && !REDUCED) {
        p.classList.add('send');
        setTimeout(() => {
          Overlay.close();
          cb();
        }, 750);
      } else {
        Overlay.close();
        cb();
      }
    };
    p.querySelector('[data-act="save"]').addEventListener('click', () => {
      const v = { to: to.value.trim(), line: line.value.trim() };
      finish(v.to || v.line ? v : null);
    });
    p.querySelector('[data-act="skip"]').addEventListener('click', () => finish(null));
  }

  /* ---------- 일기장 보기 ---------- */
  function bookItem(key, label, ui) {
    const v = Diary.getAnswer(key);
    if (ui === 'postcard') {
      const o = v || {};
      return (
        '<div class="book-item" data-key="' + esc(key) + '" data-type="postcard"><p class="book-label">' + esc(label) + '</p>' +
        '<label class="pc-to"><span>To.</span><input class="hand" data-f="to" maxlength="20" value="' + esc(o.to || '') + '" placeholder="받는 사람" aria-label="받는 사람"></label>' +
        '<textarea class="hand lined" data-f="line" rows="2" maxlength="120" placeholder="비워 둔 칸" aria-label="' + esc(label) + '">' + esc(o.line || '') + '</textarea></div>'
      );
    }
    return (
      '<div class="book-item" data-key="' + esc(key) + '"><p class="book-label">' + esc(label) + '</p>' +
      '<textarea class="hand lined" rows="2" maxlength="200" placeholder="비워 둔 칸" aria-label="' + esc(label) + '">' + esc(typeof v === 'string' ? v : '') + '</textarea></div>'
    );
  }

  function openDiaryBook() {
    if (Overlay.isOpen() || !state.running) return;
    const blocks = [];
    for (let i = 0; i <= state.ch && i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i];
      const parts = [];
      if (ch.found && Diary.hasFound(ch.found.id)) {
        parts.push('<div class="book-found"><p class="book-label">주운 일기</p><p class="found-text">' + esc(ch.found.text) + '</p></div>');
      }
      ch.beats.forEach((b) => {
        if (b.t === 'question' && Diary.wasAsked(b.key)) parts.push(bookItem(b.key, b.label, b.ui));
      });
      if (ch.id === 'terminal') {
        if (Diary.wasAsked('destination')) parts.push(bookItem('destination', ENDING.destinationEndingLabel));
        if (Diary.wasAsked('futureMe')) parts.push(bookItem('futureMe', '1년 뒤의 나에게'));
        if (Diary.wasAsked('nextQuestion')) parts.push(bookItem('nextQuestion', ENDING.nextLabel));
      }
      if (parts.length) blocks.push('<section class="book-ch"><h3>' + esc(ch.name) + '</h3>' + parts.join('') + '</section>');
    }
    const p = Overlay.open(
      'paper book-panel',
      '<header class="diary-head"><span>나의 일기장</span><button type="button" class="icon-btn" data-act="close">닫기</button></header>' +
        '<div class="book-ticket"><p class="book-label"><span>' + esc(BOOK_TEXT.stamps) + '</span>' +
        '<span class="book-found-count">' + esc(BOOK_TEXT.found.replace('{n}', foundCount()).replace('{total}', foundTotal())) + '</span></p>' +
        Ticket.stampsHtml() + '</div>' +
        (blocks.length ? blocks.join('') : '<p class="book-empty">아직 아무것도 적지 않았어요.</p>') +
        // 엔딩을 한 번이라도 본 뒤에는 맨 끝에 차장의 편지
        (Diary.endings().length
          ? '<section class="book-ch book-letter"><h3>' + esc(BOOK_TEXT.letter) + '</h3><div class="book-found"><p class="found-text">' + esc(CONDUCTOR.letter) + '</p></div></section>'
          : '') +
        '<p class="diary-help">여기서 고친 내용은 바로 저장돼요.</p>',
      { closable: true, label: '나의 일기장' }
    );
    p.querySelector('[data-act="close"]').addEventListener('click', () => Overlay.close());
    p.querySelectorAll('.book-item').forEach((item) => {
      const key = item.dataset.key;
      item.addEventListener('input', () => {
        if (item.dataset.type === 'postcard') {
          const t = item.querySelector('[data-f="to"]').value.trim();
          const l = item.querySelector('[data-f="line"]').value.trim();
          Diary.setAnswer(key, t || l ? { to: t, line: l } : null);
        } else {
          const v = item.querySelector('textarea').value.trim();
          Diary.setAnswer(key, v || null);
          if (key === 'pause' && $('#clockwall .mine')) addClockCard(v);
        }
      });
    });
  }

  /* =========================================================
     타이틀, 발표 모드
     ========================================================= */
  function enterGame() {
    Sound.init();
    Sound.musicBox('title'); // 타이틀의 버튼을 누르는 순간, 사라지는 타이틀 위로 짧은 오르골 (소리를 끈 상태면 조용히)
    titleEl.classList.add('leaving');
    setTimeout(() => {
      titleEl.hidden = true;
    }, REDUCED ? 0 : 700);
    hud.hidden = false;
    state.running = true;
  }

  // 지나온 역: 예시 답, 주운 일기, 도장, 퍼즐 결과를 채워요
  function fillChapter(ch) {
    if (ch.found) Diary.addFound(ch.found.id);
    ch.beats.forEach((b) => {
      if (b.t === 'question') Diary.setAnswer(b.key, DEMO_ANSWERS[b.key] === undefined ? null : DEMO_ANSWERS[b.key]);
      else if (b.t === 'stamp') Diary.addStamp(b.station);
      else if (b.t === 'puzzle') Diary.setPuzzle(b.id, 'solved');
    });
  }

  // 오프닝만 보기 (발표 모드): 눈 뜨기 시점 연출과 그 뒤 첫 대사 몇 줄만 보여 주고 발표 모드 처음 화면으로 돌아와요
  function playOpening() {
    const ch = CHAPTERS[0];
    const ci = ch.beats.findIndex((b) => b.t === 'cinema');
    if (ci < 0 || !window.Cinema || !Cinema.has(ch.beats[ci].id)) {
      startChapter(0);
      return;
    }
    state.ch = 0;
    state.beat = ci;
    app.dataset.theme = ch.theme;
    updateProgress();
    renderSign(ch.sign);
    propsEl.innerHTML = PROPS[ch.id] ? PROPS[ch.id]() : '';
    clearCues();
    Cast.hideActor();
    setMode('train');
    Sound.rumble(0.55);
    // 시점 연출 다음, 대사 상자로 이어지는 첫 줄들 (질문이나 다른 장면이 나오기 전까지, 최대 3줄)
    const lines = [];
    for (let i = ci + 1; i < ch.beats.length && lines.length < 3; i++) {
      const b = ch.beats[i];
      if (b.if) continue;
      if (b.t !== 'narr' && b.t !== 'say') break;
      lines.push(b);
    }
    Cinema.play(ch.beats[ci].id, () => {
      if (ch.beats[ci].actor) Cast.showActor();
      playLines(lines, () => location.reload());
    });
  }

  // target: 장 번호, 'opening'(오프닝만 보기), 'ending-a'(행선지가 채워진 채로), 'ending-b'(행선지 창이 빈칸으로), 'second'(두 번째 탑승)
  function demoJump(target) {
    Diary.reset();
    if (target === 'opening') {
      enterGame();
      playOpening();
      return;
    }
    if (target === 'second') {
      // 지난번 답 = 예시 답. 프롤로그는 지나온 걸로 하고 되풀이역부터
      Diary.data.previous = { answers: Object.assign({}, DEMO_ANSWERS), date: Ticket.today() };
      Diary.data.date = Ticket.today();
      fillChapter(CHAPTERS[0]);
      enterGame();
      startChapter(1);
      return;
    }
    const last = CHAPTERS.length - 1;
    const toEnding = target === 'ending-a' || target === 'ending-b';
    const upto = toEnding ? CHAPTERS.length : target;
    for (let i = 0; i < upto; i++) fillChapter(CHAPTERS[i]);
    if (target === 'ending-a' || target === last) {
      Diary.setAnswer('destination', DEMO_ANSWERS.destination || null);
      Diary.setAnswer('futureMe', DEMO_ANSWERS.futureMe || null);
    }
    enterGame();
    if (!toEnding) {
      startChapter(target);
      return;
    }
    // 엔딩 바로 가기: 종착역 화면에서 곧장 행선지 쓰기로
    state.ch = last;
    state.beat = 0;
    app.dataset.theme = CHAPTERS[last].theme;
    Diary.setProgress(last);
    updateProgress();
    renderSign(CHAPTERS[last].sign);
    propsEl.innerHTML = PROPS.terminal();
    setMode('station');
    signEl.classList.add('show');
    Sound.rumble(0);
    // 종착역의 마지막 차장 대사 (story.js)
    const lastSay = CHAPTERS[last].beats.filter((b) => b.t === 'say').pop();
    Dialogue.show('say', lastSay ? lastSay.who : '', lastSay ? lastSay.text : '', null);
    setTimeout(() => Ending.start(), REDUCED ? 0 : 900);
  }

  function buildDemoPanel() {
    const panel = $('#demo-panel');
    panel.innerHTML =
      '<p class="demo-title">발표 모드 · 바로 가기</p>' +
      '<p class="demo-sub">예시 답이 미리 채워져요. 실제 일기장과 따로 저장돼요.</p>' +
      '<div class="demo-jumps">' +
      '<button type="button" class="btn ghost small" data-jump="opening">오프닝만 보기</button>' +
      CHAPTERS.map((c, i) => '<button type="button" class="btn ghost small" data-jump="' + i + '">' + esc(c.name) + '</button>').join('') +
      '<button type="button" class="btn ghost small" data-jump="ending-a">엔딩 A 바로</button>' +
      '<button type="button" class="btn ghost small" data-jump="ending-b">엔딩 B 바로</button>' +
      '<button type="button" class="btn ghost small" data-jump="second">' + esc(SECOND_TEXT.demoButton) + '</button></div>';
    panel.hidden = false;
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-jump]');
      if (!b) return;
      const j = b.dataset.jump;
      demoJump(/^\d+$/.test(j) ? Number(j) : j);
    });
  }

  // 엔딩 모으기: "엔딩 1 / 2 · 같이 내리기 · ???"
  function renderEndings() {
    const el = $('#t-endings');
    if (!el) return;
    const seen = Diary.endings();
    const ids = Object.keys(ENDING.endingNames);
    const n = ids.filter((id) => seen.includes(id)).length;
    el.hidden = !n;
    if (!n) return;
    el.textContent = ENDING.endingCount.replace('{n}', n).replace('{total}', ids.length);
  }

  /* ---------- 전체 화면 (F 키, 위쪽 [전체 화면] 버튼). 발표 때 주소창 없이 ---------- */
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const fsSupported = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  function toggleFullscreen() {
    if (!fsSupported()) return;
    try {
      let p;
      if (fsElement()) p = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        const el = document.documentElement;
        p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      }
      if (p && p.catch) p.catch(() => {});
    } catch (e) {
      /* 브라우저가 막으면 그대로 둬요 */
    }
  }
  function updateFullBtn() {
    const b = $('#btn-full');
    if (!b) return; // 예전 index.html이면 버튼이 없어요
    b.hidden = !fsSupported();
    const on = !!fsElement();
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? '전체 화면 끄기' : '전체 화면');
    b.querySelector('span').textContent = on ? '창으로' : '전체 화면';
  }

  function updateSoundBtn() {
    const b = $('#btn-sound');
    b.setAttribute('aria-pressed', Sound.enabled ? 'true' : 'false');
    b.querySelector('span').textContent = Sound.enabled ? '소리 켜짐' : '소리 꺼짐';
    b.setAttribute('aria-label', Sound.enabled ? '소리 끄기' : '소리 켜기');
  }

  function init() {
    Diary.init(DEMO);
    Sound.loadPref();
    ART.init();
    buildLights();
    document.title = CONFIG.title;
    $('#t-name').textContent = CONFIG.title;
    $('#t-sub').textContent = CONFIG.subtitle;
    $('#t-credit').textContent = '만든 사람 · ' + CONFIG.creator;
    app.dataset.theme = 'prologue';
    // 글꼴이 다 오면(최대 2.5초) 타이틀을 부드럽게 보여 줘요. 기본 글꼴 → 손글씨 글꼴로 바뀌며 글자가 출렁이지 않게
    const showTitle = () => titleEl.classList.remove('fonts-wait');
    try {
      if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]).then(showTitle, showTitle);
      else showTitle();
    } catch (e) {
      showTitle();
    }

    // 처음: [탑승하기] / 타는 중: [이어서 타기] [처음부터 다시 타기] / 엔딩을 본 뒤: [다시 타기] [처음부터 새로 타기]
    const has = Diary.hasProgress();
    const finished = has && !!Diary.data.finished;
    $('#t-start').hidden = has;
    $('#t-continue').hidden = !has || finished;
    const again = $('#t-again') || document.createElement('button'); // 예전 index.html이 남아 있어도 멈추지 않게
    again.hidden = !finished;
    again.textContent = SECOND_TEXT.rideAgain;
    $('#t-restart').hidden = !has;
    if (finished) $('#t-restart').textContent = SECOND_TEXT.rideNew;
    if (has && !finished) {
      const ch = CHAPTERS[Math.min(Diary.data.progress || 0, CHAPTERS.length - 1)];
      $('#t-continue').textContent = '이어서 타기 · ' + ch.name;
    }
    if (DEMO) {
      buildDemoPanel();
      $('#btn-demo').hidden = false;
      app.classList.add('demo');
    }
    updateSoundBtn();
    renderEndings();

    const freshStart = () => {
      Diary.reset(); // 지난번 답(previous)까지 전부 지워요
      Diary.data.date = Ticket.today();
      Diary.save();
      enterGame();
      startChapter(0);
    };
    $('#t-start').addEventListener('click', freshStart);
    $('#t-continue').addEventListener('click', () => {
      enterGame();
      startChapter(Math.min(Diary.data.progress || 0, CHAPTERS.length - 1));
    });
    // 다시 타기: 지금 일기의 답을 previous로 옮겨 두고, 나머지는 비운 채 새로 (첫 안내 쪽지는 다시 안 나와요)
    again.addEventListener('click', () => {
      const d = Diary.data;
      const previous = { answers: Object.assign({}, d.answers), date: d.date || Ticket.today() };
      const hintSeen = d.hintSeen;
      Diary.reset();
      Diary.data.previous = previous;
      Diary.data.hintSeen = hintSeen;
      Diary.data.date = Ticket.today();
      Diary.save();
      enterGame();
      startChapter(0);
    });
    confirmButton($('#t-restart'), '한 번 더 누르면 일기장이 지워져요', freshStart);

    $('#btn-diary').addEventListener('click', openDiaryBook);
    updateFullBtn();
    if ($('#btn-full')) $('#btn-full').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', updateFullBtn);
    document.addEventListener('webkitfullscreenchange', updateFullBtn);
    // F 키: 어디서든 전체 화면 켜고 끄기 (글을 쓰는 중이거나 다른 키와 같이 누르면 그대로 글자)
    document.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyF' && e.key !== 'f' && e.key !== 'F') return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const t = e.target;
      if (t && (t.isContentEditable || (t.closest && t.closest('input, textarea, select')))) return;
      e.preventDefault();
      toggleFullscreen();
    });
    $('#btn-sound').addEventListener('click', () => {
      Sound.init();
      Sound.setEnabled(!Sound.enabled);
      updateSoundBtn();
    });
    $('#btn-demo').addEventListener('click', () => location.reload());

    stage.addEventListener('click', (e) => {
      if (!state.running) return;
      if (e.target.closest('button, input, textarea, a')) return;
      Dialogue.advance();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && Overlay.isOpen() && Overlay.closable) {
        e.preventDefault();
        Overlay.close();
        return;
      }
      if (!state.running || Overlay.isOpen() || app.classList.contains('in-ending')) return;
      const t = e.target;
      if (t && t.closest && t.closest('input, textarea, button, select, a')) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        Dialogue.advance();
      }
    });
  }

  init();
})();
