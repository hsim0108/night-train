/* =========================================================
   밤기차 일기 — 그림 (art.js)
   몽롱한 수채화 동화책 느낌의 그림을 전부 SVG로 그려요. 그림 파일이 따로 없어요.
   수채화 번짐은 index.html의 필터(#wc, #wc-fine, #wc-soft, #wc-paper)가 만들어요.
   - 인물: 차장, 역무원, 포장마차 주인, 우체부, 할머니 (얼굴 있음)
   - 객차 안: 나무 벽, 커튼, 등불, 선반, 창밖 풍경
   - 역마다의 소품, 타이틀 그림, 엔딩 그림, 종이 질감
   ========================================================= */
(function () {
  'use strict';

  const SKIN = '#f2d6c1';
  const SKIN_SH = '#ddb29c';
  const INK = '#3d2f3a';
  const LINE = 'rgba(80, 56, 64, .32)';

  // 그림 안에 글(story.js의 글)을 넣을 때 쓰는 안전한 글자 바꾸기와 줄 나누기
  const escT = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wrapKo = (s, n) => {
    const out = [];
    let cur = '';
    String(s || '')
      .split(' ')
      .forEach((w) => {
        const t = cur ? cur + ' ' + w : w;
        if (t.length > n && cur) {
          out.push(cur);
          cur = w;
        } else cur = t;
      });
    if (cur) out.push(cur);
    return out;
  };

  const svg = (vb, body, cls, attrs) =>
    '<svg viewBox="' + vb + '" class="art ' + (cls || '') + '" aria-hidden="true" focusable="false"' + (attrs || '') + '>' + body + '</svg>';

  // 연필 선이 살짝 비치는 붓 자국 (팔, 빗자루 자루 같은 것)
  const limb = (d, color, w) =>
    '<path d="' + d + '" fill="none" stroke="' + LINE + '" stroke-width="' + (w + 1.4) + '" stroke-linecap="round"/>' +
    '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"/>';
  // 한 겹 더 칠한 그림자
  const shade = (d, o) => '<path d="' + d + '" fill="#2a1a3a" opacity="' + (o || 0.14) + '" stroke="none"/>';
  // 빛이 닿는 쪽에 한 겹 얹는 밝은 물감
  const light = (d, o) => '<path d="' + d + '" fill="#fff3dc" opacity="' + (o || 0.16) + '" stroke="none"/>';
  // 옷 주름
  const fold = (d, o) => '<path d="' + d + '" fill="none" stroke="#2a1a3a" stroke-width=".9" opacity="' + (o || 0.2) + '"/>';
  // 모자 챙 아래 이마에 지는 그림자
  const brim = (o) => shade('M37.4 31.4 Q50 36 62.6 31.4 L62 35.4 Q50 39.6 38 35.4 Z', o || 0.12);
  const handAt = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="3.3" ry="4.2" fill="' + SKIN + '"/>';

  /* ---------- 얼굴 (머리 가운데 50, 34) ---------- */
  // eyes: open(뜬 눈, 깜빡임) / closed(웃으며 감은 눈) / smile(눈웃음 ^^) / none(눈은 따로 그림)
  function face(o) {
    const opt = o || {};
    const my = 44.6 + (opt.mouthY || 0);
    let s =
      '<ellipse cx="41.8" cy="40.6" rx="4.4" ry="2.9" fill="url(#g-blush)" stroke="none"/>' +
      '<ellipse cx="58.2" cy="40.6" rx="4.4" ry="2.9" fill="url(#g-blush)" stroke="none"/>';
    if (opt.eyes === 'closed') {
      s += '<g class="eyes" fill="none" stroke="' + INK + '" stroke-width="1"><path d="M41 35 Q43.6 37 46.2 35"/><path d="M53.8 35 Q56.4 37 59 35"/></g>';
    } else if (opt.eyes === 'smile') {
      // 눈웃음 (^^): 위로 볼록한 눈
      s += '<g class="eyes" fill="none" stroke="' + INK + '" stroke-width="1.25" stroke-linecap="round"><path d="M41.4 36.4 Q43.6 33.6 45.8 36.4"/><path d="M54.2 36.4 Q56.4 33.6 58.6 36.4"/></g>';
    } else if (opt.eyes !== 'none') {
      s +=
        '<g class="eyes blink">' +
        '<path d="M41 35.2 Q43.6 33.4 46.2 35.2" fill="none" stroke="' + INK + '" stroke-width="1.05"/>' +
        '<path d="M53.8 35.2 Q56.4 33.4 59 35.2" fill="none" stroke="' + INK + '" stroke-width="1.05"/>' +
        '<ellipse cx="43.6" cy="36" rx="1.2" ry="1.4" fill="' + INK + '" stroke="none"/>' +
        '<ellipse cx="56.4" cy="36" rx="1.2" ry="1.4" fill="' + INK + '" stroke="none"/></g>';
    }
    s += '<g fill="none" stroke="' + (opt.brow || '#6a5048') + '" stroke-width=".9" opacity=".7"><path d="M40.6 31.3 Q43.4 30 46.4 30.9"/><path d="M53.6 30.9 Q56.6 30 59.4 31.3"/></g>';
    s += '<path d="M50.4 36.8 Q51.8 40.2 49.6 41.2" fill="none" stroke="#b5826e" stroke-width=".9"/>';
    if (!opt.laugh) s += '<path class="m-c" d="M47.6 ' + my + ' Q50 ' + (my + 1.3) + ' 52.4 ' + my + '" fill="none" stroke="#9a5552" stroke-width="1"/>';
    s += '<path class="m-o' + (opt.laugh ? ' laugh' : '') + '" d="M47.6 ' + (my - 0.3) + ' Q50 ' + (my + 3.6) + ' 52.4 ' + (my - 0.3) + ' Z" fill="#a4564f" stroke="none"/>';
    return s;
  }

  const head = () =>
    '<path d="M45.6 44 V54 H54.4 V44 Z" fill="' + SKIN_SH + '"/>' +
    shade('M45.6 47.6 H54.4 V52 Q50 53.4 45.6 52 Z', 0.16) +
    '<ellipse cx="37.2" cy="35.5" rx="2.2" ry="3.4" fill="' + SKIN + '"/><ellipse cx="62.8" cy="35.5" rx="2.2" ry="3.4" fill="' + SKIN + '"/>' +
    shade('M62.2 33 Q63.8 35.5 62.2 38 Z', 0.18) +
    '<ellipse cx="50" cy="34" rx="13" ry="15" fill="' + SKIN + '"/>' +
    shade('M56 20.5 Q63.6 27 62.6 37 Q61.4 45 52 49 Q59 42 59 33 Q59 25 56 20.5 Z', 0.11) +
    light('M39.6 27 Q43 21.4 49.4 20.4 Q43.4 24 41.4 33 Z', 0.3) +
    light('M40.6 38.6 Q42 41.6 45 42.4 Q41.6 42.4 40.6 38.6 Z', 0.25);

  /* ---------- 몸 (0 0 100 240 안에 서 있는 모습) ---------- */
  const legs = (pants, shoes) =>
    '<path d="M40.6 148 L41.2 226 H48.2 L48.8 148 Z" fill="' + pants + '"/><path d="M51.2 148 L51.8 226 H58.8 L59.4 148 Z" fill="' + pants + '"/>' +
    '<path d="M37.6 226.5 Q37.6 233 44 233 H48.6 V226 Z" fill="' + shoes + '"/><path d="M51.4 226 V233 H56 Q62.4 233 62.4 226.5 Z" fill="' + shoes + '"/>';
  const torso = (c, len) => {
    const y = len || 156;
    const xr = y > 160 ? 70.5 : 69;
    const xl = y > 160 ? 29.5 : 31;
    return (
      '<path d="M35 60 Q36 53.5 44 52.5 H56 Q64 53.5 65 60 L' + xr + ' ' + y + ' Q50 ' + (y + 5) + ' ' + xl + ' ' + y + ' Z" fill="' + c + '"/>' +
      shade('M57 53 Q64 54 65 60 L' + xr + ' ' + y + ' Q63 ' + (y + 2.6) + ' 58 ' + (y + 2.6) + ' Q61 110 57 53 Z', 0.13) +
      light('M36.4 61 Q37.4 55.4 43.4 53.6 Q40 95 37.4 ' + (y - 6) + ' L' + (xl + 1.4) + ' ' + (y - 2) + ' Z', 0.13) +
      fold('M41.4 ' + (y - 34) + ' Q42.6 ' + (y - 16) + ' 40.4 ' + (y + 1)) +
      fold('M58.6 ' + (y - 40) + ' Q60 ' + (y - 18) + ' 61.6 ' + (y + 1)) +
      fold('M44 74 Q50 77 56 74', 0.14)
    );
  };
  const armL = (c) => '<path d="M36 57 Q30 60 29.5 74 L28 119 Q28.5 123.5 32 123.5 Q34.6 123 35 119 L37.6 80 Z" fill="' + c + '"/>';
  const armR = (c) =>
    '<path d="M64 57 Q70 60 70.5 74 L72 119 Q71.5 123.5 68 123.5 Q65.4 123 65 119 L62.4 80 Z" fill="' + c + '"/>' +
    shade('M66 62 Q70 66 70.5 74 L72 119 Q71.5 123.5 68 123.5 Q69 100 66 62 Z', 0.12);

  /* ---------- 인물 ---------- */
  const CHARS = {
    // 차장: 긴 남색 외투, 금단추, 모자, 작은 안경, 은빛 콧수염, 손에 등불
    // o (시점 연출용, 없으면 늘 보던 모습): cap(false면 맨머리), under(모자 밑에 맨머리를 깔아 둠 → 모자만 들어 올릴 수 있게),
    //   capHands(두 손으로 모자 챙을 잡음, v5부터 안 씀), tips(챙 양 끝에 손끝만: 팔은 화면 밖), wave(오른손을 들어 흔듦), lantern(false면 등불 없음),
    //   offer(오른손을 앞으로 내밂), eyes('open' | 'closed'), laugh, blush(볼이 더 붉게)
    conductor(o) {
      const p = o || {};
      const C = '#34497e';
      const D = '#25355f';
      const G = '#d6b05e';
      const cap = p.cap !== false;
      const lantern = p.lantern !== false && !p.wave && !p.offer;
      // 모자 벗은 머리: 모자에 눌려 납작한 머리 + 둥글게 살짝 들뜬 머리 뭉치 셋 (뿔처럼 뾰족하지 않게)
      const bare =
        '<path d="M36 31 Q35.4 19.4 50 18.6 Q64.6 19.4 64 31 Q61.4 25.6 55.6 26.4 Q50 24.6 44.4 26.4 Q38.6 25.6 36 31 Z" fill="#9a8c86"/>' +
        '<path d="M50.4 19.6 Q52.6 16.4 56.2 17.2 Q58.8 18 58.4 20.4 Q54.8 19.2 50.4 19.6 Z" fill="#a8998f"/>' +
        '<path d="M41.8 21.4 Q42.2 18.2 45.4 18.2 Q47.6 18.4 47.4 20 Q44.6 19.8 41.8 21.4 Z" fill="#a8998f"/>' +
        '<path d="M60.6 23.2 Q63 21.6 64.4 23.6 Q63 23.8 61.8 25 Z" fill="#a8998f"/>' +
        light('M40 24.4 Q44 20.6 50 20.2 Q45 22.2 42 25.2 Z', 0.25) +
        '<path d="M37 27.6 Q50 24.4 63 27.6" stroke="#7a6c66" stroke-width=".7" fill="none" opacity=".35"/>';
      const capArt =
        '<path d="M35.6 27 Q35 13 50 12 Q65 13 64.4 27 Z" fill="' + C + '"/>' +
        '<rect x="35.4" y="23.4" width="29.2" height="5" rx="1.6" fill="' + D + '"/>' +
        '<path d="M36.4 25.9 H63.6" fill="none" stroke="' + G + '" stroke-width=".8"/>' +
        '<path d="M35.4 28.4 Q50 33 64.6 28.4 Q63 31.6 50 32.6 Q37 31.6 35.4 28.4 Z" fill="#1c2440"/>' +
        '<circle cx="50" cy="18.6" r="2.4" fill="' + G + '" stroke="none"/>' +
        light('M38 25 Q40 15.6 50 13.6 Q42 18 40.6 25 Z', 0.22);
      const capHands = p.capHands
        ? limb('M30 84 Q22 54 33 30', C, 7) + limb('M70 84 Q78 54 67 30', C, 7) + handAt(34.4, 27.4) + handAt(65.6, 27.4)
        : '';
      let right;
      if (p.wave) {
        right = '<g class="wave-arm">' + limb('M64 58 Q78 50 80 36 Q82 26 84 20', C, 7) + handAt(84.6, 17.4) + '</g>';
      } else if (p.offer) {
        right = limb('M64 58 Q74 74 72 92 Q70 104 66 110', C, 7) + handAt(64, 112);
      } else {
        right =
          '<path d="M64 57 Q70 60 70.5 74 L71.5 118 Q71 122.5 67.5 122.5 Q65 122 64.6 118 L62.4 80 Z" fill="' + C + '"/>' +
          (lantern
            ? '<path d="M65.6 129 Q69 123.6 72.4 129" fill="none" stroke="#5a4036" stroke-width=".9"/>' +
              '<path d="M63.6 130 H74.4 L72.6 133.4 H65.4 Z" fill="#6a4a3a"/>' +
              '<rect x="65.2" y="133.4" width="7.6" height="11.6" rx="1.4" fill="#fbe2a4"/>' +
              '<ellipse cx="69" cy="139.6" rx="1.7" ry="2.7" fill="#f0a048" stroke="none"/>' +
              '<rect x="64.4" y="145" width="9.2" height="2.4" rx=".8" fill="#6a4a3a"/>'
            : '') +
          handAt(69, 125);
      }
      return (
        (lantern ? '<circle cx="69" cy="140" r="28" fill="url(#g-glow)" stroke="none"/>' : '') +
        legs('#28304f', '#4a3a36') +
        torso(C, 178) +
        '<path d="M50 62 V181" fill="none" stroke="' + D + '" stroke-width="1"/>' +
        '<path d="M45.5 52.5 L50 62 L54.5 52.5 Z" fill="#f2eadb"/>' +
        '<path d="M48.7 55 H51.3 L51 62 L50 63.6 L49 62 Z" fill="#a24a4a" stroke="none"/>' +
        [72, 84, 96, 108].map((y) => '<circle cx="45.6" cy="' + y + '" r="1.25" fill="' + G + '" stroke="none"/><circle cx="54.4" cy="' + y + '" r="1.25" fill="' + G + '" stroke="none"/>').join('') +
        '<path d="M37 120 H45 M55 120 H63" fill="none" stroke="' + D + '" stroke-width="1"/>' +
        '<path d="M36.5 55 L44 53.5 L44 56.5 L37 58 Z M63.5 55 L56 53.5 L56 56.5 L63 58 Z" fill="' + G + '" stroke="none" opacity=".85"/>' +
        armL(C) + handAt(31.5, 126.5) +
        right +
        head() +
        '<path d="M37 28 Q35.6 38 38.6 44 L40.2 30 Z" fill="#9a8c86"/><path d="M63 28 Q64.4 38 61.4 44 L59.8 30 Z" fill="#9a8c86"/>' +
        (!cap || p.under ? bare : '') +
        (cap ? '<g class="cn-cap">' + capArt + capHands + (p.tips ? '<ellipse cx="36" cy="31" rx="2.3" ry="1.7" fill="' + SKIN + '" stroke="none"/><ellipse cx="64" cy="31" rx="2.3" ry="1.7" fill="' + SKIN + '" stroke="none"/>' : '') + '</g>' + (p.under ? '' : brim()) : '') +
        face({ mouthY: 0.8, eyes: p.eyes, laugh: p.laugh }) +
        (p.blush ? '<ellipse cx="41.8" cy="41" rx="5" ry="3.2" fill="url(#g-blush)" stroke="none"/><ellipse cx="58.2" cy="41" rx="5" ry="3.2" fill="url(#g-blush)" stroke="none"/>' : '') +
        '<path d="M45.4 42.8 Q48 41.2 50 42.6 Q52 41.2 54.6 42.8 Q52 44 50 43.4 Q48 44 45.4 42.8 Z" fill="#a39690" stroke="none"/>' +
        '<path d="M28.6 114.6 L35.2 115 M64.8 114.6 L71.4 115" fill="none" stroke="' + G + '" stroke-width="1.2" opacity=".8"/>' +
        '<path d="M45.6 99 Q50 103.6 54.4 99" fill="none" stroke="' + G + '" stroke-width=".7"/>' +
        '<g fill="#ffffff" fill-opacity=".14" stroke="#a98648" stroke-width=".7"><circle cx="43.6" cy="35.6" r="3.7"/><circle cx="56.4" cy="35.6" r="3.7"/></g>' +
        '<path d="M47.3 35 Q50 33.8 52.7 35" fill="none" stroke="#a98648" stroke-width=".7"/>'
      );
    },

    // 역무원: 쑥빛 작업복, 납작 모자, 긴 빗자루. o.wave: 빗자루를 번쩍 들어 흔듦 (역을 떠날 때)
    sweeper(o) {
      const C = '#7d9886';
      const D = '#5d7566';
      const arms =
        o && o.wave
          ? limb('M36.5 57 Q30 70 31 92', C, 7) + handAt(31.4, 95) +
            '<g class="wave-hand">' + limb('M63.5 57 Q74 50 77 34', C, 7) +
            '<path d="M70 80 L86 -24" fill="none" stroke="#a7805a" stroke-width="2.6"/>' +
            '<g transform="rotate(9 87 -30)"><path d="M78 -26 Q87 -30 96 -26 L100 -48 Q87 -52 74 -48 Z" fill="#d7b46c"/>' +
            '<path d="M80 -29 L78 -46 M87 -30 L87 -50 M94 -29 L96 -46" fill="none" stroke="#b08e48" stroke-width=".8"/>' +
            '<path d="M78.4 -26.6 Q87 -30.4 95.6 -26.6" fill="none" stroke="#8a5a3a" stroke-width="1.6"/></g>' +
            handAt(77.4, 31) + '</g>'
          : '<g class="sweep">' +
            limb('M36.5 57 Q29 64 30.5 86 Q38 112 54.6 126', C, 7) +
            limb('M63.5 57 Q71 66 70.4 82 Q69.6 92 66.8 98.4', C, 7) +
            '<path d="M81 63 L21.5 216" fill="none" stroke="#a7805a" stroke-width="2.6"/>' +
            '<path d="M13 208 Q21 203.4 29.6 209.6 L33.6 232 Q19 236 5 229.6 Z" fill="#d7b46c"/>' +
            '<path d="M14.4 210 Q21.4 205.6 28.6 211.6" fill="none" stroke="#8a5a3a" stroke-width="1.6"/>' +
            '<path d="M17 214 L11 229 M22 214 L19.4 232 M27 215 L28.4 232" fill="none" stroke="#b08e48" stroke-width=".8"/>' +
            handAt(66.6, 99.6) + handAt(55, 127.4) +
            '</g>';
      return (
        legs('#4d5a52', '#4a3a36') +
        torso(C) +
        '<path d="M45.5 52.5 L50 61 L54.5 52.5 Z" fill="#efe6d2"/>' +
        '<rect x="53" y="70" width="8" height="5" rx="1" fill="#f6f0e2" stroke="none"/>' +
        '<path d="M38 100 H46 V108 H38 Z" fill="none" stroke="' + D + '" stroke-width=".9"/>' +
        arms +
        head() +
        '<path d="M37.4 27 Q35.6 36 38.6 41 L40 28.6 Z" fill="#5a4034"/><path d="M62.6 27 Q64.4 36 61.4 41 L60 28.6 Z" fill="#5a4034"/>' +
        '<path d="M36.6 26 Q37 14.6 50 14.2 Q63 14.6 63.4 26 Z" fill="#55705f"/>' +
        '<path d="M34 26.4 Q50 22.8 66 26.4 Q66 30.2 50 29.4 Q34 30.2 34 26.4 Z" fill="#46604f"/>' +
        light('M38.6 24 Q41 16.4 50 15.6 Q43 19 41.6 24 Z', 0.2) +
        brim(0.1) +
        '<rect x="56" y="128" width="7" height="6" rx="1" fill="#6f8a78" stroke="none" opacity=".8"/>' +
        face({})
      );
    },

    // 포장마차 주인: 머리띠 수건, 걷어 올린 소매, 앞치마, 국자. o.wave: 국자를 들어 흔듦, 김이 따라 흔들림
    owner(o) {
      const C = '#d39f52';
      const right =
        o && o.wave
          ? '<g class="wave-hand">' +
            '<path d="M63 57 Q70 54 74 48 L79 52 Q73 60 66 63 Z" fill="' + C + '"/>' +
            limb('M76 50 Q82 42 84 34', SKIN, 5.4) +
            '<path d="M84 34 L101 24" fill="none" stroke="#b08a62" stroke-width="1.8"/>' +
            '<path d="M98 25 Q104 34 110 24 Z" fill="#bfc3cb"/>' +
            handAt(84.4, 32) +
            '<g fill="none" stroke="#ffffff" stroke-width="1.1" opacity=".6"><path d="M102 20 q-2.4 -3 0 -6 q2.4 -3 0 -6"/><path d="M107 19 q-2.4 -3 0 -6"/></g>' +
            '</g>'
          : '<path d="M64 57 Q70 60 71 70 L72 80 H64.6 L62.6 68 Z" fill="' + C + '"/>' +
            limb('M68.4 79 Q71.6 90 66 98', SKIN, 5.4) +
            '<path d="M62 90 L75.6 130" fill="none" stroke="#b08a62" stroke-width="1.8"/>' +
            '<path d="M70 129 Q76 137 82 129 Z" fill="#bfc3cb"/>' +
            handAt(65.6, 98.4);
      return (
        (o && o.inStall ? '' : legs('#5a4a44', '#3d2b2b')) +
        torso(C) +
        '<path d="M42 54 L43.6 70 M58 54 L56.4 70" fill="none" stroke="#e9e0cf" stroke-width="1.6"/>' +
        '<path d="M40.6 70 H59.4 L63 158 Q50 161.4 37 158 Z" fill="#f2ebdd"/>' +
        '<path d="M45 98 H55 V106 Q50 108 45 106 Z" fill="#e6dccb" stroke-width=".8"/>' +
        '<path d="M36 57 Q30 60 29.4 72 L29 82 H36.6 L37.6 70 Z" fill="' + C + '"/>' +
        limb('M32.8 80 Q31 92 34 103', SKIN, 5.4) + handAt(34.6, 105) +
        right +
        head() +
        '<path d="M36.6 29 Q35 15 50 14 Q65 15 63.4 29 Q61 21.4 50 21 Q39 21.4 36.6 29 Z" fill="#2e2a30"/>' +
        '<path d="M42 18 Q46 15.6 52 15.6" fill="none" stroke="#6a6070" stroke-width="1" opacity=".6"/>' +
        '<path d="M36 25.4 Q50 20.6 64 25.4 L64 29.6 Q50 24.8 36 29.6 Z" fill="#f4efe6"/>' +
        '<path d="M36 27.5 Q50 22.7 64 27.5" fill="none" stroke="#6a8cbc" stroke-width=".9"/>' +
        '<path d="M63.4 26 L70.4 22 L69.4 28.6 Z" fill="#f4efe6"/><path d="M63.4 28 L71.6 31.6 L67 33.6 Z" fill="#f4efe6"/>' +
        '<path d="M39 41 Q42 48.6 50 49.6 Q58 48.6 61 41 Q58 47 50 47.6 Q42 47 39 41 Z" fill="#5a4a4a" opacity=".16" stroke="none"/>' +
        face({ eyes: 'closed' })
      );
    },

    // 우체부: 청록 제복, 빨간 띠 모자, 콧수염, 가죽 가방, 손에 편지. o.wave: 모자를 벗어 흔듦
    mailman(o) {
      const C = '#4a8178';
      const D = '#386860';
      const wave = !!(o && o.wave);
      const capArt =
        '<path d="M35.6 27 Q35 13.6 50 12.6 Q65 13.6 64.4 27 Z" fill="' + C + '"/>' +
        '<rect x="35.4" y="23" width="29.2" height="4.6" rx="1.6" fill="#b4504a"/>' +
        '<path d="M35.4 28.2 Q50 32.6 64.6 28.2 Q63 31.4 50 32.4 Q37 31.4 35.4 28.2 Z" fill="' + D + '"/>' +
        '<rect x="47" y="16.4" width="6" height="4.2" rx=".5" fill="#f6f0e2" stroke="none"/>' +
        light('M38 25 Q40 16 50 14 Q42 18.6 40.6 25 Z', 0.2) +
        brim();
      const right = wave
        ? '<g class="wave-hand">' + limb('M63.5 57 Q76 50 80 34', C, 7) +
          '<g transform="translate(86 20) rotate(20)"><path d="M-12 6 Q-12 -6 0 -7 Q12 -6 12 6 Z" fill="' + C + '"/><rect x="-12.2" y="2.6" width="24.4" height="3.6" rx="1.2" fill="#b4504a"/><path d="M-13 7 Q0 11 13 7 Q11 9.6 0 10.4 Q-11 9.6 -13 7 Z" fill="' + D + '"/></g>' +
          handAt(80.6, 31) + '</g>'
        : armR(C) + handAt(68.5, 126.5);
      return (
        legs('#2f4744', '#3d2b2b') +
        torso(C) +
        '<path d="M45.5 52.5 L50 61 L54.5 52.5 Z" fill="#f2eadb"/>' +
        [74, 88, 102].map((y) => '<circle cx="50" cy="' + y + '" r="1.2" fill="#d6b05e" stroke="none"/>').join('') +
        '<path d="M62.4 55 L35 118" fill="none" stroke="#7a4e2c" stroke-width="2.8"/>' +
        '<rect x="24" y="108.6" width="9" height="6" rx=".6" fill="#f6f0e2" stroke="none" transform="rotate(-8 28 111)"/>' +
        '<rect x="21" y="112" width="21" height="18" rx="2.6" fill="#a26c40"/>' +
        '<path d="M21 115.6 Q31.5 123 42 115.6 V114.6 Q42 112 39.4 112 H23.6 Q21 112 21 114.6 Z" fill="#8a5a32"/>' +
        right +
        '<path d="M36 57 Q30 60 29.4 72 L29.6 84 H36.4 L37.6 70 Z" fill="' + C + '"/>' +
        limb('M32.6 82 Q34 92 41 91', C, 6.6) +
        '<g transform="rotate(-14 41 86)"><rect x="34" y="80" width="15" height="10" rx=".8" fill="#fbf6ea"/><path d="M34 80.4 L41.5 85.6 L49 80.4" fill="none" stroke="#b8a48c" stroke-width=".7"/><circle cx="41.5" cy="85.8" r="1.4" fill="#c4544a" stroke="none"/></g>' +
        handAt(42, 90.6) +
        head() +
        '<path d="M37 28 Q35.6 37 38.6 43 L40.2 29.6 Z" fill="#6d4a36"/><path d="M63 28 Q64.4 37 61.4 43 L59.8 29.6 Z" fill="#6d4a36"/>' +
        (wave ? '<path d="M36.6 31 Q35 16 50 15.4 Q65 16 63.4 31 Q60 22.6 54 24 Q50 20.6 46 24 Q40 22.6 36.6 31 Z" fill="#6d4a36"/>' : capArt) +
        face({ mouthY: 0.8, laugh: wave }) +
        '<path d="M45 42.8 Q47.8 40.8 50 42.4 Q52.2 40.8 55 42.8 Q52.2 44.4 50 43.6 Q47.8 44.4 45 42.8 Z" fill="#6d4a36" stroke="none"/>'
      );
    },

    // 할머니: 은빛 쪽머리와 비녀, 숄, 두 손에 찻잔 (앉은 모습). o.wave: 찻잔은 한 손에, 다른 손을 천천히 흔듦
    granny(o) {
      const C = '#8f7aa8';
      const wave = !!(o && o.wave);
      return (
        // 앉은 다리: 무릎은 앞으로 나와 짧아 보이고, 치마 끝 아래로 종아리와 신발
        '<rect x="40" y="166" width="7" height="24" rx="2.4" fill="#e6d8cc"/><rect x="53" y="166" width="7" height="24" rx="2.4" fill="#e6d8cc"/>' +
        '<path d="M36.6 190 Q36.6 196 43 196 H47.6 V190 Z" fill="#7a4a4a"/><path d="M52.4 190 V196 H57 Q63.4 196 63.4 190 Z" fill="#7a4a4a"/>' +
        '<path d="M35 60 Q36 53.5 44 52.5 H56 Q64 53.5 65 60 L67 128 H33 Z" fill="' + C + '"/>' +
        shade('M57 53 Q64 54 65 60 L67 128 H59 Q61 90 57 53 Z', 0.13) +
        light('M36.4 61 Q37.4 55.4 43.4 53.6 Q40 90 38 126 H34 Z', 0.13) +
        '<path d="M24 147 Q50 152 76 147 L74.4 171 Q50 175 25.6 171 Z" fill="#65618a"/>' +
        fold('M37 153 Q36 162 35 171') + fold('M50 153 V173') + fold('M63 153 Q64 162 65 171') +
        '<path d="M25 124 Q50 117 75 124 Q81 134 78 147 Q50 153 22 147 Q19 134 25 124 Z" fill="#6e6a8f"/>' +
        '<ellipse cx="38" cy="147" rx="13" ry="6.4" fill="#6e6a8f"/><ellipse cx="62" cy="147" rx="13" ry="6.4" fill="#6e6a8f"/>' +
        shade('M60 122 Q70 122 75 124 Q81 134 78 147 Q72 152 64 152 Q70 138 60 122 Z', 0.12) +
        light('M27 126 Q50 119.6 73 126 Q50 124 27 130 Z', 0.2) +
        '<path d="M34.4 59 Q50 82 65.6 59 Q66 53 59 52.6 Q50 64 41 52.6 Q34 53 34.4 59 Z" fill="#d99aa4"/>' +
        '<path d="M43 70 l-1.2 4 M47 73 l-.6 4 M53 73 l.6 4 M57 70 l1.2 4" fill="none" stroke="#c07e8a" stroke-width=".8"/>' +
        limb('M36.4 59 Q29.6 82 33 104 Q37 120 44.6 127', C, 7) +
        (wave ? '' : limb('M63.6 59 Q70.4 82 67 104 Q63 120 55.4 127', C, 7)) +
        '<path d="M44.4 119 H55.6 Q55.6 129.4 50 129.4 Q44.4 129.4 44.4 119 Z" fill="#f9f5ec"/>' +
        '<path d="M44.6 121.6 Q50 123.4 55.4 121.6" fill="none" stroke="#86afcf" stroke-width="1"/>' +
        '<path d="M48 115.6 q-2 -3 0 -6 M52 115.6 q-2 -3 0 -6" fill="none" stroke="#ffffff" stroke-width=".9" opacity=".5"/>' +
        handAt(44.6, 127.4) +
        (wave ? '<g class="wave-hand">' + limb('M63.6 59 Q74 52 77 38', C, 7) + handAt(77.6, 34.6) + '</g>' : handAt(55.4, 127.4)) +
        '<circle cx="50" cy="14" r="6.6" fill="#d6d0db"/>' +
        head() +
        '<path d="M36.6 36 Q35 18.6 50 18.4 Q65 18.6 63.4 36 Q61 25 54 24.2 Q50 27.2 46 24.2 Q39 25 36.6 36 Z" fill="#dcd7e0"/>' +
        '<path d="M50 19 Q49 22.6 50 26" fill="none" stroke="#bdb5c6" stroke-width=".8"/>' +
        '<path d="M40.4 10.4 L60.4 16.6" fill="none" stroke="#a4703c" stroke-width="1.3"/><circle cx="60.4" cy="16.6" r="1.6" fill="#d06f7c" stroke="none"/>' +
        face({ eyes: 'closed' }) +
        '<path d="M38.4 34.4 L36.8 33.6 M38.4 36.6 L36.8 37.2 M61.6 34.4 L63.2 33.6 M61.6 36.6 L63.2 37.2" fill="none" stroke="#b5826e" stroke-width=".6"/>' +
        '<g fill="#ffffff" fill-opacity=".12" stroke="#a98648" stroke-width=".7"><circle cx="43.6" cy="35.8" r="3.8"/><circle cx="56.4" cy="35.8" r="3.8"/></g>' +
        '<path d="M47.4 35.2 Q50 34 52.6 35.2" fill="none" stroke="#a98648" stroke-width=".7"/>'
      );
    },

    // 손님 (엔딩 B 마지막, 3호차 창가에서 잠든 사람): 다른 인물과 같은 몸·얼굴 비율. 나이·성별이 드러나지 않는 차림
    // (수수한 초록 스웨터, 짧고 둥근 머리). 무릎 위에 빈 일기장, 두 손에 승차권. 머리를 왼쪽(창) 쪽으로 기울여 기대요.
    // 눈: .sl-closed(감음) / .sl-peek(살짝) / .sl-open(뜸) — CSS로 바꿔요
    passenger() {
      const C = '#6f8c7a';
      const P = '#46506a';
      const eyes =
        '<g class="sl-closed" fill="none" stroke="' + INK + '" stroke-width="1.05"><path d="M41 35.4 Q43.6 36.9 46.2 35.4"/><path d="M53.8 35.4 Q56.4 36.9 59 35.4"/></g>' +
        '<g class="sl-peek"><path d="M41 35.3 H46.2 M53.8 35.3 H59" fill="none" stroke="' + INK + '" stroke-width="1.05"/>' +
        '<path d="M42.4 35.5 Q43.6 36.8 44.8 35.5 Z M55.2 35.5 Q56.4 36.8 57.6 35.5 Z" fill="' + INK + '" stroke="none"/></g>' +
        '<g class="sl-open"><path d="M41 35.2 Q43.6 33.4 46.2 35.2 M53.8 35.2 Q56.4 33.4 59 35.2" fill="none" stroke="' + INK + '" stroke-width="1.05"/>' +
        '<ellipse cx="43.6" cy="36" rx="1.2" ry="1.4" fill="' + INK + '" stroke="none"/><ellipse cx="56.4" cy="36" rx="1.2" ry="1.4" fill="' + INK + '" stroke="none"/></g>';
      return (
        // 앉은 다리: 무릎이 앞으로 나와 짧아 보이고, 아래로 종아리와 신발
        '<rect x="40" y="166" width="8" height="26" rx="2.6" fill="' + P + '"/><rect x="52" y="166" width="8" height="26" rx="2.6" fill="' + P + '"/>' +
        '<path d="M36.6 192 Q36.6 198 43 198 H48.4 V192 Z" fill="#4a3a36"/><path d="M51.6 192 V198 H57 Q63.4 198 63.4 192 Z" fill="#4a3a36"/>' +
        // 몸 (스웨터, 둥근 목둘레)
        '<path d="M35 60 Q36 53.5 44 52.5 H56 Q64 53.5 65 60 L67 132 H33 Z" fill="' + C + '"/>' +
        shade('M57 53 Q64 54 65 60 L67 132 H59 Q61 92 57 53 Z', 0.13) +
        light('M36.4 61 Q37.4 55.4 43.4 53.6 Q40 92 38 130 H34 Z', 0.13) +
        '<path d="M42 53 Q50 58.6 58 53" fill="none" stroke="#5a7464" stroke-width="1.6"/>' +
        fold('M44 76 Q50 79 56 76', 0.14) +
        // 앉아서 앞으로 나온 허벅지
        '<path d="M27 128 Q50 122 73 128 Q78 146 75 168 Q50 173 25 168 Q22 146 27 128 Z" fill="' + P + '"/>' +
        shade('M62 126 Q70 126 73 128 Q78 146 75 168 Q68 171 62 171 Q68 148 62 126 Z', 0.12) +
        fold('M50 132 V170', 0.16) +
        // 무릎 위 빈 일기장 (빨간 끈)
        '<g transform="rotate(-4 50 142)"><rect x="33" y="133" width="34" height="22" rx="2" fill="#7a4a36"/><rect x="33" y="133" width="4" height="22" fill="#5a3426" stroke="none"/>' +
        '<path d="M60 133 V158 L62 155.6 L64 158 V133" fill="#c8473c" stroke="none"/>' + light('M38 135 H64 V138 H38 Z', 0.12) + '</g>' +
        // 승차권을 살짝 쥔 두 손 (팔은 소매에서 바로 이어져요)
        '<rect x="41" y="123" width="18" height="10" rx="1" fill="#f9efdb" transform="rotate(6 50 128)"/>' +
        limb('M36.4 59 Q29.6 84 33 106 Q36 120 43 128', C, 7) +
        limb('M63.6 59 Q70.4 84 67 106 Q64 120 57 128', C, 7) +
        handAt(43.4, 129) + handAt(56.6, 129) +
        // 창 쪽으로 기울여 기댄 머리
        '<g transform="rotate(-15 50 52)">' +
        head() +
        '<path d="M36.4 38 Q34.6 18.4 50 18 Q65.4 18.4 63.6 38 Q62 27.4 56 25.6 Q50 28.6 44 25.6 Q38 27.4 36.4 38 Z" fill="#5a4640"/>' +
        '<path d="M36.6 30 Q35.8 40 38.4 45 L39.6 31 Z M63.4 30 Q64.2 40 61.6 45 L60.4 31 Z" fill="#5a4640"/>' +
        light('M40 24 Q44 20 50 19.6 Q45 22 42 26 Z', 0.22) +
        face({ eyes: 'none' }) + eyes +
        '</g>'
      );
    },

    // 붕어빵을 나누는 사람 (앉은 모습). style: bob / short, half: head / tail
    kid(o) {
      const sh = o.shirt;
      const fish =
        o.half === 'head'
          ? '<path d="M0 7 Q3 -1 13 0 L14 13 Q4 15 0 7 Z" fill="#d39550"/><circle cx="5" cy="5" r="1.2" fill="' + INK + '" stroke="none"/>'
          : '<path d="M0 0 H6 L15 -5 L13 6 L15 17 L6 12 H0 Z" fill="#d39550"/>';
      const hair =
        o.style === 'bob'
          ? '<path d="M35.6 40 Q33 16 50 15.6 Q67 16 64.4 40 L62 46 Q63.6 30 58 25 Q50 29 42 25 Q36.4 30 38 46 Z" fill="' + o.hair + '"/>'
          : '<path d="M36.6 30 Q35 16 50 15.4 Q65 16 63.4 30 Q60 23 54 24 Q50 20.6 46 24 Q40 23 36.6 30 Z" fill="' + o.hair + '"/>';
      const hat = o.beanie
        ? '<path d="M36 27 Q35.4 12 50 11.6 Q64.6 12 64 27 Z" fill="' + o.beanie + '"/><rect x="35" y="24" width="30" height="4.6" rx="2" fill="#f1e8d8"/><circle cx="50" cy="10" r="3.4" fill="#f1e8d8"/>'
        : '';
      const scarf = o.scarf
        ? '<path d="M42 53 Q50 60 58 53 L59.4 58 Q50 66 40.6 58 Z" fill="' + o.scarf + '"/><path d="M53 60 L56 76 L50.6 75 Z" fill="' + o.scarf + '"/>'
        : '';
      return (
        '<rect x="30" y="140" width="40" height="5" rx="1.6" fill="#a8774f"/><path d="M34 145 L31 178 M66 145 L69 178" fill="none" stroke="#86573a" stroke-width="2.4"/>' +
        '<rect x="40" y="140" width="8" height="32" rx="2.4" fill="' + o.pants + '"/><rect x="52" y="140" width="8" height="32" rx="2.4" fill="' + o.pants + '"/>' +
        '<path d="M37 172 Q37 178 43 178 H47.6 V172 Z" fill="#4a3a36"/><path d="M52.4 172 V178 H57 Q63 178 63 172 Z" fill="#4a3a36"/>' +
        '<path d="M35 60 Q36 53.5 44 52.5 H56 Q64 53.5 65 60 L67 122 H33 Z" fill="' + sh + '"/>' +
        shade('M57 53 Q64 54 65 60 L67 122 H59 Q61 90 57 53 Z', 0.12) +
        '<path d="M30 118 Q50 113 70 118 L72 140 Q50 144 28 140 Z" fill="' + o.pants + '"/>' +
        scarf +
        limb('M36.5 58 Q30 78 34 100 Q37 110 44 114', sh, 7) + handAt(44.6, 115) +
        limb('M63.5 58 Q72 72 68 84 Q65 90 60.4 84', sh, 7) +
        '<g transform="translate(55 64) rotate(-35) scale(.7)">' + fish + '</g>' +
        handAt(60, 82) +
        head() + hair + hat +
        face({ eyes: 'closed', laugh: true })
      );
    },
  };

  // 초상(얼굴) 화면용으로 머리와 어깨만 잘라내는 범위
  const PORTRAIT_VB = { conductor: '27.5 11 45 45', sweeper: '27.5 12 45 45', owner: '27.5 13 45 45', mailman: '27.5 11 45 45', granny: '27.5 7 45 45' };
  const WHO = { 차장: 'conductor', 역무원: 'sweeper', '포장마차 주인': 'owner', 우체부: 'mailman', 할머니: 'granny' };

  // 안내 방송: 오래된 나팔 스피커
  const ANNOUNCER =
    '<path d="M44 70 V92" fill="none" stroke="#8a5a3a" stroke-width="3"/>' +
    '<rect x="31" y="43" width="13" height="20" rx="3" fill="#8a5a3a"/>' +
    '<path d="M44 46 L71 31 Q77 52 71 73 L44 59 Z" fill="#d9ae5f"/>' +
    '<ellipse cx="72" cy="52" rx="5.6" ry="21" fill="#ecc986"/>' +
    '<ellipse cx="72" cy="52" rx="2.4" ry="11" fill="#b98a40" stroke="none"/>' +
    '<g fill="none" stroke="#b99a70" stroke-width="1.6" opacity=".7"><path d="M84 42 Q89 52 84 62"/><path d="M90 35 Q98 52 90 69"/></g>';

  function figure(name, cls, attrs, o) {
    return svg('0 0 100 240', '<g class="fig">' + CHARS[name](o) + '</g>', 'figure ' + (cls || ''), attrs);
  }

  function portrait(who) {
    if (who === '안내 방송') return svg('18 10 84 84', ANNOUNCER, 'portrait-art announcer');
    const key = WHO[who];
    if (!key) return '';
    return svg(PORTRAIT_VB[key], CHARS[key](), 'portrait-art p-' + key);
  }

  /* ---------- 작은 소품 ---------- */
  const CLOCK =
    '<svg viewBox="0 0 60 60" class="clock" aria-hidden="true"><circle class="rim" cx="30" cy="30" r="27.5"/><circle class="face" cx="30" cy="30" r="23"/>' +
    [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => '<line class="tick" x1="30" y1="9.5" x2="30" y2="' + (a % 90 === 0 ? 13.5 : 12) + '" transform="rotate(' + a + ' 30 30)"/>').join('') +
    '<line class="hh" x1="30" y1="30" x2="22.5" y2="37.5"/><line class="mh" x1="30" y1="30" x2="30" y2="47"/>' +
    '<line class="sh" x1="30" y1="34" x2="30" y2="11"/><circle class="pin" cx="30" cy="30" r="2.2"/></svg>';

  const BENCH =
    '<rect x="10" y="22" width="140" height="8" rx="3" fill="#a06a48"/><rect x="10" y="34" width="140" height="8" rx="3" fill="#a06a48"/>' +
    '<rect x="22" y="18" width="7" height="40" rx="2" fill="#7a4a34"/><rect x="131" y="18" width="7" height="40" rx="2" fill="#7a4a34"/>' +
    '<rect x="4" y="54" width="152" height="10" rx="4" fill="#b67a52"/>' +
    '<rect x="16" y="64" width="7" height="22" rx="2" fill="#7a4a34"/><rect x="137" y="64" width="7" height="22" rx="2" fill="#7a4a34"/>';
  const benchAt = (dy) => BENCH.replace(/y="(\d+)"/g, (m, y) => 'y="' + (Number(y) + dy) + '"');

  // 되풀이역: 종이가 놓인 벤치
  const PAPER_BENCH = svg('0 0 160 90', BENCH + '<path d="M62 48 L90 45 L92 54.5 L64 57 Z" fill="#f7eedb"/><path d="M76 46.5 L78 55.5" fill="none" stroke-width="1"/>', 'bench');

  const STAIRS = svg(
    '0 0 170 150',
    '<path d="M0 150 V126 H34 V102 H68 V78 H102 V54 H136 V30 H170 V150 Z" fill="#b9ab98"/>' +
      '<path d="M0 126 H34 M34 102 H68 M68 78 H102 M102 54 H136 M136 30 H170" fill="none" stroke="#efe3cf" stroke-width="3"/>' +
      '<path d="M8 96 L164 0" fill="none" stroke="#8a5a3a" stroke-width="4"/>' +
      '<path d="M14 92 V124 M48 71 V100 M82 50 V76 M116 29 V52 M150 8 V28" fill="none" stroke="#8a5a3a" stroke-width="2.6"/>',
    'stairs'
  );

  const LEAF = (x, y, r, c) =>
    '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><path d="M0 0 Q-9 -8 -7 -15 Q0 -11 7 -15 Q9 -8 0 0 Z" fill="' + (c || '#e8bf5a') + '"/><path d="M0 0 V5" fill="none" stroke-width="1"/></g>';

  // 한입역: 포장마차 (주인이 안에 서 있어요). o.wave: 주인이 국자를 흔들어요
  function stall(o) {
    const stripes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((i) => {
        const x0 = 28 + i * 20.4;
        const b0 = 6 + i * 24.8;
        return i % 2 ? '' : '<path d="M' + x0 + ' 20 H' + (x0 + 20.4) + ' L' + (b0 + 24.8) + ' 60 H' + b0 + ' Z" fill="#f4e4cc" stroke="none"/>';
      })
      .join('');
    const scallop = Array.from({ length: 10 }, (_, i) => {
      const x = 6 + i * 24.8;
      return '<path d="M' + x + ' 60 Q' + (x + 12.4) + ' 76 ' + (x + 24.8) + ' 60 Z" fill="' + (i % 2 ? '#cf6c4c' : '#f4e4cc') + '"/>';
    }).join('');
    return svg(
      '0 0 260 232',
      '<circle cx="130" cy="112" r="100" fill="url(#g-glow)" stroke="none"/>' +
        '<rect x="22" y="58" width="7" height="170" rx="2" fill="#6b4434"/><rect x="231" y="58" width="7" height="170" rx="2" fill="#6b4434"/>' +
        '<rect x="30" y="66" width="34" height="86" fill="#ffffff" fill-opacity=".1" stroke="none"/><rect x="196" y="66" width="34" height="86" fill="#ffffff" fill-opacity=".1" stroke="none"/>' +
        '<g transform="translate(80 63)">' + CHARS.owner({ inStall: true, wave: !!(o && o.wave) }) + '</g>' +
        '<path d="M6 60 L28 20 H232 L254 60 Z" fill="#cf6c4c"/>' + stripes + scallop +
        '<path d="M52 66 V74" fill="none" stroke-width="1.2"/><ellipse cx="52" cy="86" rx="11" ry="13" fill="#d65a48"/>' +
        '<path d="M45 77 Q52 86 45 96 M59 77 Q52 86 59 96" fill="none" stroke="#a83d30" stroke-width="1.2"/>' +
        '<rect x="46" y="72" width="12" height="4" rx="1" fill="#d6b05e"/><rect x="46" y="97" width="12" height="4" rx="1" fill="#d6b05e"/><path d="M52 101 V108" fill="none" stroke="#d6b05e" stroke-width="1.6"/>' +
        '<rect x="200" y="62" width="26" height="58" rx="2" fill="#f8efdc"/><text x="213" y="84" text-anchor="middle" class="stall-text">어</text><text x="213" y="106" text-anchor="middle" class="stall-text">묵</text>' +
        '<path d="M106 132 L99 112 M152 132 L159 112" fill="none" stroke="#c9a27a" stroke-width="2.2"/>' +
        '<path d="M94 119 q4 -5 8 0 q4 5 8 0 l-1 6 q-4 5 -8 0 q-4 -5 -8 0 Z" fill="#ecd09c"/>' +
        '<path d="M150 119 q4 -5 8 0 q4 5 8 0 l-1 6 q-4 5 -8 0 q-4 -5 -8 0 Z" fill="#ecd09c"/>' +
        '<path d="M96 152 V138 Q96 132 102 132 H156 Q162 132 162 138 V152 Z" fill="#6f6878"/>' +
        '<path d="M92 134 H166" fill="none" stroke="#4e4858" stroke-width="2.4"/>' +
        '<rect x="12" y="150" width="236" height="14" rx="3" fill="#b08060"/>' +
        '<path d="M40 150 L42 138 H52 L54 150 Z" fill="#fbf6ea"/><path d="M204 150 L206 138 H216 L218 150 Z" fill="#fbf6ea"/>' +
        '<rect x="20" y="164" width="220" height="62" fill="#83563e"/>' +
        '<path d="M60 168 V222 M100 168 V222 M140 168 V222 M180 168 V222 M220 168 V222" fill="none" stroke="#6a412d" stroke-width="1.6"/>',
      'stall',
      ' data-who="포장마차 주인"'
    );
  }

  const PAIR = svg(
    '0 0 200 184',
    '<g transform="translate(18 2)"><g class="fig">' + CHARS.kid({ shirt: '#e6aab4', pants: '#5d6b9a', hair: '#4a3328', style: 'bob', half: 'head', scarf: '#e8c76a' }) + '</g></g>' +
      '<g transform="translate(182 2) scale(-1 1)"><g class="fig">' + CHARS.kid({ shirt: '#8fb2cc', pants: '#6a5a4a', hair: '#2f2a33', style: 'short', half: 'tail', beanie: '#c45a50' }) + '</g></g>',
    'pair'
  );

  const CATBENCH = svg(
    '0 0 170 100',
    benchAt(8) +
      '<g transform="translate(46 62) rotate(-6)"><rect x="0" y="-6" width="26" height="9" rx="1" fill="#f7eedb"/></g>' +
      '<path d="M120 58 Q142 60 138 42" fill="none" stroke="#e8b878" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="96" cy="54" rx="29" ry="14" fill="#e8b878"/>' +
      '<path d="M90 41 q2 6 0 12 M100 40.5 q2 6 0 12 M110 42 q2 6 0 11" fill="none" stroke="#c98a4a" stroke-width="2"/>' +
      '<ellipse cx="64" cy="64" rx="7" ry="4" fill="#f6dcb6"/>' +
      '<path d="M59 43 L60.5 31 L69 38 Z" fill="#e8b878"/><path d="M73 37 L80 29 L82 41 Z" fill="#e8b878"/>' +
      '<circle cx="70" cy="50" r="12.4" fill="#e8b878"/>' +
      '<path d="M61.5 50 Q64.5 52 67.5 50 M72.5 50 Q75.5 52 78.5 50" fill="none" stroke-width="1.2"/>' +
      '<path d="M68.8 54.4 L71.2 54.4 L70 55.8 Z" fill="#d88a8a" stroke="none"/>' +
      '<path d="M58 55 L50 54 M58 57.5 L50 59 M82 55 L90 54 M82 57.5 L90 59" fill="none" stroke-width=".7"/>',
    'catbench'
  );

  const MAILBOX = svg(
    '0 0 80 150',
    '<rect x="33" y="98" width="14" height="52" rx="2" fill="#4a4152"/>' +
      '<path d="M8 46 Q8 8 40 8 Q72 8 72 46 V104 H8 Z" fill="#c9564c"/>' +
      '<path d="M16 34 Q20 16 38 14" fill="none" stroke="#ffffff" stroke-width="3" opacity=".3"/>' +
      '<rect x="18" y="42" width="44" height="7" rx="3.5" fill="#4a1f1c"/>' +
      '<rect x="22" y="62" width="36" height="18" rx="3" fill="#f8efdc"/>' +
      '<text x="40" y="75.5" text-anchor="middle" class="box-text">우체통</text>' +
      '<rect x="6" y="98" width="68" height="8" rx="3" fill="#a9463d"/>',
    'mailbox'
  );

  const PHONE = svg(
    '0 0 70 150',
    '<rect x="6" y="20" width="58" height="128" rx="4" fill="#ece0c4"/>' +
      '<path d="M1 22 Q35 0 69 22 V26 H1 Z" fill="#bf5a50"/>' +
      '<text x="35" y="18.5" text-anchor="middle" class="booth-text">공중전화</text>' +
      '<rect x="12" y="32" width="46" height="62" rx="3" fill="#bccfe2"/>' +
      '<rect x="24" y="42" width="22" height="32" rx="3" fill="#56739e"/>' +
      '<g fill="#e8eef7" stroke="none"><circle cx="30" cy="56" r="1.4"/><circle cx="35" cy="56" r="1.4"/><circle cx="40" cy="56" r="1.4"/><circle cx="30" cy="61" r="1.4"/><circle cx="35" cy="61" r="1.4"/><circle cx="40" cy="61" r="1.4"/><circle cx="30" cy="66" r="1.4"/><circle cx="35" cy="66" r="1.4"/><circle cx="40" cy="66" r="1.4"/></g>' +
      '<g class="receiver"><path d="M27 72 q-8 8 -2 14 q6 6 -2 12 q-8 6 -1 12 q6 5 2 12" fill="none" stroke-width="1.4"/><rect x="16" y="120" width="16" height="7" rx="3" fill="#2d3a55"/></g>' +
      '<rect x="12" y="102" width="46" height="40" rx="3" fill="#e0d2b2"/>',
    'phone'
  );

  function tree() {
    return svg(
      '0 0 200 230',
      '<path d="M88 230 Q94 186 84 152 L96 144 Q104 172 104 156 L118 136 Q112 182 114 230 Z" fill="#7a4e40"/>' +
        '<path d="M96 150 Q80 120 62 108 M104 156 Q120 128 146 112" fill="none" stroke="#7a4e40" stroke-width="6"/>' +
        '<path d="M40 122 Q8 112 22 84 Q10 56 42 50 Q50 20 86 28 Q110 6 138 26 Q172 22 174 56 Q198 72 182 98 Q188 128 156 128 Q142 148 112 136 Q90 150 70 134 Q46 142 40 122 Z" fill="#eeb2c2"/>' +
        '<g stroke="none"><circle cx="70" cy="60" r="22" fill="#f8d2dc" opacity=".8"/><circle cx="128" cy="50" r="20" fill="#f8d2dc" opacity=".8"/><circle cx="150" cy="90" r="18" fill="#f8d2dc" opacity=".7"/><circle cx="56" cy="100" r="16" fill="#f8d2dc" opacity=".7"/><circle cx="104" cy="96" r="20" fill="#e596ad" opacity=".35"/><circle cx="96" cy="40" r="14" fill="#e596ad" opacity=".3"/></g>',
      'tree'
    );
  }

  const grannyBench = (o) =>
    svg(
    '0 0 170 130',
    benchAt(40) +
      '<ellipse cx="80" cy="96" rx="30" ry="4" fill="#2a1a3a" opacity=".22" stroke="none"/>' +
      '<g transform="translate(47 0) scale(.66)"><g class="fig">' + CHARS.granny(o) + '</g></g>' +
      '<g transform="translate(130 76)"><path d="M0 18 L4 0 H22 L26 18 Z" fill="#c4906a"/><path d="M2 8 H24" fill="none" stroke="#a86a3c" stroke-width="1.2"/><circle cx="8" cy="-4" r="6" fill="#a6cfc2"/><circle cx="18" cy="-5" r="6" fill="#eed08a"/></g>',
    'granny',
    ' data-who="할머니"'
  );
  const GRANNY_BENCH = grannyBench();

  const BIRDS = svg(
    '0 0 120 50',
    '<g fill="none" stroke="#4a3a4a" stroke-width="1.8" opacity=".7"><path class="b1" d="M10 30 Q16 22 22 30 Q28 22 34 30"/><path class="b2" d="M48 16 Q53 9 58 16 Q63 9 68 16"/><path class="b3" d="M80 34 Q84 28 88 34 Q92 28 96 34"/></g>',
    'birds'
  );

  const SIGNPOST = svg(
    '0 0 90 170',
    '<rect x="40" y="20" width="10" height="150" rx="3" fill="#8a5e44"/>' +
      '<path d="M10 34 H72 L84 46 L72 58 H10 Z" fill="#f8efdc"/><path d="M80 70 H18 L6 82 L18 94 H80 Z" fill="#f8efdc"/>' +
      '<path d="M22 46 H62 M28 82 H70" fill="none" stroke="#d8c8a8" stroke-width="2.4" stroke-dasharray="4 5"/>' +
      '<path d="M44 140 q-10 -12 -2 -22 M48 150 q12 -10 6 -24" fill="none" stroke="#7fae86" stroke-width="2"/>' +
      '<circle cx="42" cy="116" r="5" fill="#f0b6c4"/><circle cx="54" cy="124" r="5" fill="#f4dca0"/>',
    'signpost'
  );

  function flowers() {
    const one = (x, h, c) =>
      '<path d="M' + x + ' 60 V' + (60 - h) + '" fill="none" stroke="#6f9f78" stroke-width="1.6"/>' +
      '<path d="M' + x + ' ' + (60 - h * 0.45) + ' q-7 -2 -9 -8 q7 0 9 6" fill="#8cc496" stroke="none"/>' +
      '<g transform="translate(' + x + ' ' + (60 - h) + ')" stroke="none"><circle r="4" cx="0" cy="-4" fill="' + c + '"/><circle r="4" cx="4" cy="0" fill="' + c + '"/><circle r="4" cx="0" cy="4" fill="' + c + '"/><circle r="4" cx="-4" cy="0" fill="' + c + '"/><circle r="2.4" fill="#f2cf72"/></g>';
    return svg('0 0 160 64', one(14, 26, '#fbf6ee') + one(38, 18, '#f0b6c4') + one(60, 30, '#f6e2a8') + one(84, 20, '#cdbcea') + one(106, 26, '#fbf6ee') + one(130, 16, '#f0b6c4') + one(150, 24, '#f6e2a8'), 'flowers-tile');
  }

  /* ---------- 역마다의 그림 ---------- */
  const ROTS = [-6, 3, -2, 5, -4, 2, 6, -3, 1, -5, 4, -1];
  const PETALS = [[6, 0, 9], [16, 2.5, 11], [25, 5, 8], [34, 1.2, 10], [45, 3.8, 12], [53, 6, 9], [61, 0.6, 10.5], [70, 4.4, 8.5], [78, 2, 11.5], [86, 5.5, 9.5], [93, 1.8, 10], [40, 7, 11]];
  const glint = (x, y) => '<span class="glint" style="left:' + x + '%;top:' + y + '%"></span>';

  const PROPS = {
    prologue: () => '',
    // data-spot: 장면에서 눌러 크게 보는 물건 (story.js explore의 spots id)
    repeat: () =>
      [10, 38, 62]
        .map((l) => '<div class="pillar" style="left:' + l + '%"><i class="p-body"></i><div class="p-clock"' + (l === 38 ? ' data-spot="clock"' : '') + '>' + CLOCK + (l === 38 ? glint(50, 50) : '') + '</div></div>')
        .join('') +
      '<div class="prop-bench1" data-spot="paper">' + PAPER_BENCH + glint(48, 50) + '</div>' +
      '<div class="prop-stairs">' + STAIRS + '</div>' +
      '<div class="prop-sweeper">' + figure('sweeper', '', ' data-who="역무원"') + glint(50, 12) + '</div>' +
      '<div class="prop-leaves">' + svg('0 0 800 30', LEAF(60, 22, -20) + LEAF(170, 18, 40) + LEAF(300, 24, 10, '#d9a840') + LEAF(520, 20, -50) + LEAF(690, 23, 25, '#d9a840') + '<g transform="translate(420 20) rotate(12)" stroke="none"><path d="M-8 -4 L-3 0 L-8 4 Z M8 -4 L3 0 L8 4 Z" fill="#eaa6bc"/><rect x="-4" y="-3" width="8" height="6" rx="2" fill="#f2c2d2"/></g>', 'leaves') + '</div>',
    joy: () =>
      '<div class="prop-stall">' + stall() + glint(50, 42) +
      '<span class="steam" style="--x:40%;--d:0s"></span><span class="steam" style="--x:47%;--d:1.2s"></span><span class="steam" style="--x:54%;--d:2.3s"></span></div>' +
      '<div class="prop-pair" data-spot="pair">' + PAIR + glint(50, 40) + '</div>' +
      '<div class="prop-catbench" data-spot="cat">' + CATBENCH + glint(30, 56) + '<span class="zz">z</span><span class="zz z2">z</span></div>',
    hello: () =>
      '<div class="prop-wall" data-spot="wall">' + ROTS.map((r, i) => '<span class="pcard c' + (i % 4) + '" style="--r:' + r + 'deg"></span>').join('') + glint(50, 45) + '</div>' +
      '<div class="prop-mailman">' + figure('mailman', '', ' data-who="우체부"') + glint(50, 12) + '</div>' +
      '<div class="prop-mailbox">' + MAILBOX + '</div>' +
      '<div class="prop-phone" data-spot="phone">' + PHONE + glint(50, 50) + '</div>' +
      '<div class="letters" aria-hidden="true"><i style="--x:30%;--d:0s"></i><i style="--x:58%;--d:-4s"></i><i style="--x:76%;--d:-8s"></i></div>',
    sunset: () =>
      '<div class="prop-sun" aria-hidden="true"></div>' +
      '<div class="prop-birds">' + BIRDS + '</div>' +
      '<div class="prop-tree" data-spot="tree">' + tree() + glint(50, 30) + '</div>' +
      '<div class="prop-granny">' + GRANNY_BENCH + glint(47, 17) + '</div>' +
      '<div class="prop-clockwall" id="clockwall" data-spot="cards">' + [-3, 2, -1, 4, -2, 1].map((r) => '<div class="ccard" style="--r:' + r + 'deg">' + CLOCK + '</div>').join('') + glint(50, 50) + '</div>' +
      '<div class="petals" aria-hidden="true">' + PETALS.map(([x, d, t]) => '<i style="--x:' + x + '%;--d:-' + d + 's;--t:' + t + 's"></i>').join('') + '</div>',
    terminal: () =>
      '<div class="prop-dawn" aria-hidden="true"></div>' +
      '<div class="prop-birds morning">' + BIRDS + '</div>' +
      '<div class="prop-signpost">' + SIGNPOST + '</div>' +
      '<div class="prop-flowers">' + flowers().repeat(14) + '</div>',
  };

  /* ---------- 풍경 띠 (창밖, 승강장 뒤, 타이틀, 엔딩) ---------- */
  // 창마다 불빛이 은은하게 번지는 집. smoke가 있으면 굴뚝에서 연기가 올라가요
  const house = (x, base, w, h, k, smoke) => {
    const kk = k || '';
    const top = base - h;
    const wx = x + w / 2;
    const wy = top + h * 0.45;
    return (
      (smoke
        ? '<rect class="hs' + kk + '" x="' + (x + w * 0.66) + '" y="' + (top - h * 0.62) + '" width="' + Math.max(2, w * 0.14) + '" height="' + h * 0.5 + '"/>' +
          '<path class="smk" d="M' + (x + w * 0.73) + ' ' + (top - h * 0.7) + ' q-4 -6 1 -11 q5 -5 0 -11 q-4 -5 2 -10"/>'
        : '') +
      '<rect class="hs' + kk + '" x="' + x + '" y="' + top + '" width="' + w + '" height="' + (h + 4) + '"/>' +
      '<path class="rf' + kk + '" d="M' + (x - 3) + ' ' + top + ' L' + wx + ' ' + (top - h * 0.75) + ' L' + (x + w + 3) + ' ' + top + ' Z"/>' +
      '<rect class="win" x="' + (wx - w * 0.17) + '" y="' + (top + h * 0.28) + '" width="' + w * 0.34 + '" height="' + h * 0.34 + '" rx="1"/>' +
      '<circle class="wglow" cx="' + wx + '" cy="' + wy + '" r="' + Math.max(6, w * 0.7) + '" fill="url(#g-glow)"/>'
    );
  };
  // 둥근 나무: 밝은 쪽에 한 겹 더 칠해요
  const rtree = (x, base, r, k) =>
    '<rect class="tk" x="' + (x - 1.6) + '" y="' + (base - r * 1.2) + '" width="3.2" height="' + r * 1.2 + '"/>' +
    '<circle class="tc' + (k || '') + '" cx="' + x + '" cy="' + (base - r * 1.4) + '" r="' + r + '"/>' +
    '<circle class="tl" cx="' + (x - r * 0.3) + '" cy="' + (base - r * 1.75) + '" r="' + r * 0.55 + '"/>';
  const lampGlow = (x, y, r) => '<circle class="wglow" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#g-glow)"/><circle class="lmp" cx="' + x + '" cy="' + y + '" r="1.6"/>';

  const FAR_TILE =
    '<svg viewBox="0 0 600 150" class="tile far-tile" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
    // 가장 먼 산
    '<path class="hf3" d="M0 52 Q50 26 110 44 Q170 16 240 40 Q300 22 360 38 Q430 12 500 36 Q560 24 600 52 V150 H0 Z"/>' +
    // 먼 언덕과 작은 마을, 교회
    '<path class="hf2" d="M0 70 Q90 40 170 66 T340 62 T500 58 T600 70 V150 H0 Z"/>' +
    rtree(112, 57, 5, '2') + rtree(124, 58, 4, '2') +
    house(212, 79, 12, 10, '2', true) + house(296, 75, 10, 8, '2') +
    '<rect class="hs2" x="494" y="34" width="10" height="26"/><path class="rf2" d="M492 34 L499 22 L506 34 Z"/><rect class="win" x="497" y="40" width="4" height="5"/>' +
    '<circle class="wglow" cx="499" cy="42" r="9" fill="url(#g-glow)"/>' +
    // 가까운 언덕: 마을, 풍차, 굽은 길, 가로등
    '<path class="hf" d="M0 100 Q80 64 160 92 T320 88 T480 96 T600 100 V150 H0 Z"/>' +
    '<path class="rd" d="M176 150 Q194 124 226 110 Q262 96 300 98 Q330 100 350 92"/>' +
    lampGlow(226, 104, 9) + lampGlow(300, 92, 9) +
    house(52, 85, 20, 16, '', true) + house(78, 82, 14, 11) +
    '<path class="hs" d="M136 86 L140 58 H150 L154 86 Z"/><path class="rf" d="M138 58 L145 50 L152 58 Z"/><path class="bl" d="M145 56 L145 38 L149 40 L147 56 Z M145 56 L163 56 L161 60 L145 58 Z M145 56 L145 74 L141 72 L143 56 Z M145 56 L127 56 L129 52 L145 54 Z"/>' +
    rtree(250, 106, 9) + rtree(268, 104, 6) +
    house(392, 77, 22, 17, '', true) + house(420, 80, 13, 10) +
    '<path class="fc" d="M440 86 H476 M444 82 V90 M452 82 V90 M460 82 V90 M468 82 V90"/>' +
    rtree(520, 118, 8) + rtree(540, 116, 5) +
    '</svg>';

  const NEAR_TILE =
    '<svg viewBox="0 0 600 110" class="tile near-tile" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
    '<path class="hn" d="M0 80 Q150 68 300 80 T600 80 V110 H0 Z"/>' +
    rtree(70, 80, 18) + rtree(98, 79, 11) +
    '<ellipse class="tc" cx="200" cy="78" rx="22" ry="10"/><ellipse class="tl" cx="194" cy="73" rx="10" ry="4"/>' +
    '<rect class="tk" x="249" y="46" width="2.6" height="36"/>' + lampGlow(250, 45, 16) +
    '<rect class="tk" x="336" y="20" width="5" height="64"/><rect class="tk" x="326" y="26" width="25" height="4"/>' +
    '<g class="tk">' + [410, 430, 450, 470, 490, 510].map((x) => '<rect x="' + x + '" y="66" width="4" height="18"/>').join('') + '<rect x="406" y="70" width="110" height="3"/><rect x="406" y="77" width="110" height="3"/></g>' +
    rtree(560, 82, 14) +
    '<path class="gr" d="M20 82 l3 -8 l2 8 M130 79 l2 -7 l3 7 M286 81 l3 -9 l2 9 M372 79 l2 -7 l3 7 M470 80 l2 -8 l3 8"/>' +
    '<g class="fl"><circle cx="150" cy="76" r="2"/><circle cx="158" cy="78" r="1.6"/><circle cx="380" cy="77" r="2"/><circle cx="530" cy="79" r="1.8"/><circle cx="300" cy="79" r="1.6"/></g>' +
    '</svg>';

  // 승강장 뒤 역사: 불 켜진 아치 창, 지붕 시계, 굴뚝 연기
  const ST_HOUSE = svg(
    '0 0 160 140',
    '<rect class="hs" x="112" y="14" width="10" height="30"/><path class="smk" d="M117 10 q-5 -6 1 -11 q6 -5 0 -11"/>' +
      '<path class="rf" d="M8 64 L80 18 L152 64 Z"/>' +
      '<rect class="hs" x="20" y="62" width="120" height="78"/>' +
      '<circle cx="80" cy="45" r="9" fill="#f8efdc"/><path class="clk" d="M80 45 V39 M80 45 L84 47"/>' +
      [34, 106].map((x) => '<path class="win" d="M' + x + ' 116 V92 Q' + (x + 10) + ' 80 ' + (x + 20) + ' 92 V116 Z"/><circle class="wglow" cx="' + (x + 10) + '" cy="100" r="18" fill="url(#g-glow)"/>').join('') +
      '<path class="rf" d="M68 140 V102 Q80 90 92 102 V140 Z"/>' +
      '<rect x="64" y="72" width="32" height="10" rx="1.5" fill="#f8efdc"/>' +
      '<circle class="wglow" cx="80" cy="96" r="14" fill="url(#g-glow)"/>',
    'tile st-house-art'
  );

  // 객차 벽: 수채화 그림 액자와 노선도
  const PAINTING = svg(
    '0 0 100 90',
    '<path d="M30 12 L50 0 L70 12" fill="none" stroke-width="1"/>' +
      '<rect x="2" y="12" width="96" height="76" rx="3" fill="#8a5e44"/>' +
      '<rect x="9" y="19" width="82" height="62" fill="#f4ead8"/>' +
      '<rect x="14" y="24" width="72" height="52" fill="#6474a8"/>' +
      '<rect x="14" y="52" width="72" height="24" fill="#45558a"/>' +
      '<circle cx="66" cy="35" r="6" fill="#fbefc8"/>' +
      '<path d="M64.4 54 H67.6 L67 70 H65 Z" fill="#fbefc8" opacity=".4"/>' +
      '<path d="M28 62 H46 L43 66 H31 Z" fill="#c9a27a"/><path d="M37 62 V50 L44 60 Z" fill="#f4ead8"/>',
    'painting-art'
  );
  const ROUTE = svg(
    '0 0 110 90',
    '<path d="M35 12 L55 0 L75 12" fill="none" stroke-width="1"/>' +
      '<rect x="2" y="12" width="106" height="76" rx="3" fill="#b08a5a"/>' +
      '<rect x="7" y="17" width="96" height="66" fill="#f8f0de"/>' +
      '<text x="55" y="31" text-anchor="middle" font-size="8" fill="#5a4a50">노선도</text>' +
      '<path d="M16 56 Q35 44 55 56 T94 54" fill="none" stroke="#c4544a" stroke-width="2"/>' +
      [[16, 56, '기억'], [31, 50, '되풀이'], [47, 52, '한입'], [63, 58, '안부'], [79, 56, '노을'], [94, 54, '?']]
        .map(([x, y, t]) => '<circle cx="' + x + '" cy="' + y + '" r="2.4" fill="#fffaf0" stroke="#c4544a" stroke-width="1"/><text x="' + x + '" y="' + (y + 11) + '" text-anchor="middle" font-size="5.4" fill="#6a5a60">' + t + '</text>')
        .join(''),
    'route-art'
  );

  const strip = (tile, n) => '<div class="strip-track">' + tile.repeat(n) + '</div>';

  /* ---------- 객차 안 소품 ---------- */
  const CURTAIN = svg(
    '0 0 60 300',
    '<path d="M0 0 H60 Q52 80 46 150 Q42 160 48 170 Q62 240 56 300 H0 Z" fill="#a9636b"/>' +
      '<path d="M14 0 Q16 80 22 150 M30 0 Q34 80 36 150 M22 172 Q20 240 16 300 M36 172 Q40 240 38 300" fill="none" stroke="#8a4a54" stroke-width="2.4" opacity=".7"/>' +
      '<path d="M0 150 Q24 164 50 158 L52 170 Q24 178 0 164 Z" fill="#d2ad66"/>' +
      '<path d="M50 162 L56 186" fill="none" stroke="#d2ad66" stroke-width="2.6"/><circle cx="56.5" cy="190" r="4.2" fill="#d2ad66"/>',
    'curtain-art',
    ' preserveAspectRatio="none"'
  );

  const SCONCE = svg(
    '0 0 60 110',
    '<circle cx="30" cy="40" r="30" fill="url(#g-glow)" stroke="none"/>' +
      '<path d="M30 92 Q30 70 30 60" fill="none" stroke="#b08a48" stroke-width="3"/>' +
      '<path d="M18 96 Q30 86 42 96 Z" fill="#bf975a"/>' +
      '<ellipse cx="30" cy="42" rx="12" ry="15" fill="#fbe6b0"/>' +
      '<ellipse cx="30" cy="44" rx="4" ry="6" fill="#f8c878" stroke="none"/>' +
      '<path d="M20 30 Q30 22 40 30 L37 26 H23 Z" fill="#bf975a"/><rect x="25" y="56" width="10" height="5" rx="1.5" fill="#bf975a"/>',
    'sconce-art'
  );

  const CUP = svg(
    '0 0 50 50',
    '<path class="cup-steam" d="M20 16 q-4 -5 0 -10 M28 16 q-4 -5 0 -10" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".5"/>' +
      '<path d="M10 22 H38 Q38 44 24 44 Q10 44 10 22 Z" fill="#faf6ee"/>' +
      '<path d="M38 26 q8 0 6 7 q-2 5 -8 4" fill="none" stroke-width="1.8"/>' +
      '<path d="M12 28 Q24 32 36 28" fill="none" stroke="#86afcf" stroke-width="1.8"/>' +
      '<ellipse cx="24" cy="46" rx="18" ry="3.5" fill="#faf6ee"/>',
    'cup-art'
  );

  const PLANT = svg(
    '0 0 50 60',
    '<path d="M25 34 Q14 22 10 8 Q22 14 25 30 Q28 14 40 6 Q38 24 25 34 Z" fill="#8cc496"/>' +
      '<circle cx="25" cy="14" r="4" fill="#f0b6c4"/>' +
      '<path d="M12 34 H38 L35 58 H15 Z" fill="#cf8c64"/><rect x="10" y="32" width="30" height="6" rx="2" fill="#bb7a52"/>',
    'plant-art'
  );

  const BOOK = svg(
    '0 0 70 30',
    '<rect x="6" y="10" width="58" height="16" rx="2" fill="#7092c0"/><rect x="10" y="12" width="50" height="4" fill="#f8efdc" stroke="none"/><path d="M40 10 V28 L44 24 L48 28 V10" fill="#cf6a60"/>',
    'book-art'
  );

  const RACK = svg(
    '0 0 600 70',
    '<rect x="60" y="16" width="70" height="40" rx="6" fill="#a46a48"/>' +
      '<path d="M80 16 V56 M110 16 V56" fill="none" stroke="#6b3e27" stroke-width="2.4"/><path d="M84 16 Q95 4 106 16" fill="none" stroke-width="2.4"/>' +
      '<ellipse cx="184" cy="36" rx="30" ry="20" fill="#dcb2c0"/><path d="M154 36 Q184 46 214 36" fill="none" stroke="#c08a9c" stroke-width="2"/>' +
      '<path d="M394 56 Q392 26 420 22 Q448 26 446 56 Z" fill="#7a9884"/><path d="M406 28 Q420 14 434 28" fill="none" stroke-width="2.4"/>' +
      '<rect x="472" y="24" width="64" height="32" rx="5" fill="#45598c"/><path d="M472 36 H536" fill="none" stroke="#d6b05e" stroke-width="2"/>' +
      '<path d="M0 58 H600" fill="none" stroke="#bf975a" stroke-width="3.4"/>' +
      '<path d="M0 66 H600" fill="none" stroke="#bf975a" stroke-width="2.6"/>' +
      [30, 170, 300, 430, 570].map((x) => '<path d="M' + x + ' 56 V70" fill="none" stroke="#b08a48" stroke-width="2.6"/>').join(''),
    'rack-art',
    ' preserveAspectRatio="xMidYMax meet"'
  );

  const LAMPPOST = svg(
    '0 0 40 230',
    '<circle cx="20" cy="30" r="34" fill="url(#g-glow)" stroke="none"/>' +
      '<rect x="16" y="50" width="8" height="172" rx="2" fill="#4a4060"/>' +
      '<path d="M10 222 H30 L28 212 H12 Z" fill="#4a4060"/>' +
      '<path d="M8 50 H32 L28 44 H12 Z" fill="#4a4060"/>' +
      '<path d="M11 44 L9 22 H31 L29 44 Z" fill="#fbe2a4"/>' +
      '<path d="M6 22 L20 10 L34 22 Z" fill="#4a4060"/><circle cx="20" cy="8" r="3" fill="#4a4060"/>',
    'lamppost-art'
  );

  const GARLAND_TILE =
    '<svg viewBox="0 0 120 44" class="tile garland-tile" aria-hidden="true">' +
    '<path d="M0 4 Q60 34 120 4" fill="none" stroke="#5a4636" stroke-width="1" opacity=".6"/>' +
    [[20, 13.5, '#ffe0a0'], [60, 19, '#f4bcc8'], [100, 13.5, '#bfe6d4']]
      .map(([x, y, c]) => '<circle cx="' + x + '" cy="' + (y + 7) + '" r="10" fill="' + c + '" opacity=".28" stroke="none"/><ellipse cx="' + x + '" cy="' + (y + 7) + '" rx="3.6" ry="4.6" fill="' + c + '" stroke="none"/>')
      .join('') +
    '</svg>';

  const MOON = svg(
    '0 0 100 100',
    '<circle cx="50" cy="50" r="48" fill="#fff4d2" opacity=".14" stroke="none"/>' +
      '<path d="M58 10 A40 40 0 1 0 90 66 A32 32 0 1 1 58 10 Z" fill="#fbefc8" stroke="none"/>' +
      '<circle cx="40" cy="62" r="5" fill="#efdca6" stroke="none" opacity=".7"/><circle cx="30" cy="44" r="3" fill="#efdca6" stroke="none" opacity=".7"/>',
    'moon-art'
  );

  // 타이틀·엔딩의 기차
  function titleTrain() {
    const car = (x, body, roof) =>
      '<path d="M' + x + ' 30 Q' + (x + 62) + ' 12 ' + (x + 124) + ' 30 Z" fill="' + roof + '"/>' +
      '<rect x="' + x + '" y="28" width="124" height="50" rx="8" fill="' + body + '"/>' +
      // 창: 엔딩 B에서는 3호차 창 하나만 불이 켜져 있어요 (.keep)
      [0, 1, 2, 3].map((i) => '<rect class="twin' + (x === 282 && i === 1 ? ' keep' : '') + '" x="' + (x + 12 + i * 28) + '" y="38" width="18" height="18" rx="4" fill="#ffe0a0"/>').join('') +
      '<path d="M' + (x + 4) + ' 66 H' + (x + 120) + '" fill="none" stroke="#d6b05e" stroke-width="1.6"/>' +
      '<circle cx="' + (x + 26) + '" cy="82" r="10" fill="#3d3040"/><circle cx="' + (x + 98) + '" cy="82" r="10" fill="#3d3040"/>';
    return svg(
      '0 0 580 100',
      '<path d="M0 94 H580" fill="none" stroke="#6b5a7a" stroke-width="2.4"/>' +
        car(6, '#45598c', '#d9ae5f') + '<rect x="130" y="62" width="12" height="6" fill="#3d3040"/>' +
        car(144, '#8a5a78', '#d9ae5f') + '<rect x="268" y="62" width="12" height="6" fill="#3d3040"/>' +
        car(282, '#45598c', '#d9ae5f') + '<rect x="406" y="62" width="12" height="6" fill="#3d3040"/>' +
        '<rect x="420" y="20" width="56" height="60" rx="6" fill="#b95a52"/>' +
        '<path d="M414 22 H482 V12 H414 Z" fill="#3d3040"/>' +
        '<rect class="twin" x="432" y="32" width="30" height="22" rx="5" fill="#ffe0a0"/>' +
        '<rect x="472" y="40" width="80" height="40" rx="10" fill="#45598c"/>' +
        '<path d="M486 40 V14 H480 L478 6 H506 L504 14 H498 V40 Z" fill="#3d3040"/>' +
        '<circle cx="552" cy="58" r="7" fill="#fbe6b0"/>' +
        '<path d="M552 80 L572 92 H544 Z" fill="#b95a52"/>' +
        '<circle cx="440" cy="82" r="11" fill="#3d3040"/><circle cx="494" cy="80" r="14" fill="#3d3040"/><circle cx="530" cy="80" r="14" fill="#3d3040"/>' +
        '<path d="M440 82 H530" fill="none" stroke="#a9a0b5" stroke-width="2.4"/>',
      'train-art'
    );
  }

  /* ---------- 별빛과 떠다니는 빛 ---------- */
  const TWINKLES = [[6, 10, 5, 0], [14, 26, 3, 1.2], [23, 6, 4, 2.4], [33, 18, 6, 0.6], [44, 8, 3, 1.8], [52, 28, 4, 3], [61, 12, 4, 0.3], [70, 22, 5, 2.1], [79, 6, 4, 1.1], [87, 20, 3, 2.7], [94, 32, 5, 0.9], [40, 34, 3, 1.5], [18, 40, 3, 2.2], [74, 38, 3, 0.4]];
  const twinkles = () => TWINKLES.map(([x, y, s, d]) => '<i class="tw" style="left:' + x + '%;top:' + y + '%;--s:' + s + 'px;--d:' + d + 's"></i>').join('');
  const MOTES = [
    [8, 78, 7, 16, 0], [18, 62, 4, 12, 4], [27, 86, 10, 19, 9], [36, 70, 5, 14, 2], [47, 82, 3, 11, 6], [55, 66, 9, 18, 12],
    [63, 88, 4, 13, 3], [72, 72, 7, 17, 8], [81, 84, 5, 15, 1], [90, 64, 4, 12, 7], [96, 80, 9, 20, 11], [42, 58, 3, 10, 5],
    [12, 92, 6, 16, 13], [68, 54, 3, 11, 10], [4, 60, 12, 22, 6], [24, 48, 4, 13, 14], [50, 92, 12, 24, 3], [86, 50, 5, 14, 9],
    [33, 40, 3, 12, 1], [78, 96, 14, 26, 15], [58, 44, 4, 13, 8], [94, 42, 3, 11, 4],
  ];
  const motes = () => MOTES.map(([x, y, s, t, d]) => '<i style="left:' + x + '%;top:' + y + '%;--s:' + s + 'px;--t:' + t + 's;--d:-' + d + 's"></i>').join('');

  /* ---------- 종이 질감과 장식 (CSS 변수로 넘겨요) ---------- */
  const NS = "xmlns='http://www.w3.org/2000/svg'";
  const DISPLACE = (id, freq, scale, seed) =>
    "<filter id='" + id + "' x='-10%' y='-10%' width='120%' height='120%'><feTurbulence type='fractalNoise' baseFrequency='" + freq + "' numOctaves='3' seed='" + (seed || 2) + "' result='t'/><feDisplacementMap in='SourceGraphic' in2='t' scale='" + scale + "' xChannelSelector='R' yChannelSelector='G'/></filter>";
  const TEXTURES = {
    // 찢은 종이처럼 들쭉날쭉한 가장자리 (마스크)
    '--deckle': '<svg ' + NS + " viewBox='0 0 300 300' preserveAspectRatio='none'>" + DISPLACE('d', '.07', 4, 4) + "<rect x='5' y='5' width='290' height='290' rx='4' filter='url(#d)'/></svg>",
    // 하늘에 번지는 물감 얼룩 (밝은 쪽)
    '--bloom': '<svg ' + NS + " viewBox='0 0 800 600' preserveAspectRatio='none'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.004 .008' numOctaves='4' seed='8'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 .96  0 0 0 0 .92  1.7 0 0 0 -.62'/></filter><rect width='800' height='600' filter='url(#f)'/></svg>",
    // 하늘에 고이는 물감 얼룩 (어두운 쪽)
    '--pool': '<svg ' + NS + " viewBox='0 0 800 600' preserveAspectRatio='none'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.006 .01' numOctaves='3' seed='23'/><feColorMatrix values='0 0 0 0 .16  0 0 0 0 .1  0 0 0 0 .24  1.8 0 0 0 -.7'/></filter><rect width='800' height='600' filter='url(#f)'/></svg>",
    // 수채화 종이 결
    '--grain': '<svg ' + NS + " width='260' height='260'><filter id='p'><feTurbulence type='fractalNoise' baseFrequency='.65' numOctaves='3' seed='2' stitchTiles='stitch'/><feColorMatrix values='.33 .33 .33 0 0  .33 .33 .33 0 0  .33 .33 .33 0 0  0 0 0 0 1'/></filter><rect width='100%' height='100%' filter='url(#p)'/></svg>",
    // 일기장 귀퉁이에 그린 나뭇가지
    '--sprig': '<svg ' + NS + " viewBox='0 0 140 110'>" + DISPLACE('w', '.05', 3, 3) + "<g filter='url(#w)'><path d='M2 108 Q30 80 56 62 Q88 40 132 30' fill='none' stroke='%237f9a80' stroke-width='1.4' opacity='.7'/>" +
      [[22, 88, -40], [38, 74, 30], [50, 62, -50], [64, 56, 20], [78, 46, -40], [92, 42, 30], [106, 36, -30], [120, 32, 20]].map(([x, y, r], i) => "<ellipse cx='" + x + "' cy='" + y + "' rx='9' ry='4.6' transform='rotate(" + r + ' ' + x + ' ' + y + ")' fill='" + (i % 2 ? '%23a9c4a8' : '%2395b496') + "' opacity='.55'/>").join('') +
      "<circle cx='70' cy='68' r='3' fill='%23d79aa8' opacity='.6'/><circle cx='76' cy='72' r='2.4' fill='%23d79aa8' opacity='.5'/><circle cx='112' cy='46' r='2.6' fill='%23d79aa8' opacity='.5'/></g></svg>",
    // 엽서 우표: 달과 언덕
    '--stamp-art': '<svg ' + NS + " viewBox='0 0 50 60'>" + DISPLACE('w', '.08', 2.4, 5) + "<g filter='url(#w)'><rect x='3' y='3' width='44' height='54' fill='%23f4e6cf'/><rect x='6' y='6' width='38' height='34' fill='%23a9b8dc'/><rect x='6' y='22' width='38' height='18' fill='%23e6b8b4' opacity='.7'/><circle cx='33' cy='15' r='5' fill='%23fbefc8'/><path d='M6 34 Q16 26 26 32 T44 30 V40 H6 Z' fill='%237c8fb0'/><path d='M6 38 Q20 32 32 37 T44 36 V40 H6 Z' fill='%235a6a90'/></g><text x='25' y='51' text-anchor='middle' font-size='6' fill='%23a0605a' font-family='serif'>밤기차</text></svg>",
    // 승차권 윗단의 노을 띠
    '--ticket-wash': '<svg ' + NS + " viewBox='0 0 400 60' preserveAspectRatio='none'>" + DISPLACE('w', '.04', 5, 9) + "<defs><linearGradient id='g' x1='0' x2='1'><stop offset='0' stop-color='%236a78b0'/><stop offset='.55' stop-color='%23c896ae'/><stop offset='1' stop-color='%23f2c29c'/></linearGradient></defs><g filter='url(#w)'><path d='M0 0 H400 V40 Q300 52 200 42 T0 46 Z' fill='url(%23g)' opacity='.55'/><path d='M230 40 Q270 26 310 36 T400 30 V40 Q300 52 230 42 Z' fill='%23596a9a' opacity='.35'/><circle cx='340' cy='16' r='7' fill='%23fbefc8' opacity='.9'/></g></svg>",
    // 도장의 잉크 얼룩 (마스크)
    '--speckle': '<svg ' + NS + " width='120' height='120'><filter id='s'><feTurbulence type='fractalNoise' baseFrequency='.5' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 2.15'/></filter><rect width='100%' height='100%' filter='url(#s)'/></svg>",
  };

  function setTextures() {
    const root = document.documentElement;
    Object.keys(TEXTURES).forEach((k) => {
      // 색은 %23(#)으로 적어 두었어요. 되돌린 다음 한꺼번에 주소용 글자로 바꿔요.
      const src = TEXTURES[k].replace(/%23/g, '#');
      root.style.setProperty(k, 'url("data:image/svg+xml,' + encodeURIComponent(src) + '")');
    });
  }

  /* =========================================================
     퍼즐 그림 (puzzles.js에서 써요)
     정답 자리(spots, items)는 그림의 viewBox 좌표예요: [x, y, 반지름]
     ========================================================= */
  // 수채화 붓으로 쓱 그린 동그라미 (끝이 살짝 겹쳐요)
  function brushCircle(cx, cy, r) {
    const pts = [];
    for (let i = 0; i <= 32; i++) {
      const a = -2.2 + (i / 32) * (Math.PI * 2 + 0.6);
      const k = 1 + 0.06 * Math.sin(a * 3 + 1) - i * 0.002;
      pts.push((cx + Math.cos(a) * r * 1.14 * k).toFixed(1) + ' ' + (cy + Math.sin(a) * r * 0.94 * k).toFixed(1));
    }
    return 'M' + pts.join(' L');
  }

  /* ---------- 1. 다른 그림 찾기: 되풀이역 승강장, 어제와 오늘 ---------- */
  const DIFF_CANDY_Y =
    '<g transform="translate(260 146) rotate(-18)"><path d="M0 3.2 L-6.6 -3.4 Q-3.4 -8 0 -6 Q3.4 -8 6.6 -3.4 Z" fill="#efc23e"/>' +
    '<path d="M0 -6 V3.2" stroke="#c99a2a" stroke-width=".7" fill="none"/><path d="M0 3.2 L.6 7" stroke="#b08a3a" stroke-width="1.1" fill="none"/></g>';
  const DIFF_CANDY_T =
    '<g transform="translate(260 147) rotate(8)"><path d="M-3.6 -2.6 H3.6 V2.6 H-3.6 Z" fill="#ef8fb0"/>' +
    '<path d="M-3.6 -2.6 L-7.4 -4.2 L-6.2 0 L-7.4 4.2 L-3.6 2.6 Z M3.6 -2.6 L7.4 -4.2 L6.2 0 L7.4 4.2 L3.6 2.6 Z" fill="#f7b8cc"/>' +
    '<path d="M-1.4 -2.6 V2.6 M1.4 -2.6 V2.6" stroke="#fff" stroke-width=".8" opacity=".7" fill="none"/></g>';
  const DIFF_BIRD =
    '<g transform="translate(206 38)"><path d="M-5 1.6 L-10 -.6 L-6.4 3.6 Z" fill="#6c5248"/><ellipse cx="0" cy="1" rx="6" ry="4.3" fill="#8e6c5c"/>' +
    '<ellipse cx="1" cy="2.4" rx="3.6" ry="2.2" fill="#e8c8a8" stroke="none"/><circle cx="4.4" cy="-2.6" r="3" fill="#8e6c5c"/>' +
    '<path d="M7 -3 L10 -2.2 L7 -1.4 Z" fill="#e2a24e"/><circle cx="5.2" cy="-3.2" r=".7" fill="' + INK + '" stroke="none"/>' +
    '<path d="M-1 5 V7.4 M2 5 V7.4" stroke="#6c5248" stroke-width=".8" fill="none"/></g>';
  // 승차권을 든 작은 사람 (플레이어)
  const DIFF_GUEST =
    '<g transform="translate(136 156)">' +
    '<path d="M-4.6 0 Q-5 7 -6.4 13 M3.4 0 Q4 7 5 13" stroke="#3e3e5e" stroke-width="3.4" fill="none"/>' +
    '<path d="M-7.4 1 Q-8.6 -14 0 -16.4 Q8.6 -14 7.4 1 Z" fill="#c8675a"/>' +
    shade('M2 -15.6 Q8.6 -13 7.4 1 L3 1 Q5 -8 2 -15.6 Z', 0.14) +
    '<path d="M5.4 -11 Q9.4 -9 10.2 -5.4" stroke="#c8675a" stroke-width="3" fill="none"/>' +
    '<rect x="8.6" y="-10" width="8.4" height="5.6" rx=".8" fill="#fbf4e4" transform="rotate(-14 12.8 -7.2)"/>' +
    '<circle cx="0" cy="-21.6" r="5.6" fill="' + SKIN + '"/>' +
    '<path d="M-5.8 -22 Q-6 -28.4 0 -28.4 Q6 -28.4 5.8 -22 Q3 -25.6 -5.8 -22 Z" fill="#4a3a3e"/>' +
    '<circle cx="2" cy="-20.8" r=".7" fill="' + INK + '" stroke="none"/><circle cx="-1.8" cy="-20.8" r=".7" fill="' + INK + '" stroke="none"/></g>';

  function diffScene(today) {
    return (
      '<rect width="320" height="220" fill="#36426e" stroke="none"/>' +
      '<rect y="60" width="320" height="120" fill="#7480aa" opacity=".5" stroke="none"/>' +
      '<ellipse cx="170" cy="150" rx="210" ry="38" fill="#f2c8a6" opacity=".28" stroke="none"/>' +
      [[24, 18], [140, 12], [186, 28], [300, 64], [90, 50], [228, 14]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="1.1" fill="#fff6dc" opacity=".8" stroke="none"/>').join('') +
      '<circle cx="270" cy="32" r="22" fill="#fbefc8" opacity=".14" stroke="none"/><circle cx="270" cy="32" r="11" fill="#fbefc8"/>' +
      '<ellipse cx="236" cy="50" rx="26" ry="6.5" fill="#d9d6ee" opacity=".55" stroke="none"/><ellipse cx="110" cy="26" rx="30" ry="7.5" fill="#d9d6ee" opacity=".45" stroke="none"/>' +
      '<path d="M0 152 Q50 128 112 142 Q170 154 226 134 Q280 120 320 136 V174 H0 Z" fill="#4a5683"/>' +
      '<path d="M0 162 Q80 148 160 158 T320 154 V174 H0 Z" fill="#3c466e"/>' +
      // 기둥과 7시 30분 시계
      '<rect x="44" y="0" width="30" height="8" fill="#cfc0aa"/><rect x="50" y="0" width="18" height="174" fill="#e4d9c8"/>' + shade('M61 0 H68 V174 H61 Z', 0.12) +
      '<rect x="46" y="168" width="26" height="7" rx="2" fill="#cfc0aa"/>' +
      '<circle cx="59" cy="70" r="13" fill="#7a4a34"/><circle cx="59" cy="70" r="10.4" fill="#fbf4e6"/>' +
      '<path d="M59 61.4 V63 M67.6 70 H66 M59 78.6 V77 M50.4 70 H52" stroke="#5a4040" stroke-width="1" fill="none"/>' +
      '<path d="M59 70 V78 M59 70 L54.6 74.4" stroke="' + INK + '" stroke-width="1.6" fill="none"/><circle cx="59" cy="70" r="1.2" fill="' + INK + '" stroke="none"/>' +
      // 승강장 바닥
      '<rect x="0" y="172" width="320" height="48" fill="#b98c68"/><rect x="0" y="172" width="320" height="4" fill="#dcb892" stroke="none"/>' +
      '<path d="M0 188 H320 M0 204 H320 M40 176 V188 M120 188 V204 M200 176 V188 M280 188 V204 M80 204 V220 M240 204 V220" stroke="#8a6048" stroke-width=".8" opacity=".45" fill="none"/>' +
      // 계단과 난간
      '<path d="M236 174 V162 H252 V150 H268 V138 H284 V126 H300 V114 H320 V174 Z" fill="#cdbca6"/>' +
      '<path d="M236 162 H252 M252 150 H268 M268 138 H284 M284 126 H300 M300 114 H320" stroke="#f2e6d2" stroke-width="2" fill="none"/>' +
      '<path d="M244 136 L320 86" stroke="#6e6478" stroke-width="2.2" fill="none"/><path d="M246 136 V160 M276 116 V140 M306 96 V116" stroke="#6e6478" stroke-width="1.6" fill="none"/>' +
      (today ? DIFF_CANDY_T : DIFF_CANDY_Y) +
      // 벤치
      '<rect x="104" y="132" width="5" height="26" rx="1.5" fill="#7a4a34"/><rect x="163" y="132" width="5" height="26" rx="1.5" fill="#7a4a34"/>' +
      '<rect x="98" y="136" width="76" height="6" rx="2" fill="#a06a48"/><rect x="98" y="145" width="76" height="6" rx="2" fill="#a06a48"/>' +
      '<rect x="94" y="155" width="84" height="7" rx="3" fill="#b67a52"/>' +
      '<rect x="100" y="162" width="5" height="12" rx="1.5" fill="#7a4a34"/><rect x="167" y="162" width="5" height="12" rx="1.5" fill="#7a4a34"/>' +
      (today ? DIFF_GUEST : '') +
      // 가로등
      '<circle cx="206" cy="58" r="30" fill="url(#g-glow)" stroke="none"/>' +
      '<rect x="204" y="62" width="4.4" height="112" fill="#3e3a52"/><path d="M199 175 H213.4 L210.4 166 H202 Z" fill="#3e3a52"/>' +
      '<path d="M199.4 64 H212.8 L210.6 51 H201.6 Z" fill="#3e3a52"/><rect x="202.4" y="53" width="7.6" height="9" rx="1" fill="#ffe6a8" stroke="none"/>' +
      '<path d="M198.6 51.4 L206.2 45 L213.6 51.4 Z" fill="#3e3a52"/>' +
      (today ? DIFF_BIRD : '')
    );
  }
  const PZ_DIFF = {
    vb: '0 0 320 220',
    w: 320,
    h: 220,
    scene: diffScene,
    // 다른 곳 세 군데 (어제 쪽, 오늘 쪽 어느 그림을 눌러도 같은 자리면 정답)
    spots: { candy: [[260, 146, 13]], bird: [[206, 39, 12]], guest: [[136, 143, 19]] },
    trap: [[59, 70, 15]], // 시계
  };

  /* ---------- 2. 숨은 그림 찾기: 한입역 포장마차 안 ---------- */
  const STALL_ITEM = {
    // 무: 유리병 뒤로 반쯤 가려짐
    radish:
      '<path d="M127 62 Q122 48 126 38 Q131 50 130 60 Z" fill="#6f9e5e"/><path d="M131 61 Q136 46 144 42 Q140 54 134 63 Z" fill="#82b06c"/>' +
      '<path d="M125 63 Q115 52 114 44 Q122 50 128 61 Z" fill="#6f9e5e"/>' +
      '<path d="M118 70 Q128 58 140 68 Q144 82 132 92 L124 92 Q114 84 118 70 Z" fill="#f7f3ea"/>' +
      '<path d="M121 68 Q127 64 134 66" stroke="#9cc48a" stroke-width="2" fill="none" opacity=".7"/>',
    // 대파: 국자들 사이에 기대 세움
    leek:
      '<path d="M320 168 L334 116" stroke="#f3f1e4" stroke-width="6.4" fill="none"/><path d="M334 116 L343 84" stroke="#7fae68" stroke-width="5.6" fill="none"/>' +
      '<path d="M343 84 Q344 72 338 64 M343 84 Q350 74 356 70" stroke="#6f9e5a" stroke-width="3.6" fill="none"/>',
    // 다시마: 행주 밑으로 모서리만
    kelp: '<path d="M176 212 Q190 208 202 214 Q210 218 206 226 Q198 230 188 228 Z" fill="#2e4a48"/><path d="M194 216 Q200 220 204 224" stroke="#4a6a62" stroke-width="1" fill="none"/>',
    // 어묵 꼬치: 젓가락 꽂힌 컵 안에
    fishcake:
      '<path d="M183 142 L181 98" stroke="#d8b27a" stroke-width="1.6" fill="none"/>' +
      '<path d="M175 106 Q178 101 181 106 Q184 111 187 106 Q188 112 185 116 Q182 112 179 116 Q176 112 175 106 Z" fill="#e3bd84"/>' +
      '<path d="M175 118 Q178 113 181 118 Q184 123 187 118 Q188 124 185 128 Q182 124 179 128 Q176 124 175 118 Z" fill="#dcb47a"/>',
  };
  const item = (id) => '<g class="pz-item" data-item="' + id + '">' + STALL_ITEM[id] + '</g>';
  function stallScene() {
    let awning = '<rect width="400" height="24" fill="#c8574a"/>';
    for (let x = 20; x < 400; x += 40) awning += '<rect x="' + x + '" y="0" width="20" height="24" fill="#f4e8d6" stroke="none"/>';
    let scallop = 'M0 24';
    for (let x = 0; x < 400; x += 20) scallop += ' Q' + (x + 10) + ' 33 ' + (x + 20) + ' 24';
    const jar = (x, y, w, h, lid, fill) =>
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="#d4e6ea" opacity=".82"/>' +
      '<rect x="' + (x + 1) + '" y="' + (y - 5) + '" width="' + (w - 2) + '" height="6" rx="2" fill="' + lid + '"/>' +
      (fill ? '<rect x="' + (x + 3) + '" y="' + (y + h * 0.45) + '" width="' + (w - 6) + '" height="' + h * 0.48 + '" rx="3" fill="' + fill + '" opacity=".6" stroke="none"/>' : '') +
      '<path d="M' + (x + 5) + ' ' + (y + 4) + ' V' + (y + h - 6) + '" stroke="#fff" stroke-width="2" opacity=".6" fill="none"/>';
    return (
      '<rect width="400" height="260" fill="#ebc196" stroke="none"/>' +
      '<rect y="100" width="400" height="100" fill="#d9a678" opacity=".45" stroke="none"/>' +
      '<circle cx="300" cy="50" r="90" fill="url(#g-glow)" stroke="none"/>' +
      awning + '<path d="' + scallop + ' Z" fill="#c8574a"/>' +
      // 매달린 등불
      '<path d="M300 24 V32" stroke="#6a4a3a" stroke-width="1.4" fill="none"/>' +
      '<rect x="294" y="31" width="12" height="4" rx="1" fill="#3e2a2a"/><ellipse cx="300" cy="46" rx="14" ry="12.6" fill="#d8573f"/>' +
      '<path d="M292 37 Q300 46 292 55 M308 37 Q300 46 308 55" stroke="#a83a2a" stroke-width=".9" fill="none"/>' +
      '<rect x="294" y="57" width="12" height="4" rx="1" fill="#3e2a2a"/>' + light('M290 40 Q294 34 300 34 Q293 38 292 46 Z', 0.4) +
      // 위 선반: 유리병, 그릇
      '<rect x="14" y="92" width="236" height="7" rx="2" fill="#8a5a3e"/><path d="M30 99 V108 L38 99 Z M232 99 V108 L224 99 Z" fill="#7a4a34"/>' +
      jar(26, 64, 24, 28, '#b0705a', '#e2b45e') + jar(62, 60, 22, 32, '#6f8a6a', '#7a5a8a') +
      item('radish') + jar(104, 56, 28, 36, '#b0705a', '#c85a48') +
      '<path d="M152 92 Q152 80 176 80 Q200 80 200 92 Z" fill="#f4ead8"/><path d="M158 80 Q158 70 176 70 Q194 70 194 80 Z" fill="#f4ead8"/>' +
      '<path d="M152 86 H200 M158 76 H194" stroke="#7d9cb2" stroke-width="1.4" fill="none"/>' +
      jar(214, 70, 20, 22, '#6f8a6a', '') +
      // 국자걸이
      '<path d="M266 66 H388" stroke="#6a4a3a" stroke-width="3.2" fill="none"/><circle cx="268" cy="66" r="3" fill="#6a4a3a"/><circle cx="386" cy="66" r="3" fill="#6a4a3a"/>' +
      '<path d="M284 66 Q280 70 284 74 V124" stroke="#9496a4" stroke-width="3" fill="none"/><path d="M274 124 Q284 142 294 124 Z" fill="#a4a6b4"/>' +
      '<path d="M312 66 Q308 70 312 74 V116" stroke="#9496a4" stroke-width="3" fill="none"/><path d="M302 116 Q312 134 322 116 Z" fill="#a4a6b4"/>' +
      item('leek') +
      '<path d="M362 66 Q358 70 362 74 V126" stroke="#b08454" stroke-width="3.4" fill="none"/><ellipse cx="362" cy="134" rx="7" ry="10" fill="#c09464"/>' +
      // 아래 선반: 종이컵, 양파 바구니, 젓가락 컵
      '<rect x="14" y="168" width="236" height="7" rx="2" fill="#8a5a3e"/>' +
      '<path d="M26 168 L30 128 H48 L52 168 Z" fill="#f6efe2"/><path d="M29 140 H49 M28 152 H50" stroke="#d6c8b0" stroke-width="1" fill="none"/><path d="M28.6 129 H49.4" stroke="#c85a48" stroke-width="2.4" fill="none"/>' +
      [[84, 138], [100, 134], [116, 138], [128, 141], [92, 143]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="8.4" fill="#c4886a"/><path d="M' + x + ' ' + (y - 8) + ' V' + (y - 12) + '" stroke="#9a6a4a" stroke-width="1.2" fill="none"/>').join('') +
      '<path d="M70 168 Q68 148 74 144 H136 Q142 148 140 168 Z" fill="#b8895a"/><path d="M72 152 H138 M71 160 H139" stroke="#8a6038" stroke-width="1" fill="none" opacity=".6"/>' +
      '<path d="M180 142 L175 106 M186 142 L188 102 M194 142 L199 106 M197 142 L204 110" stroke="#c9a06c" stroke-width="2.2" fill="none"/>' +
      item('fishcake') +
      '<path d="M172 168 L175 140 H201 L204 168 Z" fill="#7d9cb2"/><path d="M175 147 H201" stroke="#5d7c92" stroke-width="1.4" fill="none"/>' +
      jar(222, 142, 22, 26, '#b0705a', '#e2b45e') +
      // 조리대: 다시마 위에 행주, 김 나는 빈 냄비, 자는 고양이
      '<rect x="0" y="200" width="400" height="60" fill="#9c6646"/><rect x="0" y="200" width="400" height="6" fill="#bc8058" stroke="none"/><path d="M0 232 H400" stroke="#7a4a34" opacity=".4" fill="none"/>' +
      item('kelp') +
      '<path d="M124 206 L190 203 L192 225 L122 228 Z" fill="#eef0f6"/>' +
      '<path d="M134 205 L133 227 M148 204.6 L147.4 226.6 M162 204 L161.6 226 M176 203.6 L176 225.6 M123 214 L191 211 M123 221 L191.6 218.6" stroke="#8aa2cc" stroke-width="1.6" fill="none" opacity=".6"/>' +
      '<path d="M296 150 Q290 140 298 130 Q306 120 298 110 M322 152 Q316 140 324 128" stroke="#ffffff" stroke-width="3" opacity=".4" fill="none"/>' +
      '<path d="M270 168 H350 L346 204 H274 Z" fill="#7c7e8c"/>' + shade('M330 168 H350 L346 204 H330 Z', 0.16) +
      '<rect x="264" y="160" width="92" height="9" rx="3" fill="#9a9caa"/><path d="M262 172 H254 M358 172 H366" stroke="#5a5c68" stroke-width="3.4" fill="none"/>' +
      '<g class="pz-cat">' +
      '<path d="M80 200 Q94 205 84 211 Q64 215 40 209" stroke="#e6a46a" stroke-width="5" fill="none"/>' +
      '<ellipse cx="54" cy="196" rx="30" ry="12.6" fill="#e6a46a"/>' +
      '<path d="M50 186 Q54 192 52 198 M62 186 Q66 192 64 200" stroke="#c97e4a" stroke-width="2" fill="none" opacity=".7"/>' +
      '<path d="M22 186 L21 175 L29 183 Z M34 183 L40 175 L39 186 Z" fill="#e6a46a"/><circle cx="30" cy="192" r="10.4" fill="#e6a46a"/>' +
      '<path d="M24 193 Q26.4 195 28.8 193 M32 193 Q34.4 195 36.8 193" stroke="#5a3a2a" stroke-width=".9" fill="none"/></g>'
    );
  }
  // 쟁반에 놓이는 재료 그림 (0 0 40 40)
  const STALL_ICON = {
    radish:
      '<path d="M18 13 Q14 4 17 1 Q20 7 20 12 Z" fill="#6f9e5e"/><path d="M21 12 Q24 3 30 2 Q27 9 23 14 Z" fill="#82b06c"/>' +
      '<path d="M12 19 Q20 10 28 18 Q31 28 22 37 L19 37 Q10 30 12 19 Z" fill="#f7f3ea"/>',
    leek: '<path d="M8 37 L20 18" stroke="#f3f1e4" stroke-width="5.4" fill="none"/><path d="M20 18 L28 7" stroke="#7fae68" stroke-width="4.8" fill="none"/><path d="M28 7 Q28 2 24 0 M28 7 Q33 3 37 3" stroke="#6f9e5a" stroke-width="3" fill="none"/>',
    kelp: '<path d="M6 16 Q16 8 26 14 Q36 18 34 28 Q24 34 12 30 Q4 26 6 16 Z" fill="#2e4a48"/><path d="M12 18 Q20 22 28 20 M10 24 Q20 28 30 26" stroke="#4a6a62" stroke-width="1.2" fill="none"/>',
    fishcake:
      '<path d="M20 39 V2" stroke="#d8b27a" stroke-width="1.6" fill="none"/>' +
      '<path d="M11 8 Q14 3 17 8 Q20 13 23 8 Q26 3 29 8 Q30 14 27 18 Q24 13 21 18 Q18 23 15 18 Q12 14 11 8 Z" fill="#e3bd84"/>' +
      '<path d="M11 21 Q14 16 17 21 Q20 26 23 21 Q26 16 29 21 Q30 27 27 31 Q24 26 21 31 Q18 36 15 31 Q12 27 11 21 Z" fill="#dcb47a"/>',
  };
  const PZ_STALL = {
    vb: '0 0 400 260',
    w: 400,
    h: 260,
    scene: stallScene,
    icon: (id) => svg('0 0 40 40', STALL_ICON[id] || '', 'pz-ico'),
    items: {
      radish: [[130, 72, 14], [132, 50, 11]],
      leek: [[326, 142, 12], [333, 116, 12], [340, 92, 12], [345, 74, 10]],
      kelp: [[199, 220, 12]],
      fishcake: [[181, 115, 13]],
    },
    trap: [[46, 194, 28]], // 고양이
  };

  /* ---------- 3. 찢어진 엽서: 언덕 위 큰 나무, 연 날리는 아이 둘 (0 0 300 200) ---------- */
  const kid = (x, y, coat, hair, arm) =>
    '<path d="M' + (x - 2.6) + ' ' + (y - 9) + ' V' + y + ' M' + (x + 2.6) + ' ' + (y - 9) + ' V' + y + '" stroke="#4a3a44" stroke-width="2.4" fill="none"/>' +
    '<path d="M' + (x - 6) + ' ' + (y - 8) + ' Q' + (x - 6.6) + ' ' + (y - 22) + ' ' + x + ' ' + (y - 23) + ' Q' + (x + 6.6) + ' ' + (y - 22) + ' ' + (x + 6) + ' ' + (y - 8) + ' Z" fill="' + coat + '"/>' +
    '<path d="' + arm + '" stroke="' + coat + '" stroke-width="2.8" fill="none"/>' +
    '<circle cx="' + x + '" cy="' + (y - 28) + '" r="5" fill="' + SKIN + '"/>' +
    '<path d="M' + (x - 5.2) + ' ' + (y - 28.4) + ' Q' + (x - 5.2) + ' ' + (y - 34) + ' ' + x + ' ' + (y - 34) + ' Q' + (x + 5.2) + ' ' + (y - 34) + ' ' + (x + 5.2) + ' ' + (y - 28.4) + ' Q' + x + ' ' + (y - 31) + ' ' + (x - 5.2) + ' ' + (y - 28.4) + ' Z" fill="' + hair + '"/>';
  function postcardArt() {
    return (
      // 하늘: 파랑에서 아래로 갈수록 옅어지다 언덕 근처에서 살구빛 (두 색을 겹치면 회색이 돼서 그러데이션으로)
      '<defs><linearGradient id="pz-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94bce4"/><stop offset=".5" stop-color="#c6ddf0"/><stop offset=".78" stop-color="#f7e3c8"/></linearGradient></defs>' +
      '<rect width="300" height="200" fill="url(#pz-sky)" stroke="none"/>' +
      '<circle cx="28" cy="24" r="22" fill="#fff4d6" opacity=".35" stroke="none"/><circle cx="28" cy="24" r="11" fill="#fff0c8" stroke="none"/>' +
      '<g fill="#ffffff" stroke="none" opacity=".88"><ellipse cx="150" cy="38" rx="28" ry="9"/><ellipse cx="164" cy="31" rx="15" ry="9"/><ellipse cx="140" cy="33" rx="12" ry="7"/>' +
      '<ellipse cx="262" cy="84" rx="24" ry="7"/><ellipse cx="274" cy="79" rx="12" ry="7"/></g>' +
      '<path d="M112 64 q4 -4 8 0 q4 -4 8 0 M126 74 q3 -3 6 0 q3 -3 6 0" stroke="#5a6488" stroke-width="1.2" fill="none"/>' +
      // 언덕
      '<path d="M0 132 Q70 100 150 118 Q220 134 300 108 V200 H0 Z" fill="#8fbc84"/>' +
      '<path d="M256 112 V128 H280 V112 Z" fill="#f4e6cf"/><path d="M252 113 L268 101 L284 113 Z" fill="#c8675a"/><rect x="265" y="118" width="6" height="10" fill="#8a5a40"/>' +
      '<path d="M0 168 Q90 150 180 164 T300 152 V200 H0 Z" fill="#6f9e6e"/>' +
      '<g stroke="none">' + [[110, 178, '#f6d36a'], [128, 186, '#f4b6c6'], [210, 182, '#f6d36a'], [236, 176, '#ffffff'], [262, 188, '#f4b6c6'], [30, 184, '#f6d36a'], [80, 190, '#ffffff'], [286, 172, '#f6d36a']].map(([x, y, c]) => '<circle cx="' + x + '" cy="' + y + '" r="2.2" fill="' + c + '"/>').join('') + '</g>' +
      // 큰 나무
      '<path d="M58 152 Q61 128 61 104 H70 Q70 128 75 152 Z" fill="#8a5a40"/><path d="M64 116 L50 102 M68 112 L82 98" stroke="#8a5a40" stroke-width="3" fill="none"/>' +
      '<g stroke="none"><circle cx="66" cy="76" r="32" fill="#6c9c62"/><circle cx="42" cy="92" r="20" fill="#7cae70"/><circle cx="92" cy="90" r="22" fill="#5f8e58"/><circle cx="64" cy="50" r="22" fill="#86b878"/></g>' +
      light('M44 70 Q50 44 70 34 Q56 52 54 76 Z', 0.28) +
      // 연과 꼬리, 연줄
      '<path d="M232 66 Q214 110 188 131" stroke="#6a5a5a" stroke-width=".9" fill="none"/>' +
      '<path d="M232 66 Q226 78 234 86 Q242 94 232 104" stroke="#8a3a34" stroke-width="1.1" fill="none"/>' +
      '<path d="M226 76 L230 78 L226 80 Z M240 88 L236 90 L240 92 Z M228 98 L232 100 L228 102 Z" fill="#f2c04a"/>' +
      '<path d="M232 22 L248 44 L232 66 L216 44 Z" fill="#d6483c"/>' + shade('M232 22 L248 44 L232 66 Z', 0.12) +
      '<path d="M232 22 V66 M216 44 H248" stroke="#f6dcc0" stroke-width="1" fill="none" opacity=".8"/>' +
      // 연 날리는 아이 둘
      kid(178, 162, '#f2c04a', '#4a3a3e', 'M182 145 L188 131') +
      kid(152, 168, '#6a8ac0', '#6a4030', 'M156 150 L161 137')
    );
  }
  const PZ_POSTCARD = { w: 300, h: 200, art: postcardArt };

  /* ---------- 4. 할머니의 사진 네 장 (0 0 120 96) ---------- */
  const person = (x, y, coat, hair, o) => {
    const p = o || {};
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + (p.s || 1) + ')">' +
      (p.sit ? '<path d="M-4 -6 H5 V0" stroke="#4a3a44" stroke-width="2" fill="none"/>' : '<path d="M-2.4 -8 V0 M2.4 -8 V0" stroke="#4a3a44" stroke-width="2" fill="none"/>') +
      '<path d="M-5 -6.5 Q-5.6 -18 0 -19 Q5.6 -18 5 -6.5 Z" fill="' + coat + '"/>' +
      (p.arms ? '<path d="' + p.arms + '" stroke="' + coat + '" stroke-width="2.4" fill="none"/>' : '') +
      (p.long ? '<path d="M-4.8 -24 Q-6 -16 -4 -14 M4.8 -24 Q6 -16 4 -14" stroke="' + hair + '" stroke-width="2.4" fill="none"/>' : '') +
      '<circle cx="0" cy="-23" r="4.4" fill="' + SKIN + '"/>' +
      '<path d="M-4.5 -23.4 Q-4.6 -28.4 0 -28.4 Q4.6 -28.4 4.5 -23.4 Q1.4 -26 -4.5 -23.4 Z" fill="' + hair + '"/>' +
      (p.bun ? '<circle cx="0" cy="-28.4" r="2.4" fill="' + hair + '"/>' : '') +
      '</g>'
    );
  };
  const blossoms = (pts) => '<g stroke="none">' + pts.map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 2.2) + '" fill="#f4b6c6"/>').join('') + '</g>';
  const PHOTO = {
    // 봄, 나무를 심던 날
    plant: () =>
      '<rect width="120" height="96" fill="#bfd9ef" stroke="none"/><ellipse cx="90" cy="18" rx="22" ry="6" fill="#ffffff" opacity=".7" stroke="none"/>' +
      '<path d="M0 70 Q60 62 120 70 V96 H0 Z" fill="#9cc48a"/><ellipse cx="60" cy="76" rx="12" ry="3.4" fill="#8a6a4a"/>' +
      '<path d="M60 76 V54 M60 62 L54 57 M60 58 L66 53" stroke="#8a5a40" stroke-width="1.6" fill="none"/>' +
      '<g stroke="none" fill="#8ab878"><ellipse cx="56" cy="60" rx="2.4" ry="1.4"/><ellipse cx="64" cy="56" rx="2.4" ry="1.4"/></g>' +
      blossoms([[54, 56], [66, 52], [60, 52], [57, 61, 1.8]]) +
      '<path d="M47 60 L53 84" stroke="#8a6a4a" stroke-width="1.6" fill="none"/><path d="M50 82 L56 81 L57 88 L52 89 Z" fill="#9a9aa6"/>' +
      person(40, 86, '#5a7ab0', '#3a2a2a', { arms: 'M3 -15 L8 -20 M-3 -15 L7 -12' }) +
      '<path d="M70 66 H78 L76 72 H72 Z" fill="#7aa0c0"/><path d="M70 67 L64 63" stroke="#7aa0c0" stroke-width="1.4" fill="none"/>' +
      person(82, 86, '#e08a9a', '#6a4030', { long: true, arms: 'M-3 -15 L-7 -16' }),
    // 첫걸음
    steps: () =>
      '<rect width="120" height="96" fill="#c6def0" stroke="none"/><ellipse cx="30" cy="20" rx="18" ry="5.4" fill="#ffffff" opacity=".7" stroke="none"/>' +
      '<path d="M0 72 Q60 66 120 72 V96 H0 Z" fill="#a8cc90"/>' +
      '<path d="M86 84 V44 H93 V84 Z" fill="#8a5a40"/>' +
      '<g stroke="none"><circle cx="89" cy="30" r="18" fill="#7cae70"/><circle cx="75" cy="38" r="12" fill="#6c9c62"/><circle cx="103" cy="38" r="12" fill="#86b878"/></g>' +
      blossoms([[80, 26], [94, 20], [100, 34], [84, 40], [72, 34], [92, 32]]) +
      person(30, 88, '#5a7ab0', '#3a2a2a', { s: 0.9, sit: true, arms: 'M4 -14 L11 -12 M3 -12 L10 -9' }) +
      person(52, 88, '#f6d36a', '#7a5a40', { s: 0.6, arms: 'M-4 -15 L-8 -22 M4 -15 L8 -22' }) +
      '<g stroke="none" fill="#f6d36a"><circle cx="14" cy="90" r="1.6"/><circle cx="66" cy="92" r="1.6"/><circle cx="108" cy="88" r="1.6"/></g>',
    // 나무가 지붕을 넘은 해
    roof: () =>
      '<rect width="120" height="96" fill="#b6d2ea" stroke="none"/><rect y="50" width="120" height="30" fill="#f6e0c4" opacity=".35" stroke="none"/>' +
      '<path d="M0 80 Q60 74 120 80 V96 H0 Z" fill="#a4c48c"/>' +
      '<rect x="14" y="54" width="38" height="30" fill="#f4e6cf"/><path d="M10 56 L33 38 L56 56 Z" fill="#b8604e"/>' +
      '<rect x="20" y="62" width="9" height="8" fill="#8fb0cc"/><rect x="36" y="66" width="8" height="18" fill="#8a5a40"/>' +
      '<path d="M76 86 Q78 60 78 42 H85 Q85 60 89 86 Z" fill="#7a4e38"/>' +
      '<g stroke="none"><circle cx="82" cy="28" r="21" fill="#6c9c62"/><circle cx="64" cy="38" r="13" fill="#7cae70"/><circle cx="100" cy="36" r="15" fill="#5f8e58"/><circle cx="82" cy="12" r="11" fill="#86b878"/></g>' +
      blossoms([[70, 22], [90, 14], [96, 30], [78, 34], [62, 36], [104, 42], [84, 4, 1.8]]) +
      person(66, 90, '#7a8ab0', '#e6e2dc') +
      person(92, 90, '#c88a8a', '#e6e2dc', { bun: true }),
    // 오늘
    today: () =>
      '<rect width="120" height="96" fill="#f3b48e" stroke="none"/><rect width="120" height="42" fill="#b48aa8" opacity=".5" stroke="none"/>' +
      '<circle cx="28" cy="60" r="12" fill="#ffe2b0" opacity=".9" stroke="none"/>' +
      '<path d="M0 74 H120 V96 H0 Z" fill="#a8786a"/>' +
      '<path d="M120 8 Q98 14 84 28 M100 14 Q96 6 88 6" stroke="#7a4e38" stroke-width="2.2" fill="none"/>' +
      blossoms([[86, 26, 2.6], [92, 20], [100, 14, 2.6], [108, 10], [90, 8], [96, 22, 1.8]]) +
      '<rect x="48" y="56" width="44" height="3.4" rx="1.2" fill="#a06a48"/><rect x="48" y="61.6" width="44" height="3.4" rx="1.2" fill="#a06a48"/>' +
      '<rect x="44" y="70" width="52" height="4" rx="1.5" fill="#b67a52"/><path d="M48 74 V84 M92 74 V84" stroke="#7a4a34" stroke-width="2" fill="none"/>' +
      person(62, 72, '#9a7aa8', '#e2ded8', { sit: true, bun: true, arms: 'M3 -13 L7 -8' }) +
      '<g stroke="none" fill="#f4b6c6">' +
      [[74, 40, 20], [54, 30, -30], [84, 52, 40], [100, 64, 10], [36, 44, -20], [70, 62, 60]].map(([x, y, r]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="2" ry="1.2" transform="rotate(' + r + ' ' + x + ' ' + y + ')"/>').join('') +
      '</g>',
  };

  const PUZZLE = {
    diff: PZ_DIFF,
    stall: PZ_STALL,
    postcard: PZ_POSTCARD,
    photo: (id) => (PHOTO[id] ? svg('0 0 120 96', PHOTO[id](), 'pz-photo-art') : ''),
    svg,
    brushCircle,
  };

  /* ---------- 역 도장 (승차권) ---------- */
  // 도장 잉크 한 가지 색으로 찍은 작은 그림 (0 0 32 32). 색은 CSS의 --c(STAMPS.color)로 칠해요.
  // 화면(SVG)과 승차권 PNG(캔버스) 양쪽에서 같은 선을 쓰도록 path 목록으로 적어 둬요.
  // w: 선 굵기 (없으면 1.8), fill: 채우기
  const circ = (cx, cy, r) => 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z';
  const STAMP_SHAPES = {
    // 7시 30분에 멈춘 시계
    repeat: [
      { d: circ(16, 16, 10.5) },
      { d: 'M16 7.6v1.8M24.4 16h-1.8M16 24.4v-1.8M7.6 16h1.8', w: 1.5 },
      { d: 'M16 16v6.6M16 16l-4 4', w: 2.2 },
      { d: circ(16, 16, 1.4), fill: true },
    ],
    // 김 나는 컵
    joy: [
      { d: 'M8.6 14.2h12.8l-1.5 10a2 2 0 0 1-2 1.7h-5.8a2 2 0 0 1-2-1.7Z' },
      { d: 'M21.1 16.4h1.5a2.6 2.6 0 0 1 0 5.2h-2.2' },
      { d: 'M12.4 11.4c-1.5-1.7 1.5-2.7 0-4.6M16 11.4c-1.5-1.7 1.5-2.7 0-4.6M19.6 11.4c-1.5-1.7 1.5-2.7 0-4.6', w: 1.5 },
    ],
    // 편지 봉투
    hello: [
      { d: 'M8 9.6h16a1.6 1.6 0 0 1 1.6 1.6v10.4a1.6 1.6 0 0 1-1.6 1.6h-16a1.6 1.6 0 0 1-1.6-1.6v-10.4a1.6 1.6 0 0 1 1.6-1.6Z' },
      { d: 'M7 10.6l9 7 9-7M7 22.4l6.6-6M25 22.4l-6.6-6', w: 1.5 },
    ],
    // 꽃잎
    sunset: [
      { d: 'M16 26.2c-5.4-3.2-8.3-7.8-6.7-12.4 1-2.8 3.4-4.6 5.3-4.2l1.4 2.6 1.4-2.6c1.9-.4 4.3 1.4 5.3 4.2 1.6 4.6-1.3 9.2-6.7 12.4Z' },
      { d: 'M16 24.4c-.4-3.4-.2-6.4.9-9.2', w: 1.3 },
    ],
  };
  // 역마다 도장 색과 찍힌 각도
  const STAMPS = {
    repeat: { color: '#6f7fa0', rot: -9 },
    joy: { color: '#d9824a', rot: 6 },
    hello: { color: '#c8413a', rot: -4 },
    sunset: { color: '#d9798f', rot: 10 },
  };
  function stampIcon(id) {
    const shapes = STAMP_SHAPES[id];
    if (!shapes) return '';
    return (
      '<svg viewBox="0 0 32 32" class="stamp-ico" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      shapes.map((s) => '<path d="' + s.d + '"' + (s.fill ? ' fill="currentColor" stroke="none"' : s.w ? ' stroke-width="' + s.w + '"' : '') + '/>').join('') +
      '</svg>'
    );
  }

  /* =========================================================
     클로즈업 그림 (closeups.js에서 써요). 장면 속 물건을 크게 다시 그린 것
     bg: 그림 뒤 화면 전체 색, art(): 0 0 300 300 SVG 안의 그림
     움직이는 부분에는 class를 붙여 두고 closeups.js가 움직여요
     ========================================================= */
  const CLOSEUP = {
    // 되풀이역: 기둥의 시계. 7시 30분 (시침 225도, 분침 180도)
    clock: {
      bg: 'radial-gradient(ellipse 70% 60% at 50% 42%, #7a86b0 0%, #46527e 55%, #262d52 100%)',
      art: () =>
        '<rect x="104" y="-40" width="92" height="380" fill="#e6dccb"/>' + shade('M170 -40 H196 V340 H170 Z', 0.12) +
        '<path d="M104 -40 V340 M196 -40 V340" fill="none" stroke="#bfb19c" stroke-width="2"/>' +
        '<circle cx="150" cy="150" r="118" fill="#2a1a3a" opacity=".18" stroke="none"/>' +
        '<circle cx="150" cy="146" r="114" fill="#7a4a34"/><circle cx="150" cy="146" r="104" fill="#9a6448" stroke="none"/>' +
        '<circle cx="150" cy="146" r="96" fill="#fbf4e6"/>' +
        light('M74 112 Q92 66 140 54 Q100 78 88 128 Z', 0.45) +
        [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
          .map((a) => '<line x1="150" y1="58" x2="150" y2="' + (a % 90 === 0 ? 72 : 66) + '" stroke="#5a4040" stroke-width="' + (a % 90 === 0 ? 3 : 1.8) + '" transform="rotate(' + a + ' 150 146)"/>')
          .join('') +
        '<g class="cu-hour"><path d="M150 146 L150 98" stroke="' + INK + '" stroke-width="6" stroke-linecap="round" fill="none" transform="rotate(225 150 146)"/></g>' +
        '<g class="cu-minute"><path d="M150 146 L150 70" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="150" cy="70" r="5" fill="none" stroke="' + INK + '" stroke-width="2"/></g>' +
        '<g class="cu-second"><path d="M150 160 L150 62" stroke="#c0473c" stroke-width="1.6" fill="none"/></g>' +
        '<circle cx="150" cy="146" r="6" fill="' + INK + '" stroke="none"/><circle cx="150" cy="146" r="2.4" fill="#d6b05e" stroke="none"/>',
    },
    // 되풀이역: 벤치 위에 두 번 접힌 종이. f0 → f1 → f2 로 펼쳐져요
    paper: {
      bg: 'linear-gradient(180deg, #6a4430 0%, #8a5a40 40%, #6a4430 100%)',
      art: () =>
        [40, 104, 168, 232].map((y) => '<rect x="-20" y="' + y + '" width="340" height="52" rx="6" fill="#a06a48"/>' + light('M-20 ' + (y + 4) + ' H320 V' + (y + 12) + ' H-20 Z', 0.12)).join('') +
        '<g class="cu-f0"><rect x="112" y="112" width="76" height="76" rx="2" fill="#2a1a3a" opacity=".2" stroke="none" transform="translate(5 6)"/>' +
        '<rect x="112" y="112" width="76" height="76" rx="2" fill="#f7eedb"/><path d="M150 112 V188 M112 150 H188" stroke="#d9c8a6" stroke-width="1.6" fill="none"/>' +
        shade('M150 112 H188 V150 H150 Z', 0.06) + '</g>' +
        '<g class="cu-f1"><rect x="80" y="112" width="140" height="76" rx="2" fill="#2a1a3a" opacity=".2" stroke="none" transform="translate(5 6)"/>' +
        '<rect x="80" y="112" width="140" height="76" rx="2" fill="#f7eedb"/><path d="M150 112 V188" stroke="#d9c8a6" stroke-width="1.6" fill="none"/>' +
        '<path d="M92 132 H140 M92 148 H136 M162 132 H208 M162 148 H200 M92 164 H130" stroke="#8a9ab8" stroke-width="1.4" opacity=".5" fill="none"/></g>' +
        '<g class="cu-f2"><rect x="80" y="44" width="140" height="212" rx="2" fill="#2a1a3a" opacity=".2" stroke="none" transform="translate(5 6)"/>' +
        '<rect x="80" y="44" width="140" height="212" rx="2" fill="#f7eedb"/><path d="M150 44 V256 M80 150 H220" stroke="#e2d3b2" stroke-width="1.4" fill="none"/>' +
        [70, 92, 114, 136, 166, 188, 210].map((y, i) => '<path d="M94 ' + y + ' Q120 ' + (y - 3) + ' ' + (150 + (i % 3) * 18) + ' ' + y + '" stroke="#5a6a90" stroke-width="1.6" opacity=".55" fill="none"/>').join('') +
        '<circle cx="196" cy="226" r="16" fill="none" stroke="#c8a070" stroke-width="2" opacity=".35"/></g>',
    },

    // 한입역: 두 사람의 손이 붕어빵 하나를 같이 쥐고 있어요. 쪼개면 머리 쪽(.cu-head)과 꼬리 쪽(.cu-tail)
    pair: {
      bg: 'radial-gradient(ellipse 70% 60% at 50% 42%, #f6c48e 0%, #c27a62 50%, #4a3050 100%)',
      art: () => {
        const seam = 'M151 112 L145 123 L153 134 L145 145 L153 156 L145 167 L151 178';
        return (
          '<g class="cu-steam" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity=".75">' +
          '<path d="M140 104 q-12 -18 2 -34 q14 -14 0 -32"/><path d="M164 106 q-12 -18 2 -34 q14 -14 0 -32"/></g>' +
          '<g class="cu-half cu-head">' +
          '<path d="M-30 214 L62 186 Q80 204 70 230 L-30 262 Z" fill="#e6aab4"/>' + shade('M-30 240 L66 214 Q72 222 70 230 L-30 262 Z', 0.12) +
          '<path d="' + seam + ' Q108 188 74 168 Q50 150 72 128 Q104 106 151 112 Z" fill="#dba25c"/>' +
          light('M80 128 Q104 114 136 116 Q104 122 88 140 Z', 0.35) +
          '<circle cx="90" cy="138" r="6" fill="#5a3020"/><circle cx="88" cy="136" r="1.8" fill="#fff" stroke="none"/>' +
          '<path d="M66 150 q6 4 12 0" stroke="#8a5530" stroke-width="2" fill="none"/>' +
          '<path d="M108 130 q9 7 0 14 M124 126 q9 7 0 14 M124 150 q9 7 0 14 M108 154 q9 7 0 14" stroke="#a8703a" stroke-width="2" fill="none" opacity=".7"/>' +
          '<path class="cu-bean" d="' + seam + '" stroke="#7a2a2a" stroke-width="6" fill="none"/>' +
          '<ellipse cx="88" cy="196" rx="28" ry="21" fill="' + SKIN + '"/><path d="M68 180 q12 -12 28 -6 q12 6 6 16" fill="' + SKIN + '"/>' +
          shade('M62 204 Q88 222 114 200 Q104 218 88 218 Q70 216 62 204 Z', 0.12) +
          '</g>' +
          '<g class="cu-half cu-tail">' +
          '<path d="M330 214 L238 186 Q220 204 230 230 L330 262 Z" fill="#8fb2cc"/>' + shade('M330 240 L234 214 Q228 222 230 230 L330 262 Z', 0.12) +
          '<path d="' + seam + ' Q190 186 214 168 L246 186 Q252 162 240 146 Q254 130 246 108 L214 126 Q190 108 151 112 Z" fill="#d79c56"/>' +
          '<path d="M172 130 q9 7 0 14 M188 128 q9 7 0 14 M172 152 q9 7 0 14 M188 154 q9 7 0 14" stroke="#a8703a" stroke-width="2" fill="none" opacity=".7"/>' +
          '<path d="M222 132 L240 126 M222 160 L240 166" stroke="#a8703a" stroke-width="2" fill="none" opacity=".6"/>' +
          '<path class="cu-bean" d="' + seam + '" stroke="#7a2a2a" stroke-width="6" fill="none"/>' +
          '<ellipse cx="212" cy="196" rx="28" ry="21" fill="' + SKIN + '"/><path d="M232 180 q-12 -12 -28 -6 q-12 6 -6 16" fill="' + SKIN + '"/>' +
          shade('M238 204 Q212 222 186 200 Q196 218 212 218 Q230 216 238 204 Z', 0.12) +
          '</g>' +
          '<path class="cu-crack" d="' + seam + '" stroke="#8a4a2a" stroke-width="1.6" fill="none"/>'
        );
      },
    },

    // 한입역: 동그랗게 말고 자는 고양이. 배 밑으로 종이 귀퉁이(.cu-sheet)가 삐죽
    cat: {
      bg: 'radial-gradient(ellipse 75% 65% at 50% 48%, #c99a6c 0%, #8a5a40 60%, #4a2e22 100%)',
      art: () =>
        [30, 96, 162, 228].map((y) => '<rect x="-20" y="' + y + '" width="340" height="56" rx="6" fill="#a06a48"/>' + light('M-20 ' + (y + 4) + ' H320 V' + (y + 12) + ' H-20 Z', 0.12)).join('') +
        '<g class="cu-sheet"><g transform="rotate(-10 170 190)"><rect x="118" y="152" width="104" height="72" rx="2" fill="#f7eedb"/>' +
        '<path d="M130 172 H206 M130 186 H200 M130 200 H192" stroke="#8a9ab8" stroke-width="1.4" opacity=".5" fill="none"/></g></g>' +
        '<ellipse cx="146" cy="214" rx="96" ry="12" fill="#2a1a3a" opacity=".2" stroke="none"/>' +
        '<path d="M226 180 Q258 196 236 222 Q196 240 120 228" stroke="#e8b878" stroke-width="16" stroke-linecap="round" fill="none"/>' +
        '<ellipse cx="146" cy="164" rx="92" ry="54" fill="#e8b878"/>' +
        '<path d="M130 116 q6 18 0 34 M158 114 q6 18 0 36 M186 120 q6 16 0 32 M212 134 q4 12 0 24" stroke="#c98a4a" stroke-width="5" fill="none" opacity=".8"/>' +
        light('M74 144 Q98 112 146 110 Q104 122 90 152 Z', 0.3) +
        '<g class="cu-ear"><path d="M50 124 L52 86 L82 110 Z" fill="#e8b878"/><path d="M56 116 L58 96 L72 110 Z" fill="#f2c8b0" stroke="none"/></g>' +
        '<path d="M94 108 L114 84 L118 118 Z" fill="#e8b878"/>' +
        '<circle cx="80" cy="148" r="40" fill="#e8b878"/>' +
        '<path d="M58 150 Q66 156 74 150 M88 150 Q96 156 104 150" stroke="' + INK + '" stroke-width="2.2" fill="none"/>' +
        '<path d="M78 162 L84 162 L81 166 Z" fill="#d88a8a" stroke="none"/>' +
        '<path d="M60 164 L36 160 M60 170 L36 174 M102 164 L126 160 M102 170 L126 174" stroke="#7a5a40" stroke-width="1" fill="none"/>' +
        '<g class="cu-zz" fill="#6a5a8a" stroke="none" style="font-family:var(--font-hand)"><text x="112" y="92" font-size="28">z</text><text x="132" y="70" font-size="20">z</text></g>',
    },

    // 안부역: 코르크판에 겹겹이 꽂힌 엽서. 맨 앞 큰 엽서 3장(.cu-card) 뒤에 일기 페이지(.cu-page)
    wall: {
      bg: 'radial-gradient(ellipse 80% 70% at 50% 45%, #c99a6a 0%, #a8764c 60%, #5a3a2a 100%)',
      art: (cu) => {
        const small = [[20, 20, -8, '#eef0f6'], [96, 6, 5, '#f4e6cf'], [196, 14, -4, '#f6dede'], [252, 60, 7, '#eef0f6'], [8, 120, 6, '#f6dede'], [250, 170, -6, '#f4e6cf'], [16, 220, -5, '#f4e6cf'], [110, 250, 4, '#eef0f6'], [206, 246, -7, '#f6dede']];
        const names = (cu && cu.cards) || [];
        const card = (i, rot, fill) =>
          '<g class="cu-card" data-i="' + i + '"><g transform="rotate(' + rot + ' 150 150)">' +
          '<rect x="66" y="88" width="168" height="116" rx="3" fill="#2a1a3a" opacity=".18" stroke="none" transform="translate(4 5)"/>' +
          '<rect x="66" y="88" width="168" height="116" rx="3" fill="' + fill + '"/>' +
          '<rect x="196" y="98" width="28" height="34" fill="none" stroke="#b8a890" stroke-width="1.4" stroke-dasharray="3 3"/>' +
          '<path d="M82 168 H210 M82 186 H196" stroke="#b8a890" stroke-width="1.2" fill="none"/>' +
          '<text x="82" y="146" class="cu-hand" font-size="24">' + escT(names[i] || '') + '</text>' +
          '<circle cx="150" cy="94" r="4" fill="#c8413a"/></g></g>';
        return (
          small.map(([x, y, r, c]) => '<g transform="rotate(' + r + ' ' + (x + 22) + ' ' + (y + 16) + ')"><rect x="' + x + '" y="' + y + '" width="46" height="32" rx="2" fill="' + c + '"/><circle cx="' + (x + 23) + '" cy="' + (y + 4) + '" r="2.4" fill="#5a6a90"/></g>').join('') +
          '<g class="cu-page"><rect x="98" y="86" width="104" height="128" fill="' + '#f1e2c2' + '"/>' +
          [108, 124, 140, 156, 172, 188].map((y) => '<path d="M108 ' + y + ' H192" stroke="#a89878" stroke-width="1" opacity=".5"/>').join('') +
          '<path d="M110 106 Q140 102 176 106 M110 122 Q134 118 166 122 M110 138 Q144 134 184 138" stroke="#4a4030" stroke-width="1.6" fill="none" opacity=".6"/></g>' +
          card(2, 6, '#eef0f6') + card(1, -5, '#f4e6cf') + card(0, 2, '#fbf6ec')
        );
      },
    },

    // 안부역: 공중전화 부스 안. 줄에 매달려 흔들리는 수화기(.cu-receiver), 들면 귀에 댄 수화기(.cu-held)
    phone: {
      bg: 'linear-gradient(180deg, #3a3656 0%, #5c5a7c 55%, #2a2840 100%)',
      art: () =>
        '<path d="M14 -10 V310 M286 -10 V310" stroke="#bf5a50" stroke-width="10" fill="none"/>' +
        '<rect x="44" y="40" width="120" height="164" rx="8" fill="#ece0c4"/>' + shade('M140 40 H164 V204 H140 Z', 0.1) +
        '<rect x="58" y="56" width="92" height="28" rx="4" fill="#56739e"/><rect x="64" y="62" width="80" height="16" rx="2" fill="#9cc0dc" stroke="none"/>' +
        '<g fill="#56739e" stroke="none">' +
        [0, 1, 2].map((r) => [0, 1, 2].map((c) => '<rect x="' + (70 + c * 24) + '" y="' + (98 + r * 22) + '" width="18" height="14" rx="3"/>').join('')).join('') + '</g>' +
        '<rect x="132" y="98" width="10" height="34" rx="3" fill="#2d3a55"/>' +
        '<path class="cu-hook" d="M150 150 H170 V160 H156" stroke="#4a4050" stroke-width="4" fill="none"/>' +
        '<g class="cu-receiver"><path d="M150 168 q-30 20 -6 34 q24 14 -4 30 q-26 16 0 30" stroke="#2d3a55" stroke-width="2.4" fill="none"/>' +
        '<g transform="translate(128 262) rotate(-14)"><rect x="-10" y="0" width="20" height="56" rx="8" fill="#2d3a55"/>' +
        '<ellipse cx="0" cy="2" rx="16" ry="9" fill="#2d3a55"/><ellipse cx="0" cy="54" rx="16" ry="9" fill="#2d3a55"/>' + light('M-6 8 V46', 0.3) + '</g></g>' +
        '<g class="cu-held"><g transform="translate(232 150) rotate(18)"><rect x="-22" y="-80" width="44" height="160" rx="20" fill="#2d3a55"/>' +
        '<ellipse cx="0" cy="-74" rx="36" ry="20" fill="#2d3a55"/><ellipse cx="0" cy="74" rx="36" ry="20" fill="#2d3a55"/>' +
        '<g fill="#56739e" stroke="none">' + [-8, 0, 8].map((dx) => '<circle cx="' + dx + '" cy="-76" r="2.6"/>').join('') + '</g>' +
        light('M-12 -60 V60', 0.25) + '</g></g>',
    },

    // 노을역: 벚나무 가지(.cu-branch), 쏟아지는 꽃잎(.cu-fall), 천천히 내려오는 꽃잎 하나(.cu-one), 손바닥(.cu-palm)
    tree: {
      bg: 'radial-gradient(ellipse 85% 75% at 50% 35%, #fbd2a8 0%, #eca48c 50%, #7a4a5a 100%)',
      art: () => {
        const petal = (x, y, r, s) =>
          '<path transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + (s || 1) + ')" d="M0 8 C-6 4 -7 -3 -3 -7 L0 -4 L3 -7 C7 -3 6 4 0 8 Z" fill="#f4b6c6"/>';
        const cluster = (x, y, k) =>
          '<g stroke="none">' +
          [[0, 0, 13, '#f8d2dc'], [12, -6, 10, '#f4b6c6'], [-11, -5, 10, '#fbe2e8'], [6, 10, 9, '#eeb2c2'], [-7, 9, 8, '#f8d2dc']]
            .map(([dx, dy, r, c]) => '<circle cx="' + (x + dx * k) + '" cy="' + (y + dy * k) + '" r="' + r * k + '" fill="' + c + '"/>')
            .join('') +
          '<circle cx="' + x + '" cy="' + y + '" r="' + 2.6 * k + '" fill="#e07a90"/></g>';
        return (
          '<g class="cu-branch">' +
          '<path d="M-20 150 Q60 128 130 112 Q200 96 320 70" stroke="#6a4436" stroke-width="16" stroke-linecap="round" fill="none"/>' +
          '<path d="M90 120 Q110 80 96 46 M170 102 Q196 130 230 136 M230 86 Q250 52 286 40 M40 140 Q30 180 60 206" stroke="#6a4436" stroke-width="6" stroke-linecap="round" fill="none"/>' +
          cluster(96, 44, 1.4) + cluster(130, 112, 1.2) + cluster(232, 138, 1.3) + cluster(286, 40, 1.2) + cluster(60, 206, 1.3) + cluster(40, 120, 1.1) + cluster(196, 96, 1.1) + cluster(260, 78, 1) +
          '</g>' +
          '<g class="cu-fall">' +
          [[40, 0], [80, 1.1], [120, 0.4], [160, 1.6], [200, 0.8], [240, 0.2], [270, 1.3], [60, 2], [140, 2.4], [220, 1.9], [100, 0.6], [180, 2.8]]
            .map(([x, d], i) => '<g class="cu-p" style="--x:' + x + 'px;--d:' + d + 's">' + petal(0, 0, i * 37, 1.1) + '</g>')
            .join('') +
          '</g>' +
          '<g class="cu-palm"><path d="M90 320 Q86 262 112 244 Q150 224 190 246 Q214 262 208 320 Z" fill="' + SKIN + '"/>' +
          '<path d="M112 244 Q104 226 116 220 Q126 224 126 240 M140 236 Q140 216 152 216 Q160 222 156 238 M168 240 Q172 222 184 224 Q190 232 182 248" fill="' + SKIN + '"/>' +
          shade('M104 268 Q150 286 200 266 Q190 300 150 302 Q112 300 104 268 Z', 0.1) + '</g>' +
          '<g class="cu-one">' + petal(0, 0, 20, 1.8) + '</g>'
        );
      },
    },

    // 노을역: 작은 시계 카드 5장(.cu-cc). 가운데 아래 카드의 뒷면은 일기 페이지
    cards: {
      bg: 'radial-gradient(ellipse 85% 75% at 50% 45%, #f6d6b6 0%, #d8a080 55%, #6a4050 100%)',
      art: (cu) => {
        const backs = (cu && cu.backs) || [];
        const pos = [[96, 78, -4], [204, 74, 3], [60, 200, 3], [150, 206, -2], [240, 198, 5]];
        const PAGE = 3; // 가운데 아래
        let k = 0;
        return (
          '<path d="M20 34 Q150 52 280 30" stroke="#8a6a5a" stroke-width="1.6" fill="none"/><path d="M10 156 Q150 172 290 152" stroke="#8a6a5a" stroke-width="1.6" fill="none"/>' +
          pos
            .map(([x, y, r], i) => {
              const page = i === PAGE;
              const text = page ? '' : backs[k++] || '';
              const lines = wrapKo(text, 7);
              const back = page
                ? '<rect x="-38" y="-48" width="76" height="96" rx="3" fill="#f1e2c2"/>' +
                  [-30, -18, -6, 6, 18, 30].map((yy) => '<path d="M-28 ' + yy + ' H28" stroke="#a89878" stroke-width=".9" opacity=".55"/>').join('') +
                  '<path d="M-26 -22 Q0 -25 22 -22 M-26 -10 Q-4 -13 16 -10 M-26 2 Q2 -1 24 2" stroke="#4a4030" stroke-width="1.4" fill="none" opacity=".6"/>'
                : '<rect x="-38" y="-48" width="76" height="96" rx="3" fill="#fff6e8"/>' +
                  '<text text-anchor="middle" class="cu-hand" font-size="12.5">' +
                  lines.map((ln, j) => '<tspan x="0" y="' + (-((lines.length - 1) * 15) / 2 + j * 15 + 4) + '">' + escT(ln) + '</tspan>').join('') +
                  '</text>';
              const h = (i * 47) % 360;
              return (
                '<g class="cu-cc" data-i="' + i + '" data-x="' + x + '" data-y="' + y + '"' + (page ? ' data-page="1"' : '') + ' transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' +
                '<path d="M0 -62 V-48" stroke="#8a6a5a" stroke-width="1.2"/><circle cx="0" cy="-62" r="3" fill="#c8413a"/>' +
                '<g class="cu-flipper">' +
                '<g class="cu-face-front"><rect x="-38" y="-48" width="76" height="96" rx="3" fill="#fbf4e6"/>' +
                '<circle cx="0" cy="-6" r="24" fill="#fff" stroke="#7a4a34" stroke-width="3"/>' +
                '<path d="M0 -6 L0 -22 M0 -6 L' + (Math.sin((h * Math.PI) / 180) * 12).toFixed(1) + ' ' + (-6 - Math.cos((h * Math.PI) / 180) * 12).toFixed(1) + '" stroke="' + INK + '" stroke-width="2.4" fill="none"/>' +
                '<path d="M-22 30 H22 M-16 38 H16" stroke="#c8b8a0" stroke-width="1.4"/></g>' +
                '<g class="cu-face-back">' + back + '</g>' +
                '</g></g>'
              );
            })
            .join('')
        );
      },
    },
  };

  /* =========================================================
     시점 연출 그림 (cinema.js에서 써요). 주인공 눈으로 보는 장면
     ========================================================= */
  const MY_SLEEVE = '#1f2740'; // 내 소매: 짙은 남색
  const COAT = '#34497e'; // 차장 외투
  // 내 손 하나 (v5): 짙은 남색 소매 끝에서 올라와 물건의 아래 모서리를 쥔 손. 손등이 보이고 엄지는 물건 앞쪽으로.
  // x, y = 손등 아래 가운데, rot = 기울기, flip = 오른손 (그리지 않은 기본은 왼손: 엄지가 오른쪽)
  const myHand = (x, y, rot, flip, sleeve) =>
    '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ')' + (flip ? ' scale(-1 1)' : '') + '">' +
    '<path d="M-24 34 L-34 320 H34 L24 34 Q0 27 -24 34 Z" fill="' + (sleeve || MY_SLEEVE) + '"/>' + // 소매는 화면 아래 밖까지
    '<path d="M-25 34 Q0 26 25 34 L26 46 Q0 38 -26 46 Z" fill="#2c3658" stroke="none"/>' +
    '<path d="M-20 36 Q-25 14 -17 -2 Q-9 -16 5 -15 Q18 -12 21 2 Q24 20 20 36 Q0 42 -20 36 Z" fill="' + SKIN + '"/>' +
    '<path d="M-13 -5 Q-3 -9 9 -7" stroke="rgba(160, 110, 96, .35)" stroke-width="1.4" fill="none"/>' +
    '<path d="M16 4 Q27 -3 30 -13 Q30 -19 25 -19 Q20 -10 12 -5 Z" fill="' + SKIN + '"/>' +
    shade('M8 10 Q18 8 20 30 Q10 36 0 35 Q10 26 8 10 Z', 0.12) +
    light('M-15 2 Q-12 -9 -3 -11 Q-9 -3 -11 8 Z', 0.3) +
    '</g>';
  const CINE = {
    // 두 손 (0 0 400 300, 아래쪽 기준). kind: hold(두 손으로 물건을 쥠, 물건은 cinema.js가 사이에 둠) / reach(오른손을 앞으로 뻗음) / grab(차장의 손을 잡음)
    hands(kind) {
      if (kind === 'reach') return svg('0 0 400 300', myHand(250, 150, -14, false), 'cn-hands-art');
      if (kind === 'grab')
        return svg(
          '0 0 400 300',
          // 차장의 손 (위에서 내려옴, 금빛 소맷부리) + 그 손을 잡은 내 손
          '<g transform="translate(200 96) rotate(180)"><path d="M-30 160 L-22 34 Q0 24 22 34 L30 160 Z" fill="' + COAT + '"/><path d="M-23 40 Q0 30 23 40" stroke="#d6b05e" stroke-width="3" fill="none"/>' +
            '<path d="M-20 34 Q-24 6 -14 -14 Q0 -24 14 -14 Q22 6 18 34 Q0 40 -20 34 Z" fill="' + SKIN_SH + '"/></g>' +
            myHand(206, 150, -4, false) +
            '<path d="M180 106 Q200 96 222 108" stroke="' + SKIN + '" stroke-width="10" stroke-linecap="round" fill="none"/>',
          'cn-hands-art'
        );
      // 두 손이 화면 아래 양쪽 모서리에서 올라와 물건의 아래 두 모서리를 쥐어요
      return svg('0 0 400 300', myHand(70, 196, 18, false) + myHand(330, 196, -18, true), 'cn-hands-art');
    },
    // 차장 전신 (0 0 100 240), 얼굴 크게 (가슴 위로)
    conductor: (o) => svg('0 0 100 240', CHARS.conductor(o), 'cn-fig'),
    // 차장 뒷모습 (0 0 100 240): 문턱에 선 모습. 모자 없이 (눌린 머리), 두 팔은 몸 옆에
    conductorBack: () => {
      const C = '#34497e';
      const D = '#25355f';
      const H = '#9a8c86';
      return svg(
        '0 0 100 240',
        legs('#28304f', '#4a3a36') +
          torso(C, 178) +
          '<path d="M50 60 V181" fill="none" stroke="' + D + '" stroke-width="1"/>' +
          '<path d="M36.5 55 L44 53.5 L44 56.5 L37 58 Z M63.5 55 L56 53.5 L56 56.5 L63 58 Z" fill="#d6b05e" stroke="none" opacity=".85"/>' +
          armL(C) + handAt(31.5, 126.5) + armR(C) + handAt(68.5, 126.5) +
          '<path d="M45 44 V55 H55 V44 Z" fill="' + SKIN_SH + '"/>' +
          '<ellipse cx="37" cy="36" rx="2.2" ry="3.4" fill="' + SKIN + '"/><ellipse cx="63" cy="36" rx="2.2" ry="3.4" fill="' + SKIN + '"/>' +
          '<path d="M36.4 40 Q35 19.4 50 18.6 Q65 19.4 63.6 40 Q61 47.6 50 48 Q39 47.6 36.4 40 Z" fill="' + H + '"/>' +
          '<path d="M50.4 19.6 Q52.6 16.4 56.2 17.2 Q58.8 18 58.4 20.4 Q54.8 19.2 50.4 19.6 Z M41.8 21.4 Q42.2 18.2 45.4 18.2 Q47.6 18.4 47.4 20 Q44.6 19.8 41.8 21.4 Z" fill="#a8998f"/>' +
          '<path d="M37 27.6 Q50 24.4 63 27.6" stroke="#7a6c66" stroke-width=".7" fill="none" opacity=".35"/>' +
          light('M40 26 Q44 21 50 20.4 Q45 23 42 28 Z', 0.22),
        'cn-fig'
      );
    },
    face: (o) => svg('14 2 72 78', CHARS.conductor(o), 'cn-face-art'),
    // 기차 문 한 짝 (0 0 200 600). 작은 유리창은 뚫려 있어서 뒤가 보여요
    doorLeaf: (side) =>
      svg(
        '0 0 200 600',
        '<path fill-rule="evenodd" d="M0 0 H200 V600 H0 Z M48 70 Q48 56 62 56 H138 Q152 56 152 70 V232 Q152 246 138 246 H62 Q48 246 48 232 Z" fill="#7c5848"/>' +
          // 나무 결: 가는 세로줄 몇 가닥 (유리창은 피해서)
          '<g fill="none" stroke="#5c3c30" stroke-width="1.6" opacity=".32" stroke-linecap="round">' +
          '<path d="M20 8 Q22 300 19 592"/><path d="M33 8 Q31 300 34 592"/><path d="M167 8 Q169 300 166 592"/><path d="M180 8 Q178 300 181 592"/>' +
          '<path d="M64 262 Q66 420 63 588"/><path d="M84 262 Q82 420 85 588"/><path d="M104 262 Q106 420 103 588"/><path d="M124 262 Q122 420 125 588"/><path d="M144 262 Q146 420 143 588"/>' +
          '</g>' +
          '<rect x="6" y="6" width="188" height="588" rx="4" fill="none" stroke="#5a3a30" stroke-width="5" opacity=".55"/>' +
          '<rect x="30" y="300" width="140" height="240" rx="6" fill="none" stroke="#5a3a30" stroke-width="3" opacity=".45"/>' +
          // 유리창: 맑게 (뒤가 비쳐 보이고, 반사광 두 줄)
          '<path d="M48 70 Q48 56 62 56 H138 Q152 56 152 70 V232 Q152 246 138 246 H62 Q48 246 48 232 Z" fill="#e4eef6" fill-opacity=".1" stroke="#c9a66a" stroke-width="4"/>' +
          '<path d="M62 66 L96 66 L62 118 Z" fill="#ffffff" fill-opacity=".2" stroke="none"/>' +
          '<path d="M140 196 L140 236 L114 236 Z" fill="#ffffff" fill-opacity=".1" stroke="none"/>' +
          '<rect x="' + (side === 'l' ? 168 : 18) + '" y="300" width="14" height="110" rx="7" fill="#c9a66a"/>' +
          light('M10 10 H40 V590 H10 Z', 0.06) +
          shade('M160 10 H190 V590 H160 Z', 0.1),
        'cn-door-art'
      ),
    // 객차 끝 미닫이 문 (둥근 유리창, '3' 번호판). .cn-slide 문짝이 옆으로 열려요 (0 0 160 400)
    cabinDoor: () =>
      svg(
        '0 0 160 400',
        '<rect x="10" y="30" width="140" height="370" fill="#2a2230"/>' + // 열리면 보이는 어두운 통로
          '<g class="cn-slide"><rect x="14" y="34" width="132" height="366" rx="4" fill="#7a5848"/>' +
          '<path fill-rule="evenodd" d="M14 34 H146 V400 H14 Z M80 74 m-34 0 a34 34 0 1 0 68 0 a34 34 0 1 0 -68 0 Z" fill="#6a4a40" stroke="none"/>' +
          '<circle cx="80" cy="74" r="34" fill="#cfe0ee" fill-opacity=".16" stroke="#c9a66a" stroke-width="4"/>' +
          '<rect x="124" y="190" width="10" height="70" rx="5" fill="#c9a66a"/>' +
          '<rect x="30" y="150" width="100" height="220" rx="5" fill="none" stroke="#5a3a30" stroke-width="2" opacity=".5"/></g>' +
          '<rect x="0" y="22" width="160" height="12" fill="#5a3a30"/><rect x="2" y="30" width="10" height="370" fill="#5a3a30"/><rect x="148" y="30" width="10" height="370" fill="#5a3a30"/>' +
          '<rect x="62" y="0" width="36" height="22" rx="3" fill="#f4e6c8"/><text x="80" y="17" text-anchor="middle" font-size="16" fill="#5a3a30">3</text>',
        'cn-cabin-door'
      ),
    // 객차 오른쪽 끝: 창문 하나 더와 커튼 (0 0 200 400)
    sideWindow: () =>
      svg(
        '0 0 200 400',
        '<path d="M30 300 V110 Q30 60 100 60 Q170 60 170 110 V300 Z" fill="#6a4a3a"/>' +
          '<path d="M42 292 V114 Q42 72 100 72 Q158 72 158 114 V292 Z" fill="#232454"/>' +
          '<path d="M42 292 V200 Q100 170 158 200 V292 Z" fill="#2e3166" stroke="none"/>' +
          '<path d="M128 104 A18 18 0 1 0 140 136 A14 14 0 1 1 128 104 Z" fill="#fbefc8" stroke="none"/>' +
          '<g fill="#ffe6a8" stroke="none" opacity=".8"><circle cx="70" cy="230" r="2.4"/><circle cx="98" cy="246" r="1.8"/><circle cx="132" cy="236" r="2.2"/></g>' +
          '<path d="M100 72 V292 M42 182 H158" stroke="#6a4a3a" stroke-width="5" fill="none"/>' +
          '<rect x="22" y="296" width="156" height="12" rx="4" fill="#a07254"/>' +
          '<g transform="translate(140 40) scale(1.1 1.05)">' + CURTAIN.replace(/<\/?svg[^>]*>/g, '') + '</g>',
        'cn-side-window'
      ),
    // 내려다본 무릎: 빈 일기장 (0 0 400 300, 화면을 채우도록 잘라 써요)
    lap: () =>
      svg(
        '0 0 400 300',
        '<rect x="-40" y="-40" width="480" height="380" fill="#8e4650"/>' +
          '<path d="M-40 -40 H440 V60 Q200 90 -40 60 Z" fill="#6e3640" opacity=".6"/>' +
          '<path d="M40 320 Q30 170 120 130 Q170 116 196 150 L200 320 Z" fill="#3a3a52"/>' +
          '<path d="M360 320 Q370 170 280 130 Q230 116 204 150 L200 320 Z" fill="#34344c"/>' +
          light('M70 300 Q64 190 120 148 Q90 190 92 300 Z', 0.12) +
          '<g transform="rotate(-6 200 190)"><rect x="118" y="132" width="164" height="118" rx="6" fill="#7a4a36"/>' +
          '<rect x="118" y="132" width="16" height="118" fill="#5a3426" stroke="none"/>' +
          '<path d="M240 132 V268 L246 260 L252 268 V132" fill="#c8473c" stroke="none"/>' +
          '<rect x="150" y="160" width="90" height="26" rx="3" fill="#e8d6b0" opacity=".8"/>' +
          light('M138 140 H272 V152 H138 Z', 0.12) + '</g>',
        'cn-lap'
      ),
    // 어두운 객차 통로 (0 0 400 300). .cn-rows가 앞으로 다가오며 걷는 느낌
    aisle: () =>
      svg(
        '0 0 400 300',
        '<rect x="-60" y="-40" width="520" height="380" fill="#1c1626"/>' +
          '<path d="M140 120 H260 L420 320 H-20 Z" fill="#2a2030"/>' + // 바닥
          '<path d="M150 120 H250 L262 108 H138 Z" fill="#241c2c" stroke="none"/>' +
          '<g fill="#ffe0a0" stroke="none" opacity=".5"><circle cx="200" cy="70" r="4"/><circle cx="200" cy="30" r="7"/><circle cx="200" cy="-20" r="11"/></g>' +
          '<circle cx="200" cy="40" r="60" fill="url(#g-glow)" stroke="none" opacity=".35"/>' +
          '<g class="cn-rows">' +
          [0, 1, 2, 3]
            .map((i) => {
              const s = 0.4 + i * 0.32;
              const y = 120 + i * 34;
              const lx = 140 - 60 * s;
              const rx = 260 + 60 * s - 44 * s;
              return (
                '<rect x="' + lx.toFixed(1) + '" y="' + (y - 40 * s).toFixed(1) + '" width="' + (44 * s).toFixed(1) + '" height="' + (60 * s).toFixed(1) + '" rx="' + 10 * s + '" fill="#6e3640"/>' +
                '<rect x="' + rx.toFixed(1) + '" y="' + (y - 40 * s).toFixed(1) + '" width="' + (44 * s).toFixed(1) + '" height="' + (60 * s).toFixed(1) + '" rx="' + 10 * s + '" fill="#6a3440"/>'
              );
            })
            .join('') +
          '</g>',
        'cn-aisle-art'
      ),
    // 3호차 창가 자리에서 잠든 손님 (0 0 100 240): 다른 인물과 같은 그림체·비율 (CHARS.passenger). 뒤의 객차는 cinema.js가 오프닝과 같은 객차를 깔아요
    passenger: () => svg('0 0 100 240', CHARS.passenger(), 'cn-fig cn-passenger-art'),
    // 머리에 씌워 주는 모자를 아래에서 올려다본 안쪽 (0 0 300 170): 남색 테두리, 가죽 땀받이 띠와 바늘땀, 어두운 안감과 작은 상표, 앞쪽 챙의 밑면
    capLining: () =>
      svg(
        '0 0 300 170',
        '<ellipse cx="150" cy="78" rx="146" ry="74" fill="' + COAT + '"/>' +
          '<ellipse cx="150" cy="80" rx="131" ry="62" fill="#7a5038"/>' +
          '<ellipse cx="150" cy="80" rx="123" ry="56" fill="none" stroke="#e8c89a" stroke-width="1.6" stroke-dasharray="5 6" opacity=".45"/>' +
          '<ellipse cx="150" cy="83" rx="113" ry="49" fill="#1f2748"/>' +
          light('M64 76 Q110 40 206 42 Q128 54 82 88 Z', 0.12) +
          '<rect x="133" y="62" width="34" height="15" rx="2" fill="#e8d6b0" opacity=".85" transform="rotate(-3 150 70)"/>' +
          '<path d="M140 68 H160 M143 72 H157" stroke="#9a8460" stroke-width="1.2" opacity=".7"/>' +
          '<path d="M14 104 Q150 178 286 104 Q272 152 150 166 Q28 152 14 104 Z" fill="#1c2440"/>' +
          shade('M30 120 Q150 170 270 120 Q262 150 150 162 Q38 150 30 120 Z', 0.2),
        'cn-lining-art'
      ),

    /* ---- 엔딩 A: 같이 내리기 ---- */
    // 문 옆 벽의 놋쇠 고리만 크게 (0 0 400 300). 모자는 capSide()를 따로 올려 위에서 내려와 걸리게 해요. 팔·사람은 안 나와요
    hookClose: () =>
      svg(
        '0 0 400 300',
        '<rect x="-20" y="-20" width="440" height="340" fill="#9a6444"/>' +
          [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => '<path d="M' + (8 + i * 48) + ' -20 V320" stroke="#86553a" stroke-width="4" fill="none"/>').join('') +
          shade('M-20 -20 H420 V40 Q200 70 -20 40 Z', 0.2) +
          '<circle cx="230" cy="70" r="170" fill="url(#g-glow)" stroke="none" opacity=".35"/>' +
          light('M60 -20 H100 V320 H60 Z', 0.08) +
          // 놋쇠 고리 (판, 굽은 팔, 동그란 끝)
          shade('M212 92 Q226 128 254 150 Q238 160 214 146 Z', 0.12) +
          '<ellipse cx="200" cy="96" rx="15" ry="23" fill="#b8904a"/>' +
          '<ellipse cx="200" cy="96" rx="9" ry="15" fill="#d6b05e" stroke="none" opacity=".55"/>' +
          '<circle cx="200" cy="84" r="2.6" fill="#7a5a2a" stroke="none"/><circle cx="200" cy="108" r="2.6" fill="#7a5a2a" stroke="none"/>' +
          '<path d="M200 112 V136 Q200 164 220 164 Q234 162 234 152" fill="none" stroke="#c9a66a" stroke-width="10" stroke-linecap="round"/>' +
          '<path d="M197 116 V134" fill="none" stroke="#fff3dc" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>' +
          '<circle cx="234" cy="150" r="7" fill="#d6b05e"/>',
        'cn-hookclose'
      ),
    // 옆에서 본 차장 모자 (0 0 120 80). 걸리는 자리(정수리 안쪽)가 (60, 10)
    capSide: () =>
      svg(
        '0 0 120 80',
        '<path d="M14 52 Q12 12 60 8 Q108 12 106 52 Z" fill="' + COAT + '"/>' +
          '<rect x="12" y="44" width="96" height="14" rx="4" fill="#25355f"/>' +
          '<path d="M14 51 H106" stroke="#d6b05e" stroke-width="2" fill="none"/>' +
          '<path d="M8 58 Q60 76 114 58 Q108 70 60 74 Q14 70 8 58 Z" fill="#1c2440"/>' +
          '<circle cx="60" cy="28" r="7" fill="#d6b05e" stroke="none"/>' +
          light('M24 44 Q26 18 56 12 Q34 24 32 44 Z', 0.24),
        'cn-capside'
      ),
    // 차장이 쥔 은색 표 펀치 (0 0 240 160): 짙은 남색 소매 끝 + 손 하나, 몸에 맞는 크기. 찍는 끝이 (44, 84):
    // CSS가 이 점을 표의 구멍 자리에 맞춰요. 소매는 오른쪽 화면 밖으로 이어져요
    puncher: () =>
      svg(
        '0 0 240 160',
        '<path d="M176 64 L330 52 L330 124 L176 108 Q168 86 176 64 Z" fill="' + COAT + '"/>' +
          '<path d="M176 64 Q168 86 176 108 L188 108 Q180 86 188 64 Z" fill="#25355f" stroke="none"/>' +
          '<path d="M182 66 Q176 86 182 106" stroke="#d6b05e" stroke-width="2.4" fill="none" opacity=".8"/>' +
          '<path d="M150 78 Q118 72 80 77" stroke="#9aa1ae" stroke-width="10" stroke-linecap="round" fill="none"/>' +
          '<path d="M150 98 Q118 104 82 93" stroke="#868c99" stroke-width="10" stroke-linecap="round" fill="none"/>' +
          '<rect x="30" y="66" width="54" height="14" rx="5" fill="#c3c8d2"/>' +
          '<rect x="30" y="90" width="54" height="12" rx="5" fill="#aab0bc"/>' +
          '<rect x="40" y="78" width="8" height="9" rx="2" fill="#5a606e"/>' +
          '<circle cx="82" cy="85" r="7" fill="#6f7686"/>' +
          light('M34 68 H80 V72 H34 Z', 0.45) +
          '<path d="M140 68 Q130 70 128 82 Q126 98 134 106 Q150 114 166 108 Q178 98 177 82 Q174 66 158 64 Q147 63 140 68 Z" fill="' + SKIN + '"/>' +
          '<path d="M134 77 Q140 75 147 78 M132 88 Q139 86 147 89 M134 99 Q140 98 147 100" stroke="rgba(160, 110, 96, .4)" stroke-width="1.6" fill="none"/>' +
          shade('M160 70 Q176 76 176 92 Q172 104 160 108 Q168 92 160 70 Z', 0.14) +
          light('M136 72 Q140 68 148 68 Q140 74 138 84 Z', 0.3),
        'cn-punch-art'
      ),
    // 승강장에서 뒤돌아본 기차 (0 0 400 300): 불 켜진 빈 객차 두 칸, 열린 문 안 고리에 걸린 모자
    // .ts-door(문짝)와 .ts-train(기차 전체)은 CSS가 움직여요. 하늘은 CSS 그러데이션
    trainSide: () => {
      const win = (x) =>
        '<rect x="' + x + '" y="112" width="30" height="36" rx="6" fill="#ffe0a0"/>' +
        '<path d="M' + (x + 4) + ' 148 V138 Q' + (x + 4) + ' 131 ' + (x + 11) + ' 131 H' + (x + 19) + ' Q' + (x + 26) + ' 131 ' + (x + 26) + ' 138 V148 Z" fill="#c07078" stroke="none" opacity=".75"/>' +
        light('M' + (x + 3) + ' 115 H' + (x + 13) + ' L' + (x + 3) + ' 128 Z', 0.4);
      const spill = (x) => '<path d="M' + (x - 4) + ' 254 H' + (x + 34) + ' L' + (x + 44) + ' 276 H' + (x + 4) + ' Z" fill="#ffe0a0" stroke="none" opacity=".16"/>';
      const car = (x, body) =>
        '<path d="M' + x + ' 96 Q' + (x + 123) + ' 70 ' + (x + 246) + ' 96 Z" fill="#d9ae5f"/>' +
        '<rect x="' + x + '" y="92" width="246" height="134" rx="12" fill="' + body + '"/>' +
        '<path d="M' + (x + 6) + ' 200 H' + (x + 240) + '" fill="none" stroke="#d6b05e" stroke-width="3"/>' +
        '<circle cx="' + (x + 60) + '" cy="234" r="13" fill="#3d3040"/><circle cx="' + (x + 190) + '" cy="234" r="13" fill="#3d3040"/>';
      return svg(
        '0 0 400 300',
        '<circle cx="300" cy="200" r="110" fill="url(#g-glow)" stroke="none" opacity=".7"/>' +
          '<path d="M-20 204 Q40 188 100 198 Q170 182 240 196 Q310 184 420 200 V236 H-20 Z" fill="#5a4672" stroke="none"/>' +
          '<path d="M30 204 v-14 h10 v-8 h8 v22 M300 200 v-18 h12 v18 M330 202 v-10 h8 v10" fill="#4a3a62" stroke="none"/>' +
          '<rect x="-20" y="234" width="440" height="20" fill="#4a3a4a"/><path d="M-20 240 H420" stroke="#8a7a92" stroke-width="2" fill="none"/>' +
          '<g class="ts-train">' +
          car(-60, '#8a5a78') + [-40, 0, 40, 80, 130].map(win).join('') +
          '<rect x="186" y="186" width="10" height="12" fill="#3d3040"/>' +
          car(196, '#45598c') + [300, 340, 380].map(win).join('') +
          // 열린 문 안쪽: 불 켜진 벽, 놋쇠 고리에 걸린 모자
          '<rect x="208" y="104" width="40" height="122" rx="3" fill="#f0c88c" stroke="#2e3d66" stroke-width="2.4"/>' +
          '<path d="M210 196 H246" stroke="#c8946a" stroke-width="2" fill="none"/>' +
          '<circle cx="224" cy="114" r="2.4" fill="#b8904a" stroke="none"/><path d="M224 116 V121 Q224 126 229 126" stroke="#a07a3a" stroke-width="1.8" fill="none"/>' +
          '<g transform="rotate(-6 228 131)"><path d="M218 136 Q218 123 228 122 Q238 123 238 136 Z" fill="' + COAT + '"/>' +
          '<rect x="217.6" y="133" width="20.8" height="4" rx="1.4" fill="#25355f"/>' +
          '<path d="M216 137 Q228 142 240 137 Q238 141 228 142 Q218 141 216 137 Z" fill="#1c2440"/>' +
          '<circle cx="228" cy="128" r="1.8" fill="#d6b05e" stroke="none"/></g>' +
          '<g class="ts-door"><path fill-rule="evenodd" d="M208 107 Q208 104 211 104 H245 Q248 104 248 107 V223 Q248 226 245 226 H211 Q208 226 208 223 Z M216 119 Q216 112 223 112 H233 Q240 112 240 119 V143 Q240 150 233 150 H223 Q216 150 216 143 Z" fill="#3b4d7c"/>' +
          '<path d="M216 119 Q216 112 223 112 H233 Q240 112 240 119 V143 Q240 150 233 150 H223 Q216 150 216 143 Z" fill="#fff2d6" fill-opacity=".22" stroke="#d6b05e" stroke-width="1.6"/>' +
          '<rect x="241" y="164" width="3.6" height="22" rx="1.8" fill="#d6b05e" stroke="none"/></g>' +
          [-40, 0, 40, 80, 130, 300, 340, 380].map(spill).join('') +
          '</g>' +
          // 내가 선 승강장
          '<path d="M-20 252 H420 V320 H-20 Z" fill="#a8927e"/>' +
          '<path d="M-20 252 H420" stroke="#e6d2b0" stroke-width="3" fill="none"/>' +
          '<path d="M-20 262 H420" stroke="#e8c060" stroke-width="2.4" stroke-dasharray="12 7" fill="none" opacity=".8"/>' +
          light('M-20 270 H420 V300 H-20 Z', 0.1),
        'cn-train-side'
      );
    },
    // 해 뜨는 쪽으로 나란히 걸어가는 두 사람의 뒷모습 (0 0 400 300). 하늘은 CSS 그러데이션
    backView: () => {
      const S = '#2a1e34';
      return svg(
        '0 0 400 300',
        '<g class="bv-sun"><circle cx="200" cy="186" r="120" fill="url(#g-glow)" stroke="none"/><circle cx="200" cy="186" r="30" fill="#fff2cc" stroke="none"/></g>' +
          '<path d="M-20 188 Q60 168 130 182 Q200 172 270 184 Q340 166 420 186 V204 H-20 Z" fill="#a06e88" stroke="none" opacity=".9"/>' +
          '<path d="M-20 198 Q200 186 420 198 V320 H-20 Z" fill="#4a3550"/>' +
          '<path d="M190 194 H210 L300 320 H100 Z" fill="#7a5a6e" stroke="none"/>' +
          '<path d="M197 194 H203 L232 320 H168 Z" fill="#f6c89a" stroke="none" opacity=".28"/>' +
          '<g stroke="none" opacity=".75">' +
          [[150, 236, '#f0b6c4'], [140, 262, '#f6e2a8'], [126, 290, '#fbf6ee'], [252, 240, '#cdbcea'], [264, 266, '#f0b6c4'], [280, 292, '#f6e2a8'], [160, 214, '#fbf6ee'], [242, 216, '#f6e2a8']]
            .map(([x, y, c]) => '<circle cx="' + x + '" cy="' + y + '" r="' + (2 + (y - 200) / 30) + '" fill="' + c + '"/>')
            .join('') +
          '</g>' +
          // 길게 늘어진 그림자 (해를 등지고 이쪽으로)
          '<path d="M177 252 L150 320 H190 L186 252 Z" fill="#1e1428" stroke="none" opacity=".45"/>' +
          '<path d="M215 252 L220 320 H262 L228 252 Z" fill="#1e1428" stroke="none" opacity=".45"/>' +
          '<g class="bv-pair">' +
          // 나 (왼쪽): 손은 몸 옆에
          '<g class="bv-me"><rect x="176" y="232" width="4.4" height="20" rx="2" fill="' + S + '"/><rect x="183" y="232" width="4.4" height="20" rx="2" fill="' + S + '"/>' +
          '<path d="M171 238 Q170 210 181.6 205 Q193 210 192 238 Z" fill="' + S + '"/>' +
          '<path d="M171.6 212 Q169 222 170.4 232 M191.6 212 Q194 222 192.6 232" stroke="' + S + '" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
          '<circle cx="181.6" cy="197" r="8" fill="' + S + '"/>' +
          '<path d="M173 216 Q175 207 181.6 205 M175 192 Q177 189.4 181 189" stroke="#ffd9a0" stroke-width="1.1" fill="none" opacity=".7"/></g>' +
          // 차장 (오른쪽, 한 뼘 떨어져. 조금 더 큼, 긴 외투, 모자 없이 눌린 머리)
          '<g class="bv-cond"><rect x="215" y="234" width="4.4" height="18" rx="2" fill="' + S + '"/><rect x="222" y="234" width="4.4" height="18" rx="2" fill="' + S + '"/>' +
          '<path d="M209 242 Q208 204 220.6 198 Q233 204 232 242 Z" fill="' + S + '"/>' +
          '<path d="M209.4 206 Q206.6 220 208 234 M231.8 206 Q234.6 220 233.2 234" stroke="' + S + '" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
          '<circle cx="220.6" cy="189.6" r="7.6" fill="' + S + '"/>' +
          '<circle cx="216.4" cy="184.4" r="2.6" fill="' + S + '"/><circle cx="222.4" cy="183" r="2.6" fill="' + S + '"/>' +
          '<path d="M211 214 Q213 202 220.6 198 M214 186 Q216 182.4 220 182" stroke="#ffd9a0" stroke-width="1.1" fill="none" opacity=".7"/></g>' +
          '</g>',
        'cn-back-view'
      );
    },
  };

  // 차장 모자 (엔딩 B의 명찰)
  const capIcon = () =>
    svg(
      '0 0 40 26',
      '<path d="M5 15 Q4 3 20 2 Q36 3 35 15 Z" fill="#34497e"/><rect x="4.6" y="12.4" width="30.8" height="5" rx="1.6" fill="#25355f"/>' +
        '<path d="M5.6 14.9 H34.4" fill="none" stroke="#d6b05e" stroke-width=".9"/><path d="M4 17.4 Q20 23 36 17.4 Q34 21 20 22 Q6 21 4 17.4 Z" fill="#1c2440"/>' +
        '<circle cx="20" cy="8" r="2.4" fill="#d6b05e" stroke="none"/>',
      'cap-icon'
    );

  /* ---------- 역마다 배웅 (main.js의 depart) ---------- */
  // 역을 떠날 때 그 역 사람이 손을 흔들어요: 장면 속 그림을 손 흔드는 모습으로 바꿔요. [찾을 곳, 새 그림]
  const WAVERS = {
    repeat: ['.prop-sweeper svg', () => figure('sweeper', '', ' data-who="역무원"', { wave: true })],
    joy: ['.prop-stall svg.stall', () => stall({ wave: true })],
    hello: ['.prop-mailman svg', () => figure('mailman', '', ' data-who="우체부"', { wave: true })],
    sunset: ['.prop-granny svg', () => grannyBench({ wave: true })],
  };
  function wave(id, root) {
    const w = WAVERS[id];
    const el = w && (root || document).querySelector(w[0]);
    if (!el) return false;
    el.outerHTML = w[1]();
    return true;
  }

  /* ---------- 화면에 채워 넣기 ---------- */
  function fill(sel, html) {
    const el = document.querySelector(sel);
    if (el) el.innerHTML = html;
  }

  function init() {
    setTextures();
    fill('.stars', twinkles());
    fill('#motes', motes());
    fill('#w-moon', MOON);
    fill('#w-far', strip(FAR_TILE, 4));
    fill('#w-near', strip(NEAR_TILE, 4));
    fill('#curtain-l', CURTAIN);
    fill('#curtain-r', CURTAIN);
    fill('#sconce-l', SCONCE);
    fill('#sconce-r', SCONCE);
    fill('#sill-cup', CUP);
    fill('#sill-plant', PLANT);
    fill('#sill-book', BOOK);
    fill('#rack', RACK);
    fill('#st-moon', MOON);
    fill('#st-hills', strip(FAR_TILE, 4));
    fill('#st-house', ST_HOUSE);
    fill('#wall-l', PAINTING);
    fill('#wall-r', ROUTE);
    fill('#lamp-l', LAMPPOST);
    fill('#lamp-r', LAMPPOST);
    fill('#canopy-lights', strip(GARLAND_TILE, 24));
    fill('#actor', figure('conductor', 'actor-art'));
    fill('#t-moon', MOON);
    fill('#t-hills', '<div class="t-far">' + strip(FAR_TILE, 4) + '</div><div class="t-near">' + strip(NEAR_TILE, 4) + '</div>');
    fill('#t-train', titleTrain() + '<span class="puff" style="--d:0s"></span><span class="puff" style="--d:.7s"></span><span class="puff" style="--d:1.4s"></span>');
    fill('#t-sparkles', twinkles());
    fill('#t-motes', motes());
    fill('#e-stars', twinkles());
    fill('#e-moon', MOON);
    fill('#e-hills', strip(FAR_TILE, 4));
    fill('#e-train', titleTrain());
    fill('#e-motes', motes());
  }

  window.ART = { init, portrait, figure, clock: CLOCK, props: PROPS, stamps: STAMPS, stampShapes: STAMP_SHAPES, stampIcon, puzzle: PUZZLE, capIcon, closeup: CLOSEUP, cine: CINE, wave };
})();
