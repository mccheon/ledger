// ② 입력: 이름을 넣으면 입력항목이 보이고, 이미 있는 이름이면 기존 값을 불러온다.
(() => {
  const { h, route, go, header } = App;

  async function entry(eventId, recordId) {
    const event = await DB.get('events', decodeURIComponent(eventId));
    if (!event) return null;
    const records = await DB.recordsOf(event.id);
    const fixed = recordId ? records.find((r) => r.id === decodeURIComponent(recordId)) : null;
    if (recordId && !fixed) return null;

    let current = fixed; // 수정 중인 기록. null 이면 새 기록
    let asNew = false;   // 같은 이름이 있어도 새 사람으로 추가
    let choosing = false; // 동명이인 중 아직 고르지 않음
    let busy = false;
    const back = `#/event/${encodeURIComponent(event.id)}`;

    const name = h('input', { type: 'text', id: 'name', maxLength: 40, autocomplete: 'off', oninput: () => { asNew = false; if (!fixed) match(); show(); } });
    const { input: amount, chips, set: setAmount } = App.amountField();
    const wreath = App.toggle([T.no, T.yes], false);
    const visited = App.toggle([T.noVisit, T.visit], false);
    const memo = h('input', { type: 'text', id: 'memo', maxLength: 100, autocomplete: 'off' });
    // 계좌이체는 금액과 메모만 입력한다
    const extra = h('div', { class: 'fields' },
      h('span', { class: 'label' }, T.wreath), wreath.el,
      h('span', { class: 'label' }, T.visited), visited.el);
    const way = App.toggle([`💵 ${T.direct}`, `🏦 ${T.transfer}`], false, (transfer) => { extra.hidden = transfer; });
    way.el.classList.add('way');
    const notice = h('div', { 'aria-live': 'polite' });
    const error = h('p', { class: 'error', 'aria-live': 'polite' });
    const remove = h('button', { type: 'button', class: 'danger', onclick: async () => {
      const target = current;
      if (!(await App.confirmBox(T.confirmDelRecord, T.del))) return;
      await DB.del('records', target.id);
      go(back);
    } }, T.del);
    const saveButton = h('button', { type: 'button', class: 'primary', onclick: save }, T.save);
    const fields = h('div', {},
      h('span', { class: 'label' }, T.way), way.el,
      h('label', { for: 'amount' }, T.amount), chips, amount,
      extra,
      h('label', { for: 'memo' }, T.memo), memo);
    fields.className = 'fields';

    function fill(r) {
      setAmount(r ? F.digits(r.amount) : '');
      wreath.set(r ? r.wreath : false);
      visited.set(r ? r.visited : false);
      memo.value = r ? r.memo : '';
      way.set(!!(r && r.transfer));
      extra.hidden = way.get();
    }
    const addOther = () => h('button', { type: 'button', class: 'plain', onclick: () => {
      asNew = true; current = null; choosing = false; fill(null); notice.replaceChildren(); show();
    } }, T.addOther);
    function pick(r, others) {
      current = r; choosing = false; fill(r);
      (others || []).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === r.id)));
      notice.replaceChildren(h('div', { class: 'notice' }, T.existing), ...(others || []), addOther());
      show();
    }
    function match() {
      if (current) { current = null; fill(null); } // 불러온 값은 이름이 바뀌면 비운다
      choosing = false;
      notice.replaceChildren();
      const found = name.value.trim() ? L.sameName(records, name.value) : [];
      if (found.length === 1) pick(found[0]);
      else if (found.length > 1) {
        choosing = true;
        const list = found.map((r) => h('button', { type: 'button', class: 'card', onclick: () => pick(r, list) },
          `${r.name} · ${r.memo || '메모 없음'} · ${F.won(r.amount)}`, App.marks(r)));
        list.forEach((b, i) => { b.dataset.id = found[i].id; });
        notice.replaceChildren(h('div', { class: 'notice' }, T.sameName), ...list, addOther());
      }
    }
    function show() {
      fields.hidden = !name.value.trim() || choosing;
      remove.hidden = !current;
    }

    async function save() {
      if (busy) return;
      if (!name.value.trim()) { error.textContent = T.errName; return; }
      if (choosing) { error.textContent = T.sameName; return; }
      const n = L.parseAmount(amount.value);
      if (n === '') { error.textContent = T.errEmptyAmount; return; }
      if (n === null) { error.textContent = T.errAmount; return; }
      busy = true;
      try {
        await DB.put('records', { id: current ? current.id : L.newId(), eventId: event.id, name: name.value.trim(), amount: n,
          wreath: !way.get() && wreath.get(), visited: !way.get() && visited.get(), memo: memo.value.trim(),
          ...(way.get() ? { transfer: true } : {}) });
        go(back);
      } catch { error.textContent = T.errStore; busy = false; }
    }

    if (fixed) { name.value = fixed.name; fill(fixed); }
    show();
    return [
      header(event.title, { back, sub: T.subEntry, badge: T.badgeEntry }),
      h('div', {}, h('label', { for: 'name' }, T.name), name),
      notice, fields, error, remove, saveButton,
    ];
  }
  route(/^\/event\/([^/]+)\/add$/, (e) => entry(e));
  route(/^\/event\/([^/]+)\/r\/([^/]+)$/, (e, r) => entry(e, r));
})();
