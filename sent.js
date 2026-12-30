// ⑥ 보낸 내역 입력·수정
(() => {
  const { h, route, go, header } = App;

  async function form(id, presetName) {
    const old = id ? await DB.get('sent', decodeURIComponent(id)) : null;
    if (id && !old) return null;
    const [events, records] = await Promise.all([DB.all('events'), DB.all('records')]);
    const back = '#/compare';
    let type = old ? old.type : T.wedding;
    let busy = false;

    const name = h('input', { type: 'text', id: 'name', maxLength: 40, autocomplete: 'off', value: old ? old.name : presetName ? decodeURIComponent(presetName) : '', oninput: () => hint() });
    const kinds = [T.wedding, T.funeral].map((k) => h('button', { type: 'button', 'aria-pressed': String(k === type),
      onclick: () => { type = k; kinds.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === k))); } }, k));
    const { input: amount, chips, set: setAmount } = App.amountField();
    const date = h('input', { type: 'date', id: 'date', value: old ? old.date : F.today() });
    const wreath = App.toggle([T.no, T.yes], old ? old.wreath : false);
    const visited = App.toggle([T.noVisit, T.visit], old ? old.visited : false);
    const memo = h('input', { type: 'text', id: 'memo', maxLength: 100, autocomplete: 'off', value: old ? old.memo : '' });
    const notice = h('div', { 'aria-live': 'polite' });
    const error = h('p', { class: 'error', 'aria-live': 'polite' });
    if (old) setAmount(F.digits(old.amount));

    // 얼마를 보낼지 참고할 수 있게, 이 이름에게 받은 내역을 보여준다
    function hint() {
      const person = L.compare(events, records, []).people.find((p) => p.name === name.value.trim());
      notice.replaceChildren(...(person ? [h('div', { class: 'notice' },
        T.received(person.received.map((r) => `${r.title} ${F.won(r.amount)}`).join(', ')))] : []));
    }
    hint();

    async function save() {
      if (busy) return;
      const n = L.parseAmount(amount.value);
      if (!name.value.trim()) { error.textContent = T.errName; return; }
      if (n === '') { error.textContent = T.errEmptyAmount; return; }
      if (n === null) { error.textContent = T.errAmount; return; }
      const item = { id: old ? old.id : L.newId(), name: name.value.trim(), type, date: date.value, amount: n,
        wreath: wreath.get(), visited: visited.get(), memo: memo.value.trim() };
      if (!L.isSent(item)) { error.textContent = T.errDate; return; }
      busy = true;
      try { await DB.put('sent', item); go(back); }
      catch { error.textContent = T.errStore; busy = false; }
    }
    async function remove() {
      if (!(await App.confirmBox(T.confirmDelSent, T.del))) return;
      await DB.del('sent', old.id);
      go(back);
    }

    return [
      header(old ? T.editSent : T.newSent, { back, sub: T.sentSub, badge: T.badgeSent }),
      h('div', {}, h('label', { for: 'name' }, T.name), name),
      notice,
      h('div', {}, h('span', { class: 'label' }, T.kind), h('div', { class: 'seg' }, kinds)),
      h('div', { class: 'fields' },
        h('label', { for: 'amount' }, T.amount), chips, amount,
        h('label', { for: 'date' }, T.date), date,
        h('span', { class: 'label' }, T.wreath), wreath.el,
        h('span', { class: 'label' }, T.visited), visited.el,
        h('label', { for: 'memo' }, T.memo), memo),
      error,
      old ? h('button', { type: 'button', class: 'danger', onclick: remove }, T.del) : null,
      h('button', { type: 'button', class: 'primary', onclick: save }, T.save),
    ];
  }
  route(/^\/sent\/new$/, () => form());
  route(/^\/sent\/new\/([^/]+)$/, (name) => form(null, name));
  route(/^\/sent\/(?!new$)([^/]+)$/, (id) => form(id));
})();
