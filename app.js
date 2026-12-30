// 화면 전환과 공통 부품. 입력값은 textContent / value 로만 넣는다.
const App = (() => {
  const routes = [];
  const homeExtras = [];
  let turn = 0;

  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class' || k === 'role' || k.startsWith('aria-') || k === 'for') el.setAttribute(k, v);
      else el[k] = v;
    }
    el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return el;
  }

  const route = (pattern, view) => routes.push({ pattern, view });
  const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
  // 기존 도구 앱과 같은 남색 제목 바: 제목 + 설명, 오른쪽에 화면 번호
  const header = (title, { back, sub, badge, action } = {}) => h('header', {},
    h('div', { class: 'bar' },
      back ? h('button', { class: 'nav', type: 'button', onclick: () => go(back) }, `‹ ${T.back}`) : h('span', {}),
      h('span', { class: 'badge' }, badge)),
    h('div', { class: 'bar' },
      h('div', { class: 'brand' }, h('img', { class: 'logo', src: 'icons/logo.png', alt: 'CheonPortal 로고', width: 54, height: 46 }),
        h('div', {}, h('h1', {}, title), sub ? h('p', {}, sub) : null)),
      action || null));

  // 두 값 중 하나를 고르는 버튼 (없음/있음, 미방문/방문)
  function toggle(labels, initial, onChange) {
    let value = initial;
    const buttons = labels.map((text, i) => h('button', { type: 'button', onclick: () => { set(i === 1); if (onChange) onChange(value); } }, text));
    function set(v) { value = v; buttons.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 1) === v))); }
    set(initial);
    return { el: h('div', { class: 'seg' }, buttons), set, get: () => value };
  }

  // 5만~50만 선택 버튼, 그 아래 직접 입력칸
  function amountField() {
    const steps = Array.from({ length: 10 }, (_, i) => (i + 1) * 50000);
    const input = h('input', { type: 'text', id: 'amount', inputMode: 'numeric', autocomplete: 'off', placeholder: T.typeAmount, oninput: () => {
      const n = L.parseAmount(input.value);
      if (typeof n === 'number') input.value = F.digits(n);
      sync();
    } });
    const buttons = steps.map((v) => h('button', { type: 'button', onclick: () => set(F.digits(v)) }, `${v / 10000}만`));
    const chips = h('div', { class: 'chips' }, buttons);
    function sync() {
      const n = L.parseAmount(input.value);
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(steps[i] === n)));
    }
    function set(text) { input.value = text; sync(); }
    sync();
    return { input, chips, set };
  }

  // 이름 옆 표시: 금액 · 화환(조화) · 방문
  function marks(x) {
    const on = [[x.amount > 0 && !x.transfer, '💵', T.amount], [x.transfer, '🏦', T.transfer], [x.wreath, '🌸', T.wreathMark], [x.visited, '🚗', T.visit]].filter((m) => m[0]);
    return h('span', { class: 'marks' }, on.map(([, icon, label]) => h('span', { role: 'img', 'aria-label': label, title: label }, icon)));
  }
  const legend = () => h('p', { class: 'sub' }, `💵 ${T.amount}  🏦 ${T.transfer}  🌸 ${T.wreathMark}  🚗 ${T.visit}`);

  // choices: [{label, value, class}] 를 보여주고 고른 값을 돌려준다. 닫으면 null.
  function ask(message, choices) {
    return new Promise((resolve) => {
      let result = null;
      const box = h('dialog', {}, h('p', {}, message), h('div', { class: 'seg' },
        choices.map((c) => h('button', { type: 'button', class: c.class || '', onclick: () => { result = c.value; box.close(); } }, c.label))));
      box.addEventListener('close', () => { box.remove(); resolve(result); });
      document.body.append(box);
      box.showModal();
    });
  }
  const confirmBox = async (message, label = T.ok) =>
    (await ask(message, [{ label, value: true, class: label === T.del ? 'red' : 'blue' }, { label: T.cancel, value: false }])) === true;

  async function render() {
    const mine = ++turn;
    const path = location.hash.slice(1) || '/';
    document.querySelectorAll('dialog').forEach((d) => d.close());
    for (const r of routes) {
      const m = path.match(r.pattern);
      if (!m) continue;
      const nodes = await r.view(...m.slice(1));
      if (mine !== turn) return;
      if (!nodes) return go('#/');
      document.querySelector('main').replaceChildren(...nodes.filter(Boolean));
      return;
    }
    go('#/');
  }

  async function start() {
    addEventListener('hashchange', render);
    try {
      await DB.open();
    } catch (e) {
      // 저장이 막힌 브라우저에서 빈 화면 대신 이유를 보여준다
      removeEventListener('hashchange', render);
      document.querySelector('main').replaceChildren(header(T.noStorage, { badge: '안내' }), h('p', { class: 'empty' }, T.noStorageHelp));
      return;
    }
    await render();
  }
  return { h, toggle, amountField, marks, legend, route, go, header, ask, confirmBox, render, start, homeExtras };
})();
