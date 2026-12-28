// 웹앱이 쓰던 저장소 API(window.claude.use)를 폰 안 저장소로 바꿔 준다.
// 기록은 앱 전용 파일 하나(ledger.json)에 들어가고, 브라우저에서 시험할 때만 localStorage를 쓴다.
(() => {
  const cap = window.capacitorExports, onPhone = !!window.Capacitor?.isNativePlatform?.();
  const Ledger = onPhone ? cap.registerPlugin('Ledger') : null;
  const KEY = 'ledger-dev', clone = x => structuredClone(x);
  let docs = {}, failed = !onPhone && /; wv\)/.test(navigator.userAgent);
  const subs = new Set();

  const disk = {
    read: async () => (Ledger ? (await Ledger.load()).data : localStorage.getItem(KEY)) || '',
    write: async t => { Ledger ? await Ledger.save({ data: t }) : localStorage.setItem(KEY, t); },
  };
  const ready = (async () => {
    if (failed) return;
    try { const t = await disk.read(); if (t) docs = JSON.parse(t).docs; } catch (e) { failed = true; console.error(e); }
  })();

  // 한 번에 하나씩 쓰고, 쓰기에 실패하면 화면도 되돌린다
  let line = Promise.resolve();
  const commit = change => (line = line.catch(() => {}).then(async () => {
    const next = { ...docs };
    change(next);
    await disk.write(JSON.stringify({ format: 'ledger-backup', v: 1, docs: next }));
    docs = next;
    subs.forEach(f => f());
  }));
  const meta = { fromCache: false, hasPendingWrites: false };
  const snap = p => ({ id: p.split('/').pop(), exists: p in docs, data: () => (p in docs ? clone(docs[p]) : undefined), metadata: meta });
  const under = p => Object.keys(docs).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).sort();
  const watch = (make, key, cb) => {
    let last;
    const f = () => { const k = key(); if (k === last) return; last = k; cb(make()); };
    subs.add(f); queueMicrotask(f);
    return () => subs.delete(f);
  };
  const doc = p => ({
    id: p.split('/').pop(), path: p,
    get: async () => snap(p),
    set: d => { const v = clone(d); return commit(n => { n[p] = v; }); },
    delete: () => commit(n => { delete n[p]; }),
    onSnapshot: cb => watch(() => snap(p), () => JSON.stringify(docs[p]) ?? '-', cb),
  });
  const collection = p => {
    const make = () => { const d = under(p).map(snap); return { docs: d, size: d.length, empty: !d.length, metadata: meta }; };
    return {
      doc: id => doc(p + '/' + (id || crypto.randomUUID())),
      get: async () => make(),
      onSnapshot: cb => watch(make, () => JSON.stringify(under(p).map(k => [k, docs[k]])), cb),
    };
  };
  const saveFile = async (name, data, mime) => {
    if (Ledger) return Ledger.exportFile({ name, data, mime });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click();
  };

  const api = {
    db: { doc, collection },
    user: { id: async () => 'me' },
    downloads: { save: ({ filename, data }) => saveFile(filename, data, 'text/csv') },
  };
  window.claude = { use: async n => { await ready; return failed && n === 'db' ? null : api[n] || null; } };

  const none = async () => ({});
  window.LedgerNative = {
    onPhone,
    failed: () => failed,
    // 여러 건을 한 번에 쓴다 (가져오기용)
    putAll: list => commit(n => { for (const [p, d] of list) n[p] = clone(d); }),
    all: () => clone(docs),
    backup: name => saveFile(name, JSON.stringify({ format: 'ledger-backup', v: 1, docs }), 'application/json'),
    restore: async text => {
      const x = JSON.parse(text);
      const ok = x?.format === 'ledger-backup' && x.v === 1 && x.docs && typeof x.docs === 'object' && !Array.isArray(x.docs)
        && Object.entries(x.docs).every(([k, d]) => k.startsWith('data/users/me/') && d && typeof d === 'object');
      if (!ok) throw new Error('not a backup');
      return () => commit(n => { for (const k in n) delete n[k]; Object.assign(n, x.docs); });
    },
    inbox: async () => (Ledger ? (await Ledger.inbox()).items : JSON.parse(localStorage.getItem('inbox-dev') || '[]')),
    ack: async ids => {
      if (Ledger) return Ledger.ack({ ids });
      localStorage.setItem('inbox-dev', JSON.stringify((await window.LedgerNative.inbox()).filter(x => !ids.includes(x.id))));
    },
    onInbox: cb => {
      Ledger?.addListener('inbox', cb);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) cb(); });
    },
    status: Ledger ? () => Ledger.status() : async () => ({ sms: false, noti: false }),
    requestSms: Ledger ? () => Ledger.requestSms() : none,
    openNotificationAccess: Ledger ? () => Ledger.openNotificationAccess() : none,
    openAppInfo: Ledger ? () => Ledger.openAppInfo() : none,
    bars: dark => { if (onPhone) cap.registerPlugin('SystemBars').setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => {}); },
  };
})();
