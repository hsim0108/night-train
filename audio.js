/* =========================================================
   밤기차 일기 — 소리 (audio.js)
   음원 파일 없이 브라우저가 직접 소리를 만들어요 (Web Audio API).
   레일 소리, 덜컹 소리, 안내 방송 '딩동', 종이 소리, 도장, 퍼즐 효과음, 새소리, 엔딩 화음.
   ========================================================= */

const Sound = {
  ctx: null,
  master: null,
  enabled: true,
  level: 0,
  rumbleGain: null,
  clackTimer: null,
  padNodes: null,
  white: null,
  brown: null,

  loadPref() {
    try {
      this.enabled = window.localStorage.getItem('nightTrainSound') !== 'off';
    } catch (e) {
      this.enabled = true;
    }
  },

  // 브라우저는 사용자가 클릭한 뒤에만 소리를 낼 수 있어서, '탑승하기'를 누를 때 호출해요
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.9 : 0;
    // 먹먹한 소리(muffle)용 low-pass. 평소엔 20kHz라 그대로 들려요
    this.lp = ctx.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = this.muffled ? 400 : 20000;
    this.master.connect(this.lp);
    this.lp.connect(ctx.destination);
    // 오르골은 이야기 바깥의 소리라 먹먹한 소리(muffle)를 거치지 않아요. 소리를 끄면 같이 꺼져요
    this.boxGain = ctx.createGain();
    this.boxGain.gain.value = this.enabled ? 0.9 : 0;
    this.boxGain.connect(ctx.destination);

    // 잡음 재료 (하얀 잡음, 낮게 깔리는 갈색 잡음)
    const len = Math.floor(ctx.sampleRate * 2);
    this.white = ctx.createBuffer(1, len, ctx.sampleRate);
    this.brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const w = this.white.getChannelData(0);
    const b = this.brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const r = Math.random() * 2 - 1;
      w[i] = r;
      last = (last + 0.02 * r) / 1.02;
      b[i] = last * 3.5;
    }

    // 레일 위를 달리는 낮은 소리
    const src = ctx.createBufferSource();
    src.buffer = this.brown;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 240;
    this.rumbleGain = ctx.createGain();
    this.rumbleGain.gain.value = 0;
    src.connect(lp);
    lp.connect(this.rumbleGain);
    this.rumbleGain.connect(this.master);
    src.start();

    // 덜컹, 덜컹
    this.clackTimer = setInterval(() => this.clack(), 1300);

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else this.ctx.resume();
    });

    if (this.level) this.rumble(this.level);
  },

  setEnabled(on) {
    this.enabled = on;
    try {
      window.localStorage.setItem('nightTrainSound', on ? 'on' : 'off');
    } catch (e) {
      /* 무시 */
    }
    if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.08);
    if (this.boxGain) this.boxGain.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.08);
  },

  // 0 = 멈춤, 0.1 = 역에 정차, 0.5 = 객차 안, 1 = 달리는 중
  rumble(level) {
    this.level = level;
    if (!this.ctx) return;
    this.rumbleGain.gain.setTargetAtTime(level * 0.55, this.ctx.currentTime, 0.9);
  },

  clack() {
    if (!this.ctx || this.level < 0.05 || document.hidden) return;
    const t = this.ctx.currentTime + 0.02;
    const v = 0.22 * this.level;
    this.noise(t, { type: 'bandpass', freq: 850, q: 1.4, dur: 0.07, vol: v });
    this.noise(t + 0.17, { type: 'bandpass', freq: 700, q: 1.4, dur: 0.08, vol: v * 0.85 });
  },

  noise(t, o) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.white;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.value = o.freq || 1000;
    if (o.q) f.Q.value = o.q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(o.vol, 0.0002), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + o.dur + 0.05);
  },

  tone(t, freq, dur, vol, type, endFreq, out) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out || this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  },

  // 안내 방송 '딩동'
  chime(soft) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.05;
    const v = soft ? 0.07 : 0.14;
    this.tone(t, 659.25, 1.8, v);
    this.tone(t, 1318.5, 0.9, v * 0.18);
    this.tone(t + 0.55, 523.25, 2.2, v);
    this.tone(t + 0.55, 1046.5, 1.0, v * 0.18);
  },

  paper() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    this.noise(t, { type: 'highpass', freq: 2200, dur: 0.12, vol: 0.12 });
    this.noise(t + 0.09, { type: 'highpass', freq: 3000, dur: 0.1, vol: 0.07 });
  },

  stamp() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    this.tone(t, 140, 0.22, 0.4, 'sine', 55);
    this.noise(t, { type: 'lowpass', freq: 500, dur: 0.1, vol: 0.35 });
  },

  // 퍼즐에서 하나 찾았을 때: 작은 종소리 하나
  found() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    this.tone(t, 1318.5, 0.55, 0.06);
    this.tone(t, 2637, 0.25, 0.012);
  },

  // 퍼즐을 다 풀었을 때: 높은 음 세 개가 차례로 울리는 작은 아르페지오
  success() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.05;
    [1046.5, 1318.5, 1568].forEach((f, i) => {
      this.tone(t + i * 0.13, f, 1.1, 0.085);
      this.tone(t + i * 0.13, f * 2, 0.4, 0.014);
    });
  },

  // 국물 마시는 소리: 짧게 한 모금 들이켜고 → 꿀꺽, 꿀꺽 (꿀꺽이 또렷하게 크게)
  slurp() {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + 0.03;
    // 컵에 입을 대고 짧게 한 모금 (작고 낮게)
    this.noise(t0, { type: 'bandpass', freq: 900, q: 2, dur: 0.16, vol: 0.07 });
    // 꿀꺽 두 번: 목으로 넘어가는 낮은 '꿀' + 둔탁한 울림 + 짧은 '꺽'
    [0.38, 0.92].forEach((d, i) => {
      const t = t0 + d;
      const v = i === 0 ? 0.5 : 0.42;
      this.tone(t, 300, 0.16, v, 'sine', 85);
      this.tone(t, 150, 0.2, v * 0.6, 'triangle', 60);
      this.noise(t, { type: 'lowpass', freq: 420, dur: 0.14, vol: v * 0.7 });
      this.noise(t + 0.07, { type: 'bandpass', freq: 1300, q: 4, dur: 0.05, vol: v * 0.35 });
    });
    // 다 마시고 작게 '하아'
    this.noise(t0 + 1.35, { type: 'bandpass', freq: 1100, q: 0.8, dur: 0.4, vol: 0.05 });
  },

  // 시계 '틱'
  tick() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    this.noise(t, { type: 'bandpass', freq: 3200, q: 6, dur: 0.035, vol: 0.18 });
    this.tone(t, 2400, 0.05, 0.03, 'square');
  },

  // 종이·엽서를 펼치거나 넘기는 소리 (paper보다 조금 길게 바스락)
  rustle() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    this.noise(t, { type: 'highpass', freq: 1800, dur: 0.16, vol: 0.1 });
    this.noise(t + 0.08, { type: 'bandpass', freq: 2600, q: 0.8, dur: 0.14, vol: 0.08 });
    this.noise(t + 0.18, { type: 'highpass', freq: 3200, dur: 0.1, vol: 0.05 });
  },

  // 고양이 가르랑: 낮은 잡음을 1초쯤 떨리게
  purr() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.02;
    const src = ctx.createBufferSource();
    src.buffer = this.brown;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const amp = ctx.createGain(); // 떨림 (초당 24번)
    amp.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 24;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth);
    depth.connect(amp.gain);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.5, t + 0.25);
    env.gain.linearRampToValueAtTime(0.0001, t + 1.4);
    src.connect(lp);
    lp.connect(amp);
    amp.connect(env);
    env.connect(this.master);
    src.start(t, Math.random());
    lfo.start(t);
    src.stop(t + 1.5);
    lfo.stop(t + 1.5);
  },

  // 수화기 신호음: 425Hz 은은한 연속음. stopTone()으로 꺼요
  toneNode: null,
  dialTone() {
    if (!this.ctx || this.toneNode) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.frequency.value = 425;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.08);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    this.toneNode = { o, g };
  },
  stopTone() {
    if (!this.toneNode || !this.ctx) return;
    const { o, g } = this.toneNode;
    this.toneNode = null;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0.0001, t, 0.04);
    o.stop(t + 0.3);
  },

  /* ---------- 시점 연출 (cinema.js) ---------- */
  // 물속처럼 먹먹하게(on) / 또렷하게. sec초 동안 400Hz ↔ 20kHz. 소리를 아직 못 켰어도 상태만 기억해요
  muffled: false,
  muffle(on, sec) {
    this.muffled = !!on;
    if (!this.ctx || !this.lp) return;
    const t = this.ctx.currentTime;
    this.lp.frequency.cancelScheduledValues(t);
    this.lp.frequency.setTargetAtTime(on ? 400 : 20000, t, Math.max(0.05, (sec || 1) / 3));
  },

  // 기차 문이 드르륵 열리고 닫히는 소리: 짧은 잡음 + 낮은 쿵
  doorSlide() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    this.noise(t, { type: 'bandpass', freq: 700, q: 0.8, dur: 0.5, vol: 0.12 });
    this.noise(t + 0.12, { type: 'bandpass', freq: 1100, q: 1.2, dur: 0.32, vol: 0.06 });
    this.tone(t + 0.5, 90, 0.26, 0.22, 'sine', 48);
  },

  // 발소리 한 번 (낮고 짧은 톡)
  step() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    this.tone(t, 120, 0.1, 0.16, 'sine', 70);
    this.noise(t, { type: 'lowpass', freq: 600, dur: 0.06, vol: 0.12 });
  },

  // 표 끊는 '찰칵' (높고 짧은 딸깍 두 번)
  punch() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    this.noise(t, { type: 'bandpass', freq: 4200, q: 6, dur: 0.03, vol: 0.2 });
    this.tone(t, 2800, 0.035, 0.05, 'square');
    this.noise(t + 0.08, { type: 'bandpass', freq: 3600, q: 6, dur: 0.035, vol: 0.18 });
  },

  // 진동 (지원하는 휴대폰만, '움직임 줄이기' 환경에서는 쓰지 않아요). 소리는 아니지만 느낌을 주는 장치라 여기에 둬요
  buzz(pattern) {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      // 화면을 한 번도 누르지 않았으면 브라우저가 막아요 (콘솔에 경고가 남지 않게 미리 건너뛰어요)
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {
      /* 무시 */
    }
  },

  // 새벽 새소리
  birds() {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + 0.3;
    const pattern = [
      [0, 3200, 4200], [0.12, 3400, 4500],
      [0.9, 2800, 3900], [1.02, 3000, 4100], [1.14, 3300, 4400],
      [2.6, 3600, 4700], [2.74, 3400, 4300],
    ];
    pattern.forEach(([dt, a, b]) => this.tone(t0 + dt, a, 0.09, 0.035, 'sine', b));
  },

  // 오르골 (아주 작게, 8음). 'a': 으뜸음(파)으로 끝나 닫히는 느낌, 'b': 끝음이 솔에 머물러 열린 느낌(다음 손님을 기다림),
  // 'title': 같은 첫 마디로 시작해 딸림음(도)에서 멈춰요. 소리를 끈 상태면 울리지 않아요
  musicBox(kind) {
    if (!this.ctx || !this.enabled) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const out = this.boxGain || this.master;
    const F5 = 698.46, G5 = 783.99, A5 = 880, C6 = 1046.5, D6 = 1174.66, E6 = 1318.51, F6 = 1396.91;
    const tunes = {
      title: [A5, C6, F6, E6, D6, C6, D6, C6],
      a: [A5, C6, F6, E6, D6, C6, G5, F5],
      b: [A5, C6, F6, E6, D6, C6, A5, G5],
    };
    const notes = tunes[kind] || tunes.title;
    const t0 = this.ctx.currentTime + 0.15;
    let t = t0;
    notes.forEach((f, i) => {
      const last = i === notes.length - 1;
      // 오르골 소리: 맑은 사인 + 아주 옅은 배음, 길게 잦아들어요. 박자는 살짝 흔들리게
      this.tone(t, f, last ? 3.2 : 1.6, 0.032, 'sine', 0, out);
      this.tone(t, f * 2, last ? 1.2 : 0.6, 0.006, 'sine', 0, out);
      this.tone(t, f * 3.01, 0.25, 0.0025, 'sine', 0, out);
      t += (i === 3 ? 0.62 : 0.4) + (i % 2 ? 0.03 : 0);
    });
  },

  // 엔딩에 깔리는 잔잔한 화음
  pad(on) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    if (on) {
      if (this.padNodes) return;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 4);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      lp.connect(g);
      g.connect(this.master);
      const oscs = [174.61, 220.0, 261.63, 329.63].map((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        o.detune.value = i % 2 ? 4 : -4;
        const og = ctx.createGain();
        og.gain.value = 0.25;
        o.connect(og);
        og.connect(lp);
        o.start();
        return o;
      });
      this.padNodes = { g, oscs };
    } else if (this.padNodes) {
      const { g, oscs } = this.padNodes;
      this.padNodes = null;
      g.gain.setTargetAtTime(0.0001, t, 1.2);
      oscs.forEach((o) => o.stop(t + 6));
    }
  },
};
