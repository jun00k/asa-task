// 記録をこの端末の中（localStorage）に保存する。最初の1回だけ12項目を入れる。
const store = (() => {
  const KEY = 'asa-task:v1';
  const FIRST = ['布団の中で、ストーブのスイッチの場所を見る', 'スイッチを押せるところまで体を動かす', 'スイッチに「おはよう」と話しかける', 'ストーブのスイッチを押す', '暖まったら、布団の中で上半身を起こす', '着替える', '1階におりる', 'トイレに行く', '水か白湯をひと口飲む', '散歩に出かける', '狂言のお稽古', '玄関前掃除'];
  const SOJI = ['掃除する場所をひとつだけ決める', 'タイマーを15分にセットする', 'ゴミをひとつ拾って捨てる', '出しっぱなしの物をひとつ戻す', 'タイマーが鳴るまで続ける', '鳴ったら、途中でもおしまい'];
  const MOVE = ['動きやすい服に着替える', '立って背伸びをひとつ', 'タイマーを押す', '好きな動きをひとつ', '鳴ったらおしまい、水をひと口'];
  const READ = ['本を手に取る', '座る場所を決める', 'タイマーを押す', '1行だけ読む', '鳴ったら、しおりをはさむ'];
  const ADDED = { soji: [SOJI, 's'], move: [MOVE, 'm'], read: [READ, 'r'], memo: [[], 'o'] };
  const seed = (list, p) => Object.fromEntries(list.map((t, i) => [p + String(i + 1).padStart(2, '0'), { t, o: i + 1 }]));
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const pair = (tasks, days) => isObj(tasks) && isObj(days)
    && Object.values(tasks).every(t => isObj(t) && typeof t.t === 'string' && Number.isFinite(t.o))
    && Object.entries(days).every(([k, d]) => /^\d{4}-\d\d-\d\d$/.test(k) && isObj(d) && isObj(d.done));
  // 朝以外のページは後から加わったので、無い記録（前の版・前の控え）も正しいものとして読む
  const valid = s => isObj(s) && pair(s.tasks, s.days) && Object.keys(ADDED).every(p => s[p + 'Tasks'] === undefined && s[p + 'Days'] === undefined || pair(s[p + 'Tasks'], s[p + 'Days']));
  const full = s => {
    const o = { ...s };
    for (const [p, a] of Object.entries(ADDED)) if (!o[p + 'Tasks']) { o[p + 'Tasks'] = seed(...a); o[p + 'Days'] = {}; }
    return o;
  };
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) ? merge(isObj(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };
  const listeners = [];
  const read = () => {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return full({ tasks: seed(FIRST, 't'), days: {} });
    const s = JSON.parse(raw);
    if (!valid(s)) throw new Error('記録を読めません');
    return full(s);
  };
  const tell = () => listeners.forEach(f => f());
  const write = s => { localStorage.setItem(KEY, JSON.stringify(s)); tell(); };
  const change = f => { const s = read(); f(s); write(s); };
  const doc = path => {
    const [c, id] = path.split('/');
    return {
      id,
      async set(d) { change(s => { s[c][id] = d; }); },
      async update(d) { change(s => { if (!s[c][id]) throw { code: 'invalid_argument' }; s[c][id] = merge(s[c][id], d); }); },
      async delete() { change(s => { delete s[c][id]; }); }
    };
  };
  const collection = c => ({
    doc: () => doc(c + '/n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
    onSnapshot(next, fail) {
      const f = () => { try { const all = read()[c]; const docs = Object.keys(all).map(id => ({ id, data: () => all[id] })); next({ docs, empty: !docs.length, metadata: { fromCache: false } }); } catch (e) { fail(e); } };
      listeners.push(f); f();
    }
  });
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) tell(); });
  return { doc, collection, read, valid, replace: write };
})();
