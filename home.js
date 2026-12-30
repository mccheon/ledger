// ① 홈, ④ 새 행사·행사 수정
(() => {
  const { h, route, go, header } = App;
  const typeTag = (type) => h('span', { class: type === '축의' ? 'tag on' : 'tag' }, type);

  route(/^\/$/, async () => {
    const [events, records] = await Promise.all([DB.all('events'), DB.all('records')]);
    events.sort((a, b) => b.date.localeCompare(a.date));
    const cards = events.map((e) => {
      const t = L.totals(records.filter((r) => r.eventId === e.id));
      return h('button', { type: 'button', class: 'card', onclick: () => go(`#/event/${encodeURIComponent(e.id)}`) },
        h('div', { class: 'row' }, h('span', {}, e.title), typeTag(e.type)),
        h('div', { class: 'row' }, h('span', { class: 'sub' }, `${e.date} · ${t.count}명`), h('span', {}, F.won(t.sum))));
    });
    return [
      header([T.app, h('span', { class: 'credit' }, T.credit)], { sub: T.subHome, badge: T.badgeHome }),
      h('div', { class: 'card' }, h('div', { class: 'sub' }, T.total), h('div', { class: 'big', id: 'grand' }, F.won(L.totals(records).sum))),
      ...(cards.length ? cards : [h('p', { class: 'sub' }, T.noEvents)]),
      h('button', { type: 'button', onclick: () => go('#/compare') }, T.compare),
      ...App.homeExtras.map((make) => make()),
      DB.mode === 'file' ? h('p', { class: 'sub' }, T.savedFile) : null,
      h('button', { type: 'button', class: 'primary', onclick: () => go('#/new') }, T.newEvent),
    ];
  });

  async function eventForm(id) {
    const old = id ? await DB.get('events', decodeURIComponent(id)) : null;
    if (id && !old) return null;
    let type = old ? old.type : '축의';
    const title = h('input', { type: 'text', id: 'title', value: old ? old.title : '', maxLength: 60 });
    const date = h('input', { type: 'date', id: 'date', value: old ? old.date : F.today() });
    const error = h('p', { class: 'error', 'aria-live': 'polite' });
    const kinds = [T.wedding, T.funeral].map((k) => h('button', {
      type: 'button', 'aria-pressed': String(k === type),
      onclick: () => { type = k; kinds.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === k))); },
    }, k));
    const back = old ? `#/event/${id}` : '#/';
    let busy = false;

    async function save() {
      if (busy) return;
      const e = { id: old ? old.id : L.newId(), title: title.value.trim(), type, date: date.value };
      if (!e.title) { error.textContent = T.errTitle; return; }
      if (!L.isEvent(e)) { error.textContent = T.errDate; return; }
      busy = true;
      try { await DB.put('events', e); go(`#/event/${encodeURIComponent(e.id)}`); }
      catch { error.textContent = T.errStore; busy = false; }
    }
    async function remove() {
      const n = (await DB.recordsOf(old.id)).length;
      if (!(await App.confirmBox(T.confirmDelEvent(n), T.del))) return;
      await DB.deleteEvent(old.id);
      go('#/');
    }
    return [
      header(old ? T.editEvent : '새 행사', { back, sub: T.subEvent, badge: T.badgeEvent }),
      h('div', {}, h('label', { for: 'title' }, T.title), title),
      h('div', {}, h('span', { class: 'label' }, T.kind), h('div', { class: 'seg' }, kinds)),
      h('div', {}, h('label', { for: 'date' }, T.date), date),
      error,
      old ? h('button', { type: 'button', class: 'danger', onclick: remove }, T.delEvent) : null,
      h('button', { type: 'button', class: 'primary', onclick: save }, T.save),
    ];
  }
  route(/^\/new$/, () => eventForm());
  route(/^\/edit\/([^/]+)$/, (id) => eventForm(id));
})();
