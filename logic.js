// 화면과 무관한 계산·검사.
const L = (() => {
  const MAX = 1e12;
  const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const totals = (records) => ({ count: records.length, sum: records.reduce((s, r) => s + r.amount, 0) });
  // 쉼표·공백은 허용, 그 밖의 글자·음수·소수는 null. 빈 값은 ''.
  function parseAmount(text) {
    const s = String(text).replace(/[,\s원]/g, '');
    if (s === '') return '';
    if (!/^\d+$/.test(s)) return null;
    const n = Number(s);
    return n <= MAX ? n : null;
  }
  const isText = (v) => typeof v === 'string';
  const isEvent = (e) => !!e && isText(e.id) && e.id !== '' && isText(e.title) && e.title.trim() !== ''
    && (e.type === '축의' || e.type === '조의') && isText(e.date) && /^\d{4}-\d{2}-\d{2}$/.test(e.date);
  const isRecord = (r) => !!r && isText(r.id) && r.id !== '' && isText(r.eventId) && isText(r.name) && r.name.trim() !== ''
    && Number.isInteger(r.amount) && r.amount >= 0 && r.amount <= MAX
    && typeof r.wreath === 'boolean' && typeof r.visited === 'boolean' && isText(r.memo)
    && (r.transfer === undefined || typeof r.transfer === 'boolean');
  const cleanEvent = (e) => ({ id: e.id, title: e.title, type: e.type, date: e.date });
  const cleanRecord = (r) => ({ id: r.id, eventId: r.eventId, name: r.name, amount: r.amount, wreath: r.wreath, visited: r.visited, memo: r.memo, ...(r.transfer ? { transfer: true } : {}) });
  const isSent = (x) => !!x && isText(x.id) && x.id !== '' && isText(x.name) && x.name.trim() !== ''
    && (x.type === '축의' || x.type === '조의') && isText(x.date) && /^\d{4}-\d{2}-\d{2}$/.test(x.date)
    && Number.isInteger(x.amount) && x.amount >= 0 && x.amount <= MAX
    && typeof x.wreath === 'boolean' && typeof x.visited === 'boolean' && isText(x.memo);
  const cleanSent = (x) => ({ id: x.id, name: x.name, type: x.type, date: x.date, amount: x.amount, wreath: x.wreath, visited: x.visited, memo: x.memo });

  // 이름별로 받은 돈과 보낸 돈을 모은다. type 은 '축의' | '조의' | null(전체).
  function compare(events, records, sent, type = null) {
    const eventOf = new Map(events.map((e) => [e.id, e]));
    const people = new Map();
    const of = (name) => {
      const key = name.trim();
      if (!people.has(key)) people.set(key, { name: key, received: [], sent: [] });
      return people.get(key);
    };
    for (const r of records) {
      const e = eventOf.get(r.eventId);
      if (e && (!type || e.type === type)) of(r.name).received.push({ ...r, type: e.type, date: e.date, title: e.title });
    }
    for (const x of sent) if (!type || x.type === type) of(x.name).sent.push(x);
    const sum = (list) => list.reduce((s, x) => s + x.amount, 0);
    const list = [...people.values()].map((p) => {
      const got = sum(p.received);
      const gave = sum(p.sent);
      const diff = got - gave;
      const status = !p.sent.length ? 'onlyReceived' : !p.received.length ? 'onlySent' : diff > 0 ? 'more' : diff < 0 ? 'less' : 'even';
      return { ...p, got, gave, diff, status };
    }).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    const got = list.reduce((s, p) => s + p.got, 0);
    const gave = list.reduce((s, p) => s + p.gave, 0);
    return { people: list, got, gave, diff: got - gave };
  }

  const sameName = (records, name) => records.filter((r) => r.name.trim() === name.trim());

  const makeBackup = (events, records, sent = []) => JSON.stringify({ app: 'condolence-ledger', version: 2, events, records, sent }, null, 2);

  // 하나라도 형식이 틀리면 전체를 거부한다. existingEventIds 는 이 기기에 이미 있는 행사.
  function parseBackup(text, existingEventIds = []) {
    let d;
    try { d = JSON.parse(text); } catch { throw new Error('bad-json'); }
    // 1판 백업에는 보낸 내역이 없다
    if (d && d.version === 1) d.sent = [];
    if (!d || d.app !== 'condolence-ledger' || (d.version !== 1 && d.version !== 2) || ![d.events, d.records, d.sent].every(Array.isArray)) throw new Error('bad-format');
    if (!d.events.every(isEvent) || !d.records.every(isRecord) || !d.sent.every(isSent)) throw new Error('bad-item');
    for (const list of [d.events, d.records, d.sent]) {
      if (new Set(list.map((x) => x.id)).size !== list.length) throw new Error('duplicate-id');
    }
    const ids = new Set([...existingEventIds, ...d.events.map((e) => e.id)]);
    if (!d.records.every((r) => ids.has(r.eventId))) throw new Error('orphan-record');
    return { events: d.events.map(cleanEvent), records: d.records.map(cleanRecord), sent: d.sent.map(cleanSent) };
  }

  // fresh: 새 항목, changed: id 는 같고 내용이 다른 항목. 같은 내용은 제외.
  function diff(current, incoming, clean) {
    const map = new Map(current.map((x) => [x.id, JSON.stringify(clean(x))]));
    return {
      fresh: incoming.filter((x) => !map.has(x.id)),
      changed: incoming.filter((x) => map.has(x.id) && map.get(x.id) !== JSON.stringify(x)),
    };
  }
  return { newId, totals, parseAmount, isEvent, isRecord, cleanEvent, cleanRecord, isSent, cleanSent, compare, sameName, makeBackup, parseBackup, diff };
})();
