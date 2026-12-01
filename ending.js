/* =========================================================
   밤기차 일기 — 승차권과 엔딩 (ending.js)
   행선지 쓰기 → (A) 차장도 행선지를 쓰고 같이 내림 → 내 문장들 → 한 문장 → 도장 →
                   미래의 나에게 → 승차권 저장 → 숨은 이야기 → 마지막 화면
              → (B) '아직 모르겠어요' → 차장의 제안 → 모자와 수첩을 넘겨받음 → 차장 혼자 내림 →
                   내 문장들 → 한 문장 → 되풀이되는 프롤로그 → 다음 손님에게 물을 질문 →
                   차장 명찰 저장 → 숨은 이야기 → 마지막 화면
   ========================================================= */

const Ticket = {
  today() {
    const d = new Date();
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  },

  // 도장을 받는 역 (art.js에 도장 그림이 있는 장)
  stations() {
    return CHAPTERS.filter((c) => ART.stamps[c.id]);
  },

  // 역 도장 칸 4개. got: 찍힌 역 id 목록 (없으면 일기장에 저장된 도장)
  // old: 차장의 낡은 승차권 (아주 흐린 옛 도장 4개)
  stampsHtml(got, old) {
    const esc = UI.esc;
    const have = old ? this.stations().map((c) => c.id) : got || (Diary.data && Diary.data.stamps) || [];
    return (
      '<div class="t-stamps">' +
      this.stations()
        .map((c) => {
          const s = ART.stamps[c.id];
          const on = have.includes(c.id);
          const name = (c.sign && c.sign.name) || c.name;
          return (
            '<span class="ts-slot' + (on ? ' got' : '') + '" data-st="' + esc(c.id) + '" style="--c:' + s.color + ';--r:' + s.rot + 'deg">' +
            '<span class="ts-mark" aria-hidden="true">' + ART.stampIcon(c.id) + '<b>' + esc(name) + '</b></span>' +
            '<span class="sr-only ts-sr">' + esc(c.name) + (on ? ' 도장' : ' 도장 칸, 비어 있음') + '</span></span>'
          );
        })
        .join('') +
      '</div>'
    );
  },

  // dest: undefined = 빈 줄(처음), null = 아직 쓰는 중, 문자열 = 행선지
  // stamps: 찍혀 보일 역 도장 (없으면 일기장에 저장된 도장)
  // old: 차장의 낡은 승차권, no: 표 번호, writing: 행선지를 한 글자씩 쓰는 중 (빈 칸)
  html(opts) {
    const o = opts || {};
    const esc = UI.esc;
    let v;
    if (o.writing) {
      v = '<span class="hand dest writing" data-writing></span>';
    } else if (o.input) {
      v = '<input id="dest-input" class="hand dest-input" maxlength="30" autocomplete="off" aria-labelledby="dest-q" value="' + esc(o.dest || '') + '">';
    } else if (o.dest) {
      v = '<span class="hand dest">' + esc(o.dest) + '</span>';
    } else if (o.dest === null) {
      v = '<span class="dest-empty">아직 쓰는 중</span>';
    } else {
      v = '<span class="dest-blank">______________</span>';
    }
    return (
      '<div class="ticket-wrap"><div class="ticket' + (o.stamped ? ' stamped' : '') + (o.old ? ' old' : '') + '">' +
      '<div class="t-head"><strong>밤기차 승차권</strong><span>' + esc(o.no || 'No. 0307') + '</span></div>' +
      '<dl class="t-rows">' +
      '<div><dt>호차 · 좌석</dt><dd>3호차 7번</dd></div>' +
      '<div><dt>출발역</dt><dd>기억나지 않음</dd></div>' +
      '<div class="t-dest"><dt>행선지</dt><dd' + (o.input ? ' class="is-input"' : '') + '>' + v + '</dd></div>' +
      '</dl>' +
      this.stampsHtml(o.stamps, o.old) +
      '<div class="t-stub">편도 · 1인 · 되돌아갈 수 없는 표</div>' +
      '<div class="t-stamp" aria-hidden="true"><b>도착</b><small>' + this.today() + '</small></div>' +
      '</div></div>'
    );
  },

  backHtml(text) {
    const esc = UI.esc;
    return (
      '<div class="ticket-wrap"><div class="ticket back">' +
      '<div class="t-head"><strong>승차권 뒷면</strong><span>' + this.today() + '</span></div>' +
      '<p class="t-back-label">1년 뒤의 나에게</p>' +
      '<p class="hand t-back-text">' + (text ? esc(text) : '<span class="dest-empty">비어 있음</span>') + '</p>' +
      '</div></div>'
    );
  },

  /* ---------- PNG 공통 (1080 x 1350) ---------- */
  async pngBase() {
    const W = 1080;
    const H = 1350;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d');
    const serif = '"Gowun Batang", "Nanum Myeongjo", serif';
    const hand = '"Nanum Pen Script", "Gaegu", cursive';
    try {
      await Promise.all([
        document.fonts.load('64px "Nanum Pen Script"'),
        document.fonts.load('700 40px "Gowun Batang"'),
        document.fonts.load('400 30px "Gowun Batang"'),
      ]);
    } catch (e) {
      /* 글꼴을 못 불러와도 기본 글꼴로 그려요 */
    }
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e2050');
    bg.addColorStop(0.55, '#5a4a86');
    bg.addColorStop(1, '#f5c9a4');
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,0.7)';
    [[80, 60], [210, 120], [360, 40], [520, 90], [700, 50], [860, 110], [990, 70], [140, 200], [940, 220]].forEach(([sx, sy]) => {
      x.beginPath();
      x.arc(sx, sy, 2, 0, Math.PI * 2);
      x.fill();
    });
    x.textAlign = 'center';
    x.fillStyle = '#f5eedc';
    x.font = '700 46px ' + serif;
    x.fillText(CONFIG.title, W / 2, 118);
    return { c, x, W, H, bg, serif, hand };
  },

  // 역 도장 4개 줄 (받은 칸은 도장, 빈 칸은 점선 동그라미)
  pngStampRow(x, fx, fw, cy, serif) {
    const got = (Diary.data && Diary.data.stamps) || [];
    this.stations().forEach((ch, i) => {
      const cx = fx + fw * (0.125 + i * 0.25);
      const R = 58;
      if (got.includes(ch.id)) {
        const sc = this.stampCanvas(ch.id, (ch.sign && ch.sign.name) || ch.name, R, serif);
        x.save();
        x.translate(cx, cy);
        x.rotate((ART.stamps[ch.id].rot * Math.PI) / 180);
        x.globalAlpha = 0.9;
        x.drawImage(sc, -sc.width / 2, -sc.height / 2);
        x.restore();
      } else {
        x.save();
        x.strokeStyle = 'rgba(110, 90, 90, .35)';
        x.lineWidth = 2.5;
        x.setLineDash([8, 8]);
        x.beginPath();
        x.arc(cx, cy, R, 0, Math.PI * 2);
        x.stroke();
        x.restore();
      }
    });
  },

  // '도착', '근무' 같은 둥근 도장
  pngRoundStamp(x, cx, cy, color, word, serif) {
    x.save();
    x.translate(cx, cy);
    x.rotate(-0.24);
    x.globalAlpha = 0.85;
    x.strokeStyle = color;
    x.lineWidth = 6;
    x.beginPath();
    x.arc(0, 0, 86, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = color;
    x.textAlign = 'center';
    x.font = '700 44px ' + serif;
    x.fillText(word, 0, 8);
    x.font = '20px ' + serif;
    x.fillText(this.today(), 0, 44);
    x.restore();
  },

  pngFooter(x, W, H, serif) {
    x.textAlign = 'center';
    x.fillStyle = 'rgba(31,42,68,0.75)';
    x.font = '22px ' + serif;
    x.fillText(CONFIG.title + ' · 만든 사람 ' + CONFIG.creator, W / 2, H - 30);
  },

  async pngSave(c, filename) {
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    if (!blob) throw new Error('이미지를 만들지 못했어요');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  },

  // 승차권 앞뒷면을 PNG 한 장으로 저장 (엔딩 A)
  async download(dest, future) {
    const { c, x, W, H, bg, serif, hand } = await this.pngBase();

    // 앞면
    const fx = 90, fy = 170, fw = 900, fh = 680;
    this.drawCard(x, bg, fx, fy, fw, fh, 612 / 680); // 양옆 홈은 아래쪽 절취선에
    x.textAlign = 'left';
    x.fillStyle = '#2b2a33';
    x.font = '700 34px ' + serif;
    x.fillText('밤기차 승차권', fx + 44, fy + 66);
    x.textAlign = 'right';
    x.fillStyle = '#6b6656';
    x.font = '24px ' + serif;
    x.fillText('No. 0307', fx + fw - 44, fy + 66);
    this.dash(x, fx + 30, fy + 96, fx + fw - 30);

    x.textAlign = 'left';
    const rows = [['호차 · 좌석', '3호차 7번', fy + 152], ['출발역', '기억나지 않음', fy + 208]];
    rows.forEach(([k, v, yy]) => {
      x.fillStyle = '#6b6656';
      x.font = '24px ' + serif;
      x.fillText(k, fx + 44, yy);
      x.fillStyle = '#2b2a33';
      x.font = '30px ' + serif;
      x.fillText(v, fx + 210, yy);
    });
    x.fillStyle = '#6b6656';
    x.font = '24px ' + serif;
    x.fillText('행선지', fx + 44, fy + 272);
    if (dest) {
      x.fillStyle = '#24324f';
      x.font = '78px ' + hand;
      const lines = this.wrap(x, dest, 520).slice(0, 2);
      lines.forEach((ln, i) => x.fillText(ln, fx + 44, fy + 352 + i * 74));
    } else {
      x.fillStyle = '#6b6656';
      x.font = '30px ' + serif;
      x.fillText('아직 쓰는 중', fx + 44, fy + 340);
    }
    // 역 도장 4개
    this.dash(x, fx + 30, fy + 462, fx + fw - 30);
    this.pngStampRow(x, fx, fw, fy + 537, serif);
    this.dash(x, fx + 30, fy + 612, fx + fw - 30);
    x.textAlign = 'center';
    x.fillStyle = '#6b6656';
    x.font = '22px ' + serif;
    x.fillText('편도 · 1인 · 되돌아갈 수 없는 표', fx + fw / 2, fy + 656);

    // 도장
    this.pngRoundStamp(x, fx + 760, fy + 290, '#c0392b', '도착', serif);

    // 뒷면
    const bx = 90, by = fy + fh + 30, bw = 900, bh = 400;
    this.drawCard(x, bg, bx, by, bw, bh, 0.5);
    x.textAlign = 'left';
    x.fillStyle = '#6b6656';
    x.font = '24px ' + serif;
    x.fillText('승차권 뒷면', bx + 44, by + 56);
    x.fillStyle = '#2b2a33';
    x.font = '700 32px ' + serif;
    x.fillText('1년 뒤의 나에게', bx + 44, by + 108);
    if (future) {
      x.fillStyle = '#24324f';
      x.font = '56px ' + hand;
      this.wrap(x, future, bw - 88).slice(0, 3).forEach((ln, i) => x.fillText(ln, bx + 44, by + 182 + i * 60));
    } else {
      x.fillStyle = '#6b6656';
      x.font = '28px ' + serif;
      x.fillText('비어 있음', bx + 44, by + 176);
    }
    x.fillStyle = '#6b6656';
    x.font = '22px ' + serif;
    x.fillText('3호차 7번 승객', bx + 44, by + bh - 30);
    x.textAlign = 'right';
    x.fillText('탑승일 ' + this.today(), bx + bw - 44, by + bh - 30);

    this.pngFooter(x, W, H, serif);
    await this.pngSave(c, '밤기차-승차권.png');
  },

  /* ---------- 차장 명찰 (엔딩 B) ---------- */
  badgeHtml() {
    const esc = UI.esc;
    const B = ENDING.badge;
    return (
      '<div class="ticket-wrap"><div class="ticket badge">' +
      '<div class="t-head"><strong><span class="b-cap" aria-hidden="true">' + ART.capIcon() + '</span>' + esc(B.title) + '</strong><span>No. 0307</span></div>' +
      '<dl class="t-rows"><div><dt>' + esc(B.startLabel) + '</dt><dd>' + this.today() + '</dd></div></dl>' +
      this.stampsHtml() +
      '<div class="t-stub">' + esc(B.dest) + '</div>' +
      '<div class="t-stamp work" aria-hidden="true"><b>' + esc(B.stamp) + '</b><small>' + this.today() + '</small></div>' +
      '</div></div>'
    );
  },
  badgeBackHtml(question) {
    const esc = UI.esc;
    return (
      '<div class="ticket-wrap"><div class="ticket back badge-back">' +
      '<div class="t-head"><strong>' + esc(ENDING.badge.back) + '</strong><span>' + this.today() + '</span></div>' +
      '<p class="t-back-label">' + esc(ENDING.nextLabel) + '</p>' +
      '<p class="hand t-back-text">' + esc(question) + '</p>' +
      '</div></div>'
    );
  },
  // 명찰 앞뒷면을 PNG 한 장으로 (승차권 PNG와 같은 크기와 방식)
  async downloadBadge(question) {
    const { c, x, W, H, bg, serif, hand } = await this.pngBase();
    const B = ENDING.badge;
    const navy = '#34497e';
    // 앞면
    const fx = 90, fy = 190, fw = 900, fh = 500;
    this.drawCard(x, bg, fx, fy, fw, fh, 432 / 500);
    x.fillStyle = navy;
    x.fillRect(fx, fy + 20, 10, fh - 40); // 명찰 왼쪽 남색 띠
    x.textAlign = 'left';
    x.fillStyle = '#2b2a33';
    x.font = '700 34px ' + serif;
    x.fillText(B.title, fx + 44, fy + 66);
    x.textAlign = 'right';
    x.fillStyle = '#6b6656';
    x.font = '24px ' + serif;
    x.fillText('No. 0307', fx + fw - 44, fy + 66);
    this.dash(x, fx + 30, fy + 96, fx + fw - 30);
    x.textAlign = 'left';
    x.fillStyle = '#6b6656';
    x.font = '24px ' + serif;
    x.fillText(B.startLabel, fx + 44, fy + 160);
    x.fillStyle = '#2b2a33';
    x.font = '30px ' + serif;
    x.fillText(this.today(), fx + 210, fy + 160);
    this.dash(x, fx + 30, fy + 222, fx + fw - 30);
    this.pngStampRow(x, fx, fw, fy + 300, serif);
    this.dash(x, fx + 30, fy + 432, fx + fw - 30);
    x.textAlign = 'center';
    x.fillStyle = '#6b6656';
    x.font = '24px ' + serif;
    x.fillText(B.dest, fx + fw / 2, fy + 474);
    this.pngRoundStamp(x, fx + 760, fy + 150, navy, B.stamp, serif);
    // 뒷면
    const bx = 90, by = fy + fh + 30, bw = 900, bh = 460;
    this.drawCard(x, bg, bx, by, bw, bh, 0.5);
    x.textAlign = 'left';
    x.fillStyle = '#6b6656';
    x.font = '24px ' + serif;
    x.fillText(B.back, bx + 44, by + 56);
    x.fillStyle = '#2b2a33';
    x.font = '700 32px ' + serif;
    x.fillText(ENDING.nextLabel, bx + 44, by + 108);
    x.fillStyle = '#24324f';
    x.font = '60px ' + hand;
    this.wrap(x, question, bw - 88).slice(0, 4).forEach((ln, i) => x.fillText(ln, bx + 44, by + 190 + i * 64));
    x.fillStyle = '#6b6656';
    x.font = '22px ' + serif;
    x.fillText(B.title, bx + 44, by + bh - 30);
    x.textAlign = 'right';
    x.fillText(B.startLabel + ' ' + this.today(), bx + bw - 44, by + bh - 30);
    this.pngFooter(x, W, H, serif);
    await this.pngSave(c, '밤기차-명찰.png');
  },

  // 역 도장 하나를 따로 그린 다음, 잉크가 덜 묻은 자리를 조금씩 지워요 (PNG용)
  stampCanvas(id, name, r, serif) {
    const s = ART.stamps[id];
    const size = Math.ceil(r * 2 + 8);
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const x = c.getContext('2d');
    x.translate(size / 2, size / 2);
    x.strokeStyle = s.color;
    x.fillStyle = s.color;
    x.lineWidth = r * 0.08;
    x.beginPath();
    x.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    x.stroke();
    x.globalAlpha = 0.6;
    x.lineWidth = r * 0.03;
    x.beginPath();
    x.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    x.stroke();
    x.globalAlpha = 1;
    // 그림 (art.js의 0 0 32 32 선)
    const k = (r * 0.95) / 32;
    x.save();
    x.translate(-16 * k, -r * 0.2 - 16 * k);
    x.scale(k, k);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    (ART.stampShapes[id] || []).forEach((sh) => {
      const path = new Path2D(sh.d);
      if (sh.fill) x.fill(path);
      else {
        x.lineWidth = sh.w || 1.8;
        x.stroke(path);
      }
    });
    x.restore();
    x.font = '700 ' + Math.round(r * 0.3) + 'px ' + serif;
    x.textAlign = 'center';
    x.fillText(name, 0, r * 0.6);
    // 잉크 얼룩 (매번 같은 모양이 나오게 정해진 순서로)
    let seed = id.length * 977 + id.charCodeAt(0) * 31;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 80; i++) {
      x.globalAlpha = 0.25 + rnd() * 0.6;
      x.beginPath();
      x.arc((rnd() - 0.5) * size, (rnd() - 0.5) * size, 0.6 + rnd() * 2.4, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  },

  drawCard(x, bg, left, y0, w, h, notchAt) {
    x.fillStyle = '#f5eedc';
    x.beginPath();
    if (x.roundRect) x.roundRect(left, y0, w, h, 22);
    else x.rect(left, y0, w, h);
    x.fill();
    x.fillStyle = bg; // 배경과 같은 색으로 양옆 홈을 파요
    const ny = y0 + h * notchAt;
    [left, left + w].forEach((nx) => {
      x.beginPath();
      x.arc(nx, ny, 20, 0, Math.PI * 2);
      x.fill();
    });
  },

  dash(x, x1, y, x2) {
    x.save();
    x.strokeStyle = 'rgba(43,42,51,0.28)';
    x.lineWidth = 3;
    x.setLineDash([12, 10]);
    x.beginPath();
    x.moveTo(x1, y);
    x.lineTo(x2, y);
    x.stroke();
    x.restore();
  },

  wrap(x, text, maxW) {
    const out = [];
    String(text).split('\n').forEach((para) => {
      let line = '';
      for (const ch of para) {
        const test = line + ch;
        if (x.measureText(test).width > maxW && line) {
          out.push(line.trim());
          line = ch;
        } else {
          line = test;
        }
      }
      out.push(line.trim());
    });
    return out;
  },
};

const Ending = {
  root: null,
  box: null,
  hint: null,
  waiter: null,
  bound: false,

  reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  },

  start() {
    this.root = document.getElementById('ending');
    this.box = document.getElementById('ending-box');
    this.hint = document.getElementById('ending-hint');
    if (!this.bound) {
      this.bound = true;
      this.root.addEventListener('click', (e) => {
        if (e.target.closest('button, input, textarea, a')) return;
        this.advance();
      });
      document.addEventListener('keydown', (e) => {
        if (!document.getElementById('app').classList.contains('in-ending')) return;
        if (UI.Overlay.isOpen()) return;
        if (e.target && e.target.closest && e.target.closest('input, textarea, button')) return;
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.advance();
        }
      });
    }
    this.run();
  },

  // 행선지를 쓰면 엔딩 A(같이 내리기), '아직 모르겠어요' → 차장의 제안 → [해 볼게요]면 엔딩 B(차장 넘겨받기)
  route: 'a',
  async run() {
    this.route = await this.chooseRoute();
    const b = this.route === 'b';
    this.root.classList.toggle('route-b', b);
    if (b) await this.handOver();
    else await this.conductorWrites();
    this.enter();
    await this.sleep(this.reduced() ? 100 : 1400);
    await this.showAnswers();
    await this.showReveal();
    if (b) {
      await this.showLoopPrologue();
      await this.askNextQuestion();
      await this.showBadge();
    } else {
      await this.showStamp();
      await this.askFuture();
      await this.showFinalTicket();
    }
    await this.showHidden();
    await this.showCredits();
    this.showLast();
  },

  async chooseRoute() {
    for (;;) {
      await this.askDestination();
      if (this.dest()) return 'a';
      await this.playLines(ENDING.offerLines);
      const pick = await this.choose(ENDING.offerPrompt, [ENDING.offerTake, ENDING.offerRetry], '차장');
      if (pick === 0) return 'b';
      await this.playLines(ENDING.offerRetryLines); // 그리고 행선지 창을 다시 열어요 (몇 번이든)
    }
  },
  // 대답 고르기 (대사 상자). 고른 번호를 돌려줘요
  choose(prompt, labels, who) {
    return new Promise((res) => {
      let picked = false;
      UI.Dialogue.setChoices(
        prompt,
        labels.map((label, i) => ({
          label,
          onClick: () => {
            if (picked) return;
            picked = true;
            res(i);
          },
        })),
        who
      );
    });
  },

  /* ---------- 작은 도구들 ---------- */
  sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
  },
  frame() {
    return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  },
  advance() {
    if (this.waiter) this.waiter();
  },
  // 클릭(또는 스페이스)하거나 ms가 지나면 넘어가요. ms가 0이면 클릭할 때까지 기다려요
  wait(ms) {
    return new Promise((res) => {
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        clearTimeout(t1);
        clearTimeout(t2);
        this.waiter = null;
        this.hint.hidden = true;
        res();
      };
      const t1 = ms ? setTimeout(fin, ms) : null;
      const t2 = setTimeout(() => {
        if (!done) this.hint.hidden = false;
      }, ms ? Math.min(1400, ms / 2) : 900);
      this.waiter = fin;
    });
  },
  waitButton(btn) {
    return new Promise((res) => btn.addEventListener('click', () => res(), { once: true }));
  },
  async setContent(html) {
    this.box.classList.remove('in');
    this.box.innerHTML = html;
    this.root.scrollTop = 0;
    await this.frame();
    this.box.classList.add('in');
  },
  async fadeOut() {
    this.box.classList.remove('in');
    await this.sleep(this.reduced() ? 0 : 700);
  },
  dest() {
    const v = Diary.getAnswer('destination');
    return Diary.isAnswered(v) ? String(v) : null;
  },
  // '{destination}{은는}' → 끝 글자에 받침이 있으면 '은', 없으면 '는'
  fillDestination(tpl, dest) {
    const d = String(dest || '');
    const last = d.trim().slice(-1);
    const code = last ? last.charCodeAt(0) - 0xac00 : -1;
    const josa = code >= 0 && code < 11172 && code % 28 !== 0 ? '은' : '는';
    return String(tpl || '').replace('{destination}', d).replace('{은는}', josa);
  },
  labelFor(key) {
    if (key === 'destination') return ENDING.destinationEndingLabel;
    if (key === 'nextQuestion') return ENDING.nextLabel;
    for (const ch of CHAPTERS) {
      for (const b of ch.beats) if (b.t === 'question' && b.key === key) return b.label;
    }
    return key;
  },

  /* ---------- 1. 행선지 쓰기 ---------- */
  askDestination() {
    return new Promise((res) => {
      const esc = UI.esc;
      const prev = Diary.getAnswer('destination');
      const p = UI.Overlay.open(
        'ticket-panel',
        '<p class="overlay-kicker" id="dest-q">' + esc(ENDING.destinationPrompt) + '</p>' +
          Ticket.html({ input: true, dest: typeof prev === 'string' ? prev : '' }) +
          '<p class="overlay-hint">' + esc(ENDING.destinationHint) + '</p>' +
          '<div class="actions center">' +
          '<button type="button" class="btn ghost light" data-act="skip">아직 모르겠어요</button>' +
          '<button type="button" class="btn primary light" data-act="save">행선지 적기</button>' +
          '</div>',
        { label: '행선지 쓰기' }
      );
      const input = p.querySelector('#dest-input');
      const done = (v) => {
        Diary.setAnswer('destination', v);
        Sound.paper();
        UI.Overlay.close();
        res();
      };
      p.querySelector('[data-act="save"]').addEventListener('click', () => done(input.value.trim() || null));
      p.querySelector('[data-act="skip"]').addEventListener('click', () => done(null));
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          p.querySelector('[data-act="save"]').click();
        }
      });
    });
  },

  /* ---------- 2. 차장의 행선지 (아직 종착역 화면, 대사 상자로) ---------- */
  line(b) {
    if (b.actorOff && UI.Cast) UI.Cast.hideActor(); // 차장이 먼저 내려요
    return new Promise((res) => UI.Dialogue.show(b.t, b.t === 'say' ? b.who : '', b.text, res));
  },
  async playLines(lines) {
    for (const b of lines || []) await this.line(b);
  },
  // 엔딩 A: 차장도 행선지를 쓰고 같이 내려요 (시점 연출이 있으면 그걸로, 없으면 예전 글로)
  async conductorWrites() {
    await this.playLines(ENDING.conductorBefore);
    await this.showConductorTicket();
    if (this.hasCinema('getOffA')) await this.cinema('getOffA');
    else await this.playLines(ENDING.conductorAfter);
  },
  // 엔딩 B: 모자와 수첩을 넘겨받고, 차장은 행선지를 쓰고 혼자 내려요
  // 시점 연출(cinema.js)이 있으면 그걸로, 없으면 예전 글로
  hasCinema(id) {
    return !!(window.Cinema && Cinema.has(id));
  },
  cinema(id) {
    return new Promise((res) => Cinema.play(id, res));
  },
  async handOver() {
    if (this.hasCinema('capB')) await this.cinema('capB');
    else await this.playLines(ENDING.bHandover);
    await this.showConductorTicket();
    if (this.hasCinema('leaveB')) await this.cinema('leaveB');
    else await this.playLines(ENDING.bLeave);
  },
  // 차장의 낡은 승차권: 행선지 칸에 CONDUCTOR.destination이 손글씨로 한 글자씩 써져요
  async showConductorTicket() {
    const esc = UI.esc;
    UI.Dialogue.blank();
    Sound.paper();
    const p = UI.Overlay.open(
      'ticket-panel conductor-panel',
      '<p class="overlay-kicker">' + esc(ENDING.conductorTicketKicker) + '</p>' +
        Ticket.html({ old: true, no: CONDUCTOR.ticketNo, writing: true }) +
        '<div class="actions center"><button type="button" class="btn primary light" data-act="next" hidden>다음</button></div>',
      { label: ENDING.conductorTicketKicker }
    );
    const pen = p.querySelector('[data-writing]');
    const text = String(CONDUCTOR.destination || '');
    await this.sleep(this.reduced() ? 150 : 1000);
    if (this.reduced()) {
      pen.textContent = text;
    } else {
      const chars = Array.from(text);
      for (let i = 1; i <= chars.length; i++) {
        pen.textContent = chars.slice(0, i).join('');
        await this.sleep(chars[i - 1] === ' ' ? 110 : 190);
      }
    }
    pen.classList.remove('writing');
    await this.sleep(this.reduced() ? 100 : 800);
    const btn = p.querySelector('[data-act="next"]');
    btn.hidden = false;
    btn.focus({ preventScroll: true });
    await this.waitButton(btn);
    Sound.paper();
    UI.Overlay.close();
  },

  enter() {
    const app = document.getElementById('app');
    app.classList.add('in-ending');
    UI.Dialogue.hide();
    this.root.hidden = false;
    // 시점 연출 층이 위에서 걷히는 중이면 엔딩 화면은 그 아래에 바로 깔려요 (그 사이 게임 장면이 비치지 않게)
    const under = document.querySelector('.cinema.out');
    if (under) this.root.style.transition = 'none';
    void this.root.offsetWidth;
    this.root.classList.add('show');
    if (under) {
      void this.root.offsetWidth;
      this.root.style.transition = '';
    }
    Sound.rumble(0);
    Sound.pad(true);
  },

  /* ---------- 2. 내가 쓴 문장들이 한 줄씩 ---------- */
  collect() {
    return ENDING.order.map((key) => {
      const label = this.labelFor(key);
      const v = Diary.getAnswer(key);
      if (!Diary.isAnswered(v)) {
        const text = key === 'destination' && this.route === 'b' ? ENDING.emptyDestinationB : ENDING.emptyAnswer;
        return { label, empty: true, text };
      }
      if (typeof v === 'object') {
        return { label, lines: [v.to ? 'To. ' + v.to : '', v.line || ''].filter(Boolean) };
      }
      return { label, lines: [String(v)] };
    });
  },

  async showAnswers() {
    const esc = UI.esc;
    const story = this.route === 'a' && ENDING.storyTitleA ? '<p class="e-story">' + esc(ENDING.storyTitleA) + '</p>' : '';
    await this.setContent(story + '<div class="e-list" id="e-list"></div>');
    const list = this.box.querySelector('#e-list');
    const items = this.collect();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const el = document.createElement('div');
      el.className = 'e-item';
      el.innerHTML =
        '<p class="e-label">' + esc(it.label) + '</p>' +
        (it.empty
          ? '<p class="e-answer empty">' + esc(it.text) + '</p>'
          : it.lines.map((l) => '<p class="e-answer">' + esc(l) + '</p>').join(''));
      Array.from(list.children).forEach((c) => c.classList.add('past'));
      list.appendChild(el);
      await this.frame();
      el.classList.add('in');
      el.scrollIntoView({ block: 'nearest', behavior: this.reduced() ? 'auto' : 'smooth' });
      await this.wait(this.reduced() ? 1500 : 3200);
    }
    Array.from(list.children).forEach((c) => c.classList.remove('past'));
    await this.wait(5000);
  },

  /* ---------- 3. 한 문장 + 새벽 ---------- */
  async showReveal() {
    await this.fadeOut();
    this.root.classList.add('dawn');
    Sound.birds();
    await this.setContent('<p class="e-center">' + UI.esc(this.route === 'b' ? ENDING.revealLineB : ENDING.revealLine) + '</p>');
    await this.wait(this.reduced() ? 2500 : 6500);
  },

  /* ---------- B: 되풀이되는 프롤로그 (이번엔 내가 차장) ---------- */
  async showLoopPrologue() {
    const esc = UI.esc;
    await this.fadeOut();
    this.root.classList.remove('dawn'); // 기차가 다시 어둠 속으로
    if (this.hasCinema('loopB')) {
      // 시점 연출: 어두운 통로를 걸어 잠든 손님 앞에 서요
      this.box.innerHTML = '';
      await this.cinema('loopB');
      return;
    }
    Sound.rumble(0.3);
    await this.setContent('<div class="e-loop" id="e-loop"></div>');
    const box = this.box.querySelector('#e-loop');
    for (const b of ENDING.loopPrologue) {
      const el = document.createElement('p');
      el.className = 'e-loop-line ' + (b.t === 'say' ? 'say' : 'narr');
      el.innerHTML = b.t === 'say' ? '<span class="e-loop-who">' + esc(ENDING.loopSpeaker) + '</span><span>' + esc(b.text) + '</span>' : esc(b.text);
      box.appendChild(el);
      await this.frame();
      el.classList.add('in');
      await this.wait(this.reduced() ? 1500 : 3200);
    }
    await this.wait(3000);
    Sound.rumble(0);
  },

  /* ---------- B: 다음 손님에게 묻고 싶은 질문 ---------- */
  nextQuestion() {
    const v = Diary.getAnswer('nextQuestion');
    return Diary.isAnswered(v) ? String(v) : ENDING.nextPlaceholder; // 비워 두면 자리 표시 글이 그대로
  },
  async askNextQuestion() {
    const esc = UI.esc;
    await this.fadeOut();
    const prev = Diary.getAnswer('nextQuestion');
    await this.setContent(
      '<div class="e-card paper">' +
        '<p class="diary-q" id="n-q">' + esc(ENDING.nextPrompt) + '</p>' +
        '<textarea id="next-q" class="hand lined" rows="2" maxlength="80" aria-labelledby="n-q" placeholder="' + esc(ENDING.nextPlaceholder) + '">' + esc(typeof prev === 'string' ? prev : '') + '</textarea>' +
        '<div class="actions">' +
        '<button type="button" class="btn ghost" data-act="skip">건너뛰기</button>' +
        '<button type="button" class="btn primary" data-act="save">명찰 뒷면에 적기</button>' +
        '</div></div>'
    );
    const ta = this.box.querySelector('#next-q');
    setTimeout(() => ta.focus({ preventScroll: true }), 300);
    await new Promise((res) => {
      this.box.querySelector('[data-act="save"]').addEventListener('click', () => {
        Diary.setAnswer('nextQuestion', ta.value.trim() || null);
        Sound.paper();
        res();
      });
      this.box.querySelector('[data-act="skip"]').addEventListener('click', () => {
        Diary.setAnswer('nextQuestion', null);
        res();
      });
    });
  },

  /* ---------- B: 차장 명찰 + 저장 ---------- */
  async showBadge() {
    const esc = UI.esc;
    await this.fadeOut();
    const q = this.nextQuestion();
    const label = ENDING.badge.save;
    await this.setContent(
      '<p class="e-kicker">' + esc(ENDING.badge.kicker) + '</p>' +
        '<div class="e-ticket">' + Ticket.badgeHtml() + Ticket.badgeBackHtml(q) + '</div>' +
        '<div class="actions center">' +
        '<button type="button" class="btn ghost" data-act="save">' + esc(label) + '</button>' +
        '<button type="button" class="btn primary" data-act="next" hidden>다음</button>' +
        '</div>'
    );
    const save = this.box.querySelector('[data-act="save"]');
    save.addEventListener('click', async () => {
      save.disabled = true;
      save.textContent = '저장하는 중…';
      try {
        await Ticket.downloadBadge(q);
        save.textContent = '저장했어요';
      } catch (e) {
        save.textContent = '저장하지 못했어요';
      }
      setTimeout(() => {
        save.disabled = false;
        save.textContent = label;
      }, 2500);
    });
    await this.sleep(this.reduced() ? 200 : 1000);
    this.box.querySelector('.ticket.badge').classList.add('stamped'); // '근무' 도장
    Sound.stamp();
    Sound.buzz(30);
    await this.sleep(this.reduced() ? 100 : 800);
    const btn = this.box.querySelector('[data-act="next"]');
    btn.hidden = false;
    btn.focus({ preventScroll: true });
    await this.waitButton(btn);
  },

  /* ---------- 4. 도장 ---------- */
  async showStamp() {
    await this.fadeOut();
    await this.setContent(
      '<p class="e-kicker">종착역에 도착했어요</p>' +
        '<div class="e-ticket">' + Ticket.html({ dest: this.dest() }) + '</div>' +
        '<div class="actions center"><button type="button" class="btn primary" data-act="next" hidden>다음</button></div>'
    );
    await this.sleep(this.reduced() ? 200 : 1000);
    this.box.querySelector('.ticket').classList.add('stamped');
    Sound.stamp();
    Sound.buzz(30);
    await this.sleep(this.reduced() ? 100 : 800);
    const btn = this.box.querySelector('[data-act="next"]');
    btn.hidden = false;
    btn.focus({ preventScroll: true });
    await this.waitButton(btn);
  },

  /* ---------- 5. 미래의 나에게 ---------- */
  async askFuture() {
    const esc = UI.esc;
    await this.fadeOut();
    const prev = Diary.getAnswer('futureMe');
    await this.setContent(
      '<div class="e-card paper">' +
        '<p class="diary-q" id="f-q">' + esc(ENDING.futurePrompt) + '</p>' +
        '<textarea id="future" class="hand lined" rows="3" maxlength="140" aria-labelledby="f-q" placeholder="' + esc(ENDING.futurePlaceholder) + '">' + esc(typeof prev === 'string' ? prev : '') + '</textarea>' +
        '<div class="actions">' +
        '<button type="button" class="btn ghost" data-act="skip">건너뛰기</button>' +
        '<button type="button" class="btn primary" data-act="save">승차권 뒷면에 적기</button>' +
        '</div></div>'
    );
    const ta = this.box.querySelector('#future');
    setTimeout(() => ta.focus({ preventScroll: true }), 300);
    await new Promise((res) => {
      this.box.querySelector('[data-act="save"]').addEventListener('click', () => {
        Diary.setAnswer('futureMe', ta.value.trim() || null);
        Sound.paper();
        res();
      });
      this.box.querySelector('[data-act="skip"]').addEventListener('click', () => {
        Diary.setAnswer('futureMe', null);
        res();
      });
    });
  },

  /* ---------- 6. 나의 승차권 + 저장 ---------- */
  async showFinalTicket() {
    await this.fadeOut();
    const dest = this.dest();
    const fv = Diary.getAnswer('futureMe');
    const future = Diary.isAnswered(fv) ? String(fv) : '';
    await this.setContent(
      '<p class="e-kicker">나의 승차권</p>' +
        '<div class="e-ticket">' + Ticket.html({ dest, stamped: true }) + Ticket.backHtml(future) + '</div>' +
        '<div class="actions center">' +
        '<button type="button" class="btn ghost" data-act="save">내 승차권 저장 (PNG)</button>' +
        '<button type="button" class="btn primary" data-act="next">다음</button>' +
        '</div>'
    );
    const save = this.box.querySelector('[data-act="save"]');
    save.addEventListener('click', async () => {
      save.disabled = true;
      save.textContent = '저장하는 중…';
      try {
        await Ticket.download(dest, future);
        save.textContent = '저장했어요';
      } catch (e) {
        save.textContent = '저장하지 못했어요';
      }
      setTimeout(() => {
        save.disabled = false;
        save.textContent = '내 승차권 저장 (PNG)';
      }, 2500);
    });
    await this.waitButton(this.box.querySelector('[data-act="next"]'));
  },

  /* ---------- 7. 숨은 이야기 ---------- */
  async showHidden() {
    const esc = UI.esc;
    await this.fadeOut();
    const rows = CHAPTERS.filter((c) => c.philosophy)
      .map((c, i) => '<li style="--i:' + (i + 1) + '"><strong>' + esc(c.name) + '</strong><span>' + esc(c.philosophy) + '</span></li>')
      .join('');
    await this.setContent(
      '<div class="e-hidden">' +
        '<h2 style="--i:0">' + esc(ENDING.hiddenTitle) + '</h2>' +
        '<p class="e-sub" style="--i:0">' + esc(ENDING.hiddenIntro) + '</p>' +
        '<ul class="e-phil">' + rows + '</ul>' +
        '<p class="e-reveal" style="--i:6">' + esc(ENDING.creatorReveal) + '</p>' +
        '<p class="e-reveal second" style="--i:7">' + esc(this.fillDestination(ENDING.conductorReveal, CONDUCTOR.destination)) + '</p>' +
        (this.route === 'b' ? '<p class="e-reveal second" style="--i:8">' + esc(ENDING.hiddenExtraB) + '</p>' : '') +
        '<p class="e-credit" style="--i:9">만든 사람 · ' + esc(CONFIG.creator) + '</p>' +
        '<div class="actions center" style="--i:10"><button type="button" class="btn primary" data-act="next">다음</button></div>' +
        '</div>'
    );
    await this.waitButton(this.box.querySelector('[data-act="next"]'));
  },

  /* ---------- 7-2. 엔딩 크레딧: 어두운 화면에서 아래에서 위로 (약 14초). 누르면 빨라지고, [건너뛰기]도 있어요 ---------- */
  async showCredits() {
    const C = typeof CINEMA !== 'undefined' && CINEMA.credits;
    if (!C) return;
    const esc = UI.esc;
    await this.fadeOut();
    // 크레딧은 고정된 모양이에요 (플레이어가 쓴 답은 넣지 않아요). '당신' 줄만 엔딩에 따라 달라요
    const you = this.route === 'b' ? C.youB : C.youA;
    const fill = (s) => String(s || '').replace(/\{creator\}/g, CONFIG.creator).replace('{you}', you);
    const row = (a, b) => '<li class="cr-row"><span>' + esc(fill(a)) + '</span><i aria-hidden="true"></i><span>' + esc(fill(b)) + '</span></li>';
    const el = document.createElement('div');
    el.className = 'e-credits';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', C.label);
    el.innerHTML =
      '<div class="cr-roll">' +
      '<p class="cr-title">' + esc(C.title) + '</p>' +
      '<ul class="cr-cast">' + C.cast.map((r) => row(r[0], r[1])).join('') + '</ul>' +
      '<p class="cr-and">' + esc(C.and) + '</p>' +
      '<ul class="cr-cast you">' + row(C.you, you) + '</ul>' +
      '<p class="cr-by">' + esc(fill(C.by)) + '</p>' +
      '<p class="cr-with">' + esc(C.thanks) + '</p>' +
      '</div>' +
      '<button type="button" class="cn-skip cr-skip">' + esc(CINEMA.skip) + '</button>';
    this.root.appendChild(el);
    await this.frame();
    el.classList.add('in');
    const roll = el.querySelector('.cr-roll');
    await new Promise((res) => {
      let done = false;
      let anim = null;
      let safety = null;
      const end = () => {
        if (done) return;
        done = true;
        clearTimeout(safety);
        document.removeEventListener('keydown', onKey, true);
        res();
      };
      // 누를 때마다 빨라져요 (1 → 3 → 6배). 움직임 줄이기에서는 바로 넘어가요
      const faster = () => {
        if (!anim) return end();
        anim.playbackRate = anim.playbackRate < 3 ? 3 : 6;
      };
      const onKey = (e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        if (e.target && e.target.closest && e.target.closest('button')) return;
        e.preventDefault();
        e.stopPropagation();
        faster();
      };
      document.addEventListener('keydown', onKey, true);
      el.querySelector('.cr-skip').addEventListener('click', (e) => {
        e.stopPropagation();
        end();
      });
      el.addEventListener('click', (e) => {
        if (!e.target.closest('.cr-skip')) faster();
      });
      if (this.reduced() || !roll.animate) {
        // 움직이지 않고 가운데에 보여 줘요. 누르거나 [건너뛰기], 14초 뒤에는 저절로
        el.classList.add('still');
        safety = setTimeout(end, 14000);
        return;
      }
      const from = el.clientHeight;
      const to = -roll.offsetHeight;
      anim = roll.animate([{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + to + 'px)' }], { duration: 14000, easing: 'linear', fill: 'forwards' });
      anim.onfinish = end;
      safety = setTimeout(end, 30000); // 혹시 애니메이션이 멈춰도 넘어가게
    });
    el.classList.add('out');
    await this.sleep(this.reduced() ? 100 : 900);
    el.remove();
  },

  // 차장의 마지막 편지: 주운 일기와 같은 종이 창 (CONDUCTOR.letter)
  openLetter() {
    const esc = UI.esc;
    Sound.paper();
    const p = UI.Overlay.open(
      'found-panel letter-panel',
      '<p class="found-kicker">' + esc(ENDING.letterKicker) + '</p>' +
        '<article class="found-paper"><p class="found-text">' + esc(CONDUCTOR.letter) + '</p></article>' +
        '<div class="actions center"><button type="button" class="btn primary light" data-act="close">' + esc(ENDING.letterClose) + '</button></div>',
      { closable: true, label: ENDING.letterKicker }
    );
    p.querySelector('[data-act="close"]').addEventListener('click', () => {
      Sound.paper();
      UI.Overlay.close();
    });
  },

  /* ---------- 8. 마지막 화면 ---------- */
  async showLast() {
    const esc = UI.esc;
    await this.fadeOut();
    const b = this.route === 'b';
    let line;
    if (b) {
      line = ENDING.lastLineB;
    } else {
      const pc = Diary.getAnswer('postcard');
      line = ENDING.lastLineNoPostcard;
      if (Diary.isAnswered(pc)) {
        line = pc.to ? ENDING.lastLineWithName.replace('{to}', pc.to) : ENDING.lastLine;
      }
    }
    // 본 엔딩을 기록해요 (일기장과 따로). 다른 엔딩을 아직 안 봤으면 작게 알려 줘요
    Diary.addEnding(this.route);
    const otherSeen = Diary.endings().includes(b ? 'a' : 'b');
    Diary.data.finished = true;
    Diary.save();
    this.root.classList.add('last'); // 언덕 너머로 기차가 떠나요
    Sound.rumble(0.35);
    setTimeout(() => Sound.musicBox(b ? 'b' : 'a'), 2600); // 기차 소리가 멀어진 뒤 오르골 (A는 닫히게, B는 열린 채로)
    setTimeout(() => Sound.rumble(0), 2500);
    setTimeout(() => Sound.pad(false), 9000);
    await this.setContent(
      '<div class="e-last">' +
        '<p class="e-sound">덜컹, 덜컹…</p>' +
        '<p class="e-center small">' + esc(line) + '</p>' +
        '<p class="e-sub">' + esc(b ? ENDING.farewellB : ENDING.farewell) + '</p>' +
        (otherSeen ? '' : '<p class="e-more">' + esc(ENDING.otherEnding) + '</p>') +
        '<div class="actions center">' +
        '<button type="button" class="btn ghost" data-act="letter">' + esc(ENDING.letterButton) + '</button>' +
        '</div>' +
        '<div class="actions center">' +
        '<button type="button" class="btn ghost" data-act="wipe">일기장 지우고 내리기</button>' +
        '<button type="button" class="btn primary" data-act="title">처음 화면으로</button>' +
        '</div></div>'
    );
    this.box.querySelector('[data-act="letter"]').addEventListener('click', () => this.openLetter());
    this.box.querySelector('[data-act="title"]').addEventListener('click', () => location.reload());
    UI.confirmButton(this.box.querySelector('[data-act="wipe"]'), '한 번 더 누르면 지워져요', async () => {
      Diary.reset();
      await this.fadeOut();
      await this.setContent('<p class="e-center">안녕히 가세요.</p>');
      setTimeout(() => location.reload(), 2200);
    });
  },
};
