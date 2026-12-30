// ⑤ 받은·보낸 비교, 이름별 내역
(() => {
  const { h, route, go, header } = App;
  const signed = (n) => `${n > 0 ? '+' : ''}${F.won(n)}`;
  const tag = (status) => h('span', { class: status === 'less' || status === 'onlySent' ? 'tag warn' : 'tag on' }, T.status[status]);
  const stat = (label, value, id) => h('div', {}, h('div', { class: 'sub' }, label), h('div', { class: 'num', id }, value));
  const summary = (got, gave) => h('div', { class: 'stats' },
    stat(T.got, F.won(got), 'got'), stat(T.gave, F.won(gave), 'gave'), stat(T.diff, signed(got - gave), 'diff'));
  const load = () => Promise.all([DB.all('events'), DB.all('records'), DB.all('sent')]);

  let type = null; // 전체 | 축의 | 조의 (화면을 오가도 유지)
  let query = '';

  route(/^\/compare$/, async () => {
    const [events, records, sent] = await load();
    const top = h('div', { class: 'card' });
    const list = h('div', { class: 'list' });
    const search = h('input', { type: 'search', id: 'q', value: query, placeholder: T.search, 'aria-label': T.search, autocomplete: 'off',
      oninput: () => { query = search.value; draw(); } });
    const kinds = [null, T.wedding, T.funeral].map((k) => h('button', { type: 'button', onclick: () => { type = k; draw(); } }, k || T.all));

    function draw() {
      kinds.forEach((b, i) => b.setAttribute('aria-pressed', String([null, T.wedding, T.funeral][i] === type)));
      const result = L.compare(events, records, sent, type);
      top.replaceChildren(summary(result.got, result.gave));
      const found = result.people.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
      list.replaceChildren(...found.map((p) => h('button', { type: 'button', class: 'card', onclick: () => go(`#/person/${encodeURIComponent(p.name)}`) },
        h('div', { class: 'row' }, h('span', {}, p.name), tag(p.status)),
        h('div', { class: 'row' }, h('span', { class: 'sub' }, `${T.got} ${F.won(p.got)} · ${T.gave} ${F.won(p.gave)}`), h('span', {}, signed(p.diff))))));
      if (!found.length) list.append(h('p', { class: 'sub' }, result.people.length ? T.noMatch : T.noPeople));
    }
    draw();
    return [
      header(T.compare, { back: '#/', sub: T.compareSub, badge: T.badgeCompare }),
      h('div', { class: 'seg' }, kinds), top, search, list,
      h('p', { class: 'sub' }, T.homonym),
      h('button', { type: 'button', class: 'primary', onclick: () => go('#/sent/new') }, T.addSent),
    ];
  });

  route(/^\/person\/([^/]+)$/, async (encoded) => {
    const name = decodeURIComponent(encoded);
    const [events, records, sent] = await load();
    const person = L.compare(events, records, sent).people.find((p) => p.name === name);
    if (!person) return null;
    const line = (x, label, href) => h('button', { type: 'button', class: 'card', onclick: () => go(href) },
      h('div', { class: 'row' }, h('span', {}, label, App.marks(x)), h('span', {}, F.won(x.amount))),
      h('div', { class: 'sub' }, [x.date, x.type, x.title, x.transfer ? T.transfer : null, x.wreath ? T.wreath : null, x.visited ? T.visit : null, x.memo || null].filter(Boolean).join(' · ')));
    const newest = (a, b) => b.date.localeCompare(a.date);
    return [
      header(person.name, { back: '#/compare', sub: T.personSub, badge: T.badgeCompare }),
      h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', {}, T.status[person.status]), h('span', { class: 'big' }, signed(person.diff))), summary(person.got, person.gave)),
      App.legend(),
      h('div', { class: 'list' },
        [...person.received].sort(newest).map((r) => line(r, T.got, `#/event/${encodeURIComponent(r.eventId)}/r/${encodeURIComponent(r.id)}`)),
        [...person.sent].sort(newest).map((x) => line(x, T.gave, `#/sent/${encodeURIComponent(x.id)}`))),
      h('button', { type: 'button', class: 'primary', onclick: () => go(`#/sent/new/${encodeURIComponent(person.name)}`) }, T.addSent),
    ];
  });
})();
