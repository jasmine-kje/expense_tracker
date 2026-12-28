// 웹앱이 쓰던 저장소 API(window.claude.use)를 폰 안 저장소로 바꿔 준다.
// 기록은 앱 전용 파일 하나(ledger.json)에 들어가고, 브라우저에서 시험할 때만 localStorage를 쓴다.
(() => {
  const cap = window.capacitorExports, onPhone = !!window.Capacitor?.isNativePlatform?.();
  const Ledger = onPhone ? cap.registerPlugin('Ledger') : null;
  const KEY = 'ledger-dev', clone = x => structuredClone(x);
  // 마지막 백업 뒤에 바뀐 게 있는지 (앱을 껐다 켜도 남는다)
  const dirty = v => { if (v === undefined) return localStorage.getItem('dirty') === '1'; localStorage.setItem('dirty', v ? '1' : '0'); };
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
    dirty(true);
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

  const text = () => JSON.stringify({ format: 'ledger-backup', v: 1, docs });
  // 백업하는 동안 바뀐 내용은 다음 백업 대상으로 남긴다
  const backedUp = async write => { dirty(false); try { return await write(text()); } catch (e) { dirty(true); throw e; } };
  const off = async () => { throw new Error('phone only'); };
  const drive = Ledger ? {
    status: () => Ledger.driveStatus(),
    create: name => backedUp(data => Ledger.driveCreate({ name, data })),
    save: () => backedUp(data => Ledger.driveSave({ data })),
    open: () => Ledger.driveOpen(),
    keep: uri => Ledger.driveKeep({ uri }),
    unlink: () => Ledger.driveUnlink(),
    auto: on => Ledger.driveAuto({ on }),
  } : { status: async () => ({ linked: false }), create: off, save: off, open: off, keep: off, unlink: off, auto: off };
  // 앱을 나갈 때 자동 백업. 실패하면 상태에 남아 마이페이지에 보인다
  if (Ledger) document.addEventListener('visibilitychange', async () => {
    if (!document.hidden || failed || !dirty()) return;
    const s = await drive.status().catch(() => ({}));
    if (s.linked && s.auto) drive.save().catch(() => {});
  });

  const none = async () => ({});
  window.LedgerNative = {
    onPhone,
    drive,
    failed: () => failed,
    // 여러 건을 한 번에 쓴다 (가져오기용)
    putAll: list => commit(n => { for (const [p, d] of list) n[p] = clone(d); }),
    all: () => clone(docs),
    backup: name => saveFile(name, text(), 'application/json'),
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
    status: Ledger ? () => Ledger.status() : async () => ({ sms: false, noti: false, allowed: {} }),
    setRead: Ledger ? (kind, on) => Ledger.setRead({ kind, on }) : none,
    requestSms: Ledger ? () => Ledger.requestSms() : none,
    openNotificationAccess: Ledger ? () => Ledger.openNotificationAccess() : none,
    openAppInfo: Ledger ? () => Ledger.openAppInfo() : none,
    bars: dark => { if (onPhone) cap.registerPlugin('SystemBars').setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => {}); },
  };
})();
