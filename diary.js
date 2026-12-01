/* =========================================================
   밤기차 일기 — 일기장 저장 (diary.js)
   플레이어가 쓴 글은 이 브라우저의 localStorage에만 저장돼요.
   서버로 보내는 코드는 어디에도 없어요.
   ========================================================= */

const Diary = {
  key: 'nightTrainDiary',
  data: null,

  endKey: 'nightTrainEndings',

  // 발표 모드(?demo=1)는 실제 일기장과 따로 저장해요
  init(demo) {
    this.key = demo ? 'nightTrainDiary_demo' : 'nightTrainDiary';
    this.endKey = demo ? 'nightTrainEndings_demo' : 'nightTrainEndings';
    this.data = this.load();
  },

  // stamps: 받은 역 도장 (장 id 목록), puzzles: { 장 id: 'solved' | 'skipped' }
  // previous: 두 번째 탑승에서 지난번 답 { answers, date }, hintSeen: 첫 안내 쪽지를 봤는지, date: 이번 탑승 날짜
  blank() {
    return { version: 3, progress: 0, answers: {}, found: [], stamps: [], puzzles: {}, finished: false, previous: null, hintSeen: false, date: '' };
  },

  load() {
    try {
      const raw = window.localStorage.getItem(this.key);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          const data = Object.assign(this.blank(), d, {
            version: 3,
            progress: Math.max(0, Math.floor(Number(d.progress)) || 0),
            answers: d.answers && typeof d.answers === 'object' ? Object.assign({}, d.answers) : {},
            found: Array.isArray(d.found) ? d.found : [],
            stamps: Array.isArray(d.stamps) ? d.stamps.filter((s) => typeof s === 'string') : [],
            puzzles: d.puzzles && typeof d.puzzles === 'object' && !Array.isArray(d.puzzles) ? Object.assign({}, d.puzzles) : {},
            previous:
              d.previous && typeof d.previous === 'object' && d.previous.answers && typeof d.previous.answers === 'object'
                ? { answers: Object.assign({}, d.previous.answers), date: String(d.previous.date || '') }
                : null,
            hintSeen: !!d.hintSeen,
            date: typeof d.date === 'string' ? d.date : '',
          });
          if (!Array.isArray(d.stamps)) this.giveStampsBefore(data, data.progress);
          return data;
        }
      }
    } catch (e) {
      /* 저장소를 못 쓰는 환경이면 이번 플레이만 기억해요 */
    }
    return this.blank();
  },

  // 예전(v1) 저장 데이터에는 도장이 없어요. 이미 지나온 역의 도장은 받은 걸로 쳐요.
  giveStampsBefore(data, chapterIndex) {
    if (typeof CHAPTERS === 'undefined') return;
    CHAPTERS.slice(0, chapterIndex).forEach((ch) => {
      ch.beats.forEach((b) => {
        if (b.t === 'stamp' && b.station && !data.stamps.includes(b.station)) data.stamps.push(b.station);
      });
    });
  },

  save() {
    try {
      window.localStorage.setItem(this.key, JSON.stringify(this.data));
    } catch (e) {
      /* 무시 */
    }
  },

  reset() {
    this.data = this.blank();
    try {
      window.localStorage.removeItem(this.key);
    } catch (e) {
      /* 무시 */
    }
  },

  // 답: undefined = 아직 안 물어봄, null = 비워 둠, 문자열/객체 = 답
  getAnswer(key) {
    return this.data.answers[key];
  },
  setAnswer(key, value) {
    this.data.answers[key] = value;
    this.save();
  },
  wasAsked(key) {
    return Object.prototype.hasOwnProperty.call(this.data.answers, key);
  },
  isAnswered(v) {
    if (v === undefined || v === null) return false;
    if (typeof v === 'object') return !!(String(v.to || '').trim() || String(v.line || '').trim());
    return String(v).trim() !== '';
  },

  addFound(id) {
    if (!this.data.found.includes(id)) {
      this.data.found.push(id);
      this.save();
    }
  },
  hasFound(id) {
    return this.data.found.includes(id);
  },

  // 역 도장
  addStamp(id) {
    if (!this.data.stamps.includes(id)) {
      this.data.stamps.push(id);
      this.save();
    }
  },
  hasStamp(id) {
    return this.data.stamps.includes(id);
  },

  // 퍼즐 결과: 'solved' = 풀었음, 'skipped' = 건너뜀 (건너뛰어도 도장은 받아요)
  setPuzzle(id, result) {
    this.data.puzzles[id] = result === 'solved' ? 'solved' : 'skipped';
    this.save();
  },
  getPuzzle(id) {
    return this.data.puzzles[id];
  },

  // 본 엔딩 ('a' 같이 내리기, 'b' 차장 넘겨받기). 일기와 따로 저장해서 일기장을 지워도 남아요
  endings() {
    try {
      const v = JSON.parse(window.localStorage.getItem(this.endKey) || '[]');
      return Array.isArray(v) ? v.filter((x) => x === 'a' || x === 'b') : [];
    } catch (e) {
      return [];
    }
  },
  addEnding(id) {
    const seen = this.endings();
    if (seen.includes(id)) return;
    seen.push(id);
    try {
      window.localStorage.setItem(this.endKey, JSON.stringify(seen));
    } catch (e) {
      /* 무시 */
    }
  },

  setProgress(chapterIndex) {
    this.data.progress = chapterIndex;
    this.save();
  },
  hasProgress() {
    return this.data.progress > 0 || Object.keys(this.data.answers).length > 0;
  },
};
