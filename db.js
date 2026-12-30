// 저장소. 맥에서는 serve.py 가 data/ledger.json 파일에, 휴대폰(배포판)에서는 기기 안 IndexedDB 에 저장한다.
// 총액은 저장하지 않는다.
const DB = (() => {
  let db;
  let file = false;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);

  async function load() {
    const r = await fetch('api/data', { cache: 'no-store' });
    if (!r.ok) throw new Error('file');
    return r.json();
  }
  // 최신 파일을 읽어 고친 뒤 저장한다. 다른 창이 먼저 저장했으면 다시 한다.
  async function change(edit) {
    for (let i = 0; i < 5; i++) {
      const data = await load();
      edit(data);
      const r = await fetch('api/data', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Ledger': '1' }, body: JSON.stringify(data) });
      if (r.ok) return;
      if (r.status !== 409) break;
    }
    throw new Error('file');
  }
  const upsert = (list, obj) => {
    const i = list.findIndex((x) => x.id === obj.id);
    if (i < 0) list.push(obj); else list[i] = obj;
  };

  async function open(name = 'condolence-ledger') {
    if (local) {
      const r = await fetch('api/data', { cache: 'no-store' });
      if (r.ok) { file = true; return; }
      if (r.status !== 404) throw new Error('file'); // 파일이 깨졌으면 빈 화면으로 넘어가지 않는다
    }
    await openIdb(name);
  }
  function openIdb(name) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, 2);
      req.onupgradeneeded = (e) => {
        if (e.oldVersion < 1) {
          req.result.createObjectStore('events', { keyPath: 'id' });
          req.result.createObjectStore('records', { keyPath: 'id' }).createIndex('eventId', 'eventId');
        }
        if (e.oldVersion < 2) req.result.createObjectStore('sent', { keyPath: 'id' });
      };
      // 새 판이 열리려 하면 이 연결을 닫아 막지 않는다
      req.onsuccess = () => { db = req.result; db.onversionchange = () => db.close(); resolve(); };
      req.onerror = () => reject(req.error);
    });
  }
  // fn 안의 요청을 한 트랜잭션으로 처리하고, 완료된 뒤에 결과를 돌려준다.
  function run(stores, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const req = fn((s) => tx.objectStore(s));
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
  const idbAll = (store) => run([store], 'readonly', (s) => s(store).getAll());
  const idbGet = (store, id) => run([store], 'readonly', (s) => s(store).get(id));
  const idbPut = (store, obj) => run([store], 'readwrite', (s) => { s(store).put(obj); });
  const idbDel = (store, id) => run([store], 'readwrite', (s) => { s(store).delete(id); });
  const idbRecordsOf = (eventId) => run(['records'], 'readonly', (s) => s('records').index('eventId').getAll(eventId));
  const idbDeleteEvent = (id) => run(['events', 'records'], 'readwrite', (s) => {
    s('events').delete(id);
    s('records').index('eventId').openKeyCursor(IDBKeyRange.only(id)).onsuccess = (e) => {
      const c = e.target.result;
      if (c) { s('records').delete(c.primaryKey); c.continue(); }
    };
  });
  const idbPutMany = (events, records, sent) => run(['events', 'records', 'sent'], 'readwrite', (s) => {
    events.forEach((e) => s('events').put(e));
    records.forEach((r) => s('records').put(r));
    sent.forEach((x) => s('sent').put(x));
  });
  const close = () => db && db.close();

  const all = async (store) => (file ? (await load())[store] : idbAll(store));
  const get = async (store, id) => (file ? (await load())[store].find((x) => x.id === id) : idbGet(store, id));
  const put = (store, obj) => (file ? change((d) => upsert(d[store], obj)) : idbPut(store, obj));
  const del = (store, id) => (file ? change((d) => { d[store] = d[store].filter((x) => x.id !== id); }) : idbDel(store, id));
  const recordsOf = async (eventId) => (file ? (await load()).records.filter((r) => r.eventId === eventId) : idbRecordsOf(eventId));
  const deleteEvent = (id) => (file ? change((d) => {
    d.events = d.events.filter((e) => e.id !== id);
    d.records = d.records.filter((r) => r.eventId !== id);
  }) : idbDeleteEvent(id));
  const putMany = (events, records, sent = []) => (file ? change((d) => {
    events.forEach((x) => upsert(d.events, x));
    records.forEach((x) => upsert(d.records, x));
    sent.forEach((x) => upsert(d.sent, x));
  }) : idbPutMany(events, records, sent));
  return { open, close, all, get, put, del, recordsOf, deleteEvent, putMany, get mode() { return file ? 'file' : 'idb'; } };
})();
