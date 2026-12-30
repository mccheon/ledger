// ③ 행사 상세
(() => {
  const { h, route, go, header } = App;

  const stat = (label, value, id) => h('div', {}, h('div', { class: 'sub' }, label), h('div', { class: 'num', id }, value));

  route(/^\/event\/([^/]+)$/, async (eventId) => {
    const event = await DB.get('events', decodeURIComponent(eventId));
    if (!event) return null;
    const records = (await DB.recordsOf(event.id)).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    const t = L.totals(records);
    const base = `#/event/${encodeURIComponent(event.id)}`;
    const list = h('div', { class: 'list' });

    function draw(q) {
      const found = records.filter((r) => `${r.name} ${r.memo}`.toLowerCase().includes(q.trim().toLowerCase()));
      list.replaceChildren(...found.map((r) => h('button', { type: 'button', class: 'card line', onclick: () => go(`${base}/r/${encodeURIComponent(r.id)}`) },
        h('span', { class: 'who' }, r.name, App.marks(r)),
        h('span', { class: 'sub memo' }, r.memo),
        h('span', { class: 'amt' }, F.won(r.amount)))));
      if (!found.length) list.append(h('p', { class: 'sub' }, records.length ? T.noMatch : T.noRecords));
    }
    draw('');

    return [
      header(event.title, { back: '#/', sub: `${event.type} · ${event.date}`, badge: T.badgeDetail,
        action: h('button', { type: 'button', class: 'nav', onclick: () => go(`#/edit/${encodeURIComponent(event.id)}`) }, T.editEvent) }),
      h('div', { class: 'card' },
        h('div', { class: 'row' }, h('span', { class: 'sub' }, '행사 총액'), h('span', { class: 'big', id: 'sum' }, F.won(t.sum))),
        h('div', { class: 'stats' },
          stat(T.people, `${t.count}명`, 'cnt'),
          stat(T.wreaths, `${records.filter((r) => r.wreath).length}개`, 'wreaths'),
          stat(T.visitors, `${records.filter((r) => r.visited).length}명`, 'visits'))),
      h('input', { type: 'search', id: 'q', placeholder: T.search, 'aria-label': T.search, autocomplete: 'off', oninput: (e) => draw(e.target.value) }),
      App.legend(),
      list,
      h('button', { type: 'button', class: 'primary', onclick: () => go(`${base}/add`) }, T.addName),
    ];
  });
})();
