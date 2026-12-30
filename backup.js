// 내보내기·가져오기 (홈 화면에 버튼 추가)
(() => {
  const { h, ask } = App;
  const tell = (message) => ask(message, [{ label: T.ok, value: true }]);

  async function exportFile() {
    if (!(await App.confirmBox(T.warnExport, T.export))) return;
    const json = L.makeBackup(await DB.all('events'), await DB.all('records'), await DB.all('sent'));
    const filename = `condolence-backup-${F.today().replaceAll('-', '')}.json`;
    const file = new File([json], filename, { type: 'application/json' });
    // 휴대폰은 공유 창(파일에 저장 등), 컴퓨터는 내려받기
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(file);
    h('a', { href: url, download: filename }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async function importFile(file) {
    const events = await DB.all('events');
    const records = await DB.all('records');
    const sent = await DB.all('sent');
    let data;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('too-big');
      data = L.parseBackup(await file.text(), events.map((e) => e.id));
    } catch { await tell(T.errFile); return; }
    const e = L.diff(events, data.events, L.cleanEvent);
    const r = L.diff(records, data.records, L.cleanRecord);
    const s = L.diff(sent, data.sent, L.cleanSent);
    let addE = e.fresh;
    let addR = r.fresh;
    let addS = s.fresh;
    const changed = e.changed.length + r.changed.length + s.changed.length;
    if (changed) {
      const choice = await ask(T.askOverwrite(changed), [
        { label: T.overwrite, value: 'over' }, { label: T.keep, value: 'keep' }, { label: T.cancel, value: null }]);
      if (!choice) return;
      if (choice === 'over') { addE = addE.concat(e.changed); addR = addR.concat(r.changed); addS = addS.concat(s.changed); }
    }
    try { await DB.putMany(addE, addR, addS); } catch { await tell(T.errStore); return; }
    await App.render();
    await tell(T.imported(addE.length, addR.length, addS.length));
  }

  App.homeExtras.push(() => {
    const input = h('input', { type: 'file', id: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      const file = input.files[0];
      input.value = '';
      if (file) await importFile(file);
    } });
    return h('div', { class: 'tools' },
      h('button', { type: 'button', onclick: exportFile }, T.export),
      h('button', { type: 'button', onclick: () => input.click() }, T.import), input);
  });
})();
