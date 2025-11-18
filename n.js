/* script.js — white/orange themed demo app (localStorage) */

/* ========== sample users / keys ========== */
const sampleUsers = [
    { id: 'u1', name: 'user1' },
    { id: 'u2', name: 'user2' },
    { id: 'u3', name: 'user3' },
    { id: 'u4', name: 'user4' }
  ];
  
  const LS_KEYS = {
    shifts: 'demo_shifts_v_orange_v1',
    requests: 'demo_requests_v_orange_v1',
    tx: 'demo_tx_v_orange_v1',
    logs: 'demo_logs_v_orange_v1',
    users_init: 'demo_users_init_v_orange_v1'
  };
  
  /* ========== DOM ========== */
  // login
  const loginModal = document.getElementById('loginModal');
  const loginUser = document.getElementById('loginUser');
  const loginRole = document.getElementById('loginRole');
  const btnLogin = document.getElementById('btnLogin');
  const btnGuest = document.getElementById('btnGuest');
  // app
  const app = document.getElementById('app');
  const meName = document.getElementById('meName');
  const meRole = document.getElementById('meRole');
  const btnLogout = document.getElementById('btnLogout');
  const btnOpenProfile = document.getElementById('btnOpenProfile');
  // calendar
  const calTitle = document.getElementById('calTitle');
  const calendar = document.getElementById('calendar');
  const prevMonth = document.getElementById('prevMonth');
  const nextMonth = document.getElementById('nextMonth');
  const btnToday = document.getElementById('btnToday');
  const viewUserSelect = document.getElementById('viewUserSelect');
  // assign modal
  const assignModal = document.getElementById('assignModal');
  const assignDateLabel = document.getElementById('assignDateLabel');
  const assignUserModal = document.getElementById('assignUserModal');
  const assignSlotModal = document.getElementById('assignSlotModal');
  const assignLocationModal = document.getElementById('assignLocationModal');
  const btnSaveAssign = document.getElementById('btnSaveAssign');
  const btnCloseAssign = document.getElementById('btnCloseAssign');
  // side controls
  const pendingList = document.getElementById('pendingList');
  const offDate = document.getElementById('offDate');
  const offReason = document.getElementById('offReason');
  const btnRequestOff = document.getElementById('btnRequestOff');
  const btnCancelOff = document.getElementById('btnCancelOff');
  
  const clockLocation = document.getElementById('clockLocation');
  const btnClockIn = document.getElementById('btnClockIn');
  const btnClockOut = document.getElementById('btnClockOut');
  const btnRecords = document.getElementById('btnRecords');
  const recordsModal = document.getElementById('recordsModal');
  const btnCloseRecords = document.getElementById('btnCloseRecords');
  
  const txDate = document.getElementById('txDate');
  const txAmount = document.getElementById('txAmount');
  const txNote = document.getElementById('txNote');
  const btnAddTx = document.getElementById('btnAddTx');
  const btnClearTx = document.getElementById('btnClearTx');
  const txMonth = document.getElementById('txMonth');
  const txTotals = document.getElementById('txTotals');
  
  const btnExportCSV = document.getElementById('btnExportCSV');
  
  const toastWrap = document.getElementById('toastWrap');
  
  /* ========== state & utils ========== */
  let state = {
    me: null,
    viewDate: new Date(),
    selectionDate: null,
    viewUser: ''
  };
  const uid = () => 'id' + Math.random().toString(36).slice(2, 9);
  const fmtDate = d => (new Date(d)).toISOString().slice(0, 10);
  const read = key => JSON.parse(localStorage.getItem(key) || '[]');
  const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));
  
  /* 初回ユーザー投入 */
  if (!localStorage.getItem(LS_KEYS.users_init)) {
    write('demo_users', sampleUsers);
    localStorage.setItem(LS_KEYS.users_init, '1');
  }
  
  /* トースト & 通知 */
  function showToast(text, ms = 3000) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = text;
    toastWrap.appendChild(t);
    setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, ms);
  }
  function notify(title, body = '') {
    if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body });
  }
  
  /* 初期UIセット */
  function populateUserSelects() {
    const users = read('demo_users');
    [loginUser, viewUserSelect, assignUserModal].forEach(sel => {
      if (!sel) return;
      sel.innerHTML = '';
      if (sel === viewUserSelect) {
        const all = new Option('--- 全員表示 ---', '');
        sel.appendChild(all);
      }
      users.forEach(u => sel.appendChild(new Option(u.name, u.id)));
    });
  }
  populateUserSelects();
  
  /* login flow */
  btnLogin.addEventListener('click', () => {
    const uidVal = loginUser.value;
    const role = loginRole.value;
    const users = read('demo_users');
    const u = users.find(x => x.id === uidVal);
    if (!u) { showToast('ユーザーを選んでください'); return; }
    state.me = { id: u.id, name: u.name, role };
    afterLogin();
  });
  btnGuest.addEventListener('click', () => {
    state.me = { id: null, name: 'ゲスト', role: 'user' };
    afterLogin();
  });
  btnLogout.addEventListener('click', () => {
    state.me = null;
    loginModal.classList.add('show');
    app.setAttribute('aria-hidden', 'true');
    showToast('ログアウトしました');
  });
  
  /* after login */
  function afterLogin() {
    loginModal.classList.remove('show');
    app.setAttribute('aria-hidden', 'false');
    meName.textContent = state.me.name;
    meRole.textContent = state.me.role === 'admin' ? '管理者' : 'ユーザー';
    state.viewUser = '';
    populateUserSelects();
    renderCalendar();
    renderPending();
    renderTxMonth();
    renderTxTotals();
    updateAdminUI();
    if ('Notification' in window && Notification.permission !== 'granted') Notification.requestPermission();
    showToast(`${state.me.name} としてログインしました`);
  }
  
  /* 管理者UI表示制御 */
  function updateAdminUI() {
    const adminEls = document.querySelectorAll('.admin-only');
    adminEls.forEach(el => el.style.display = state.me && state.me.role === 'admin' ? 'block' : 'none');
  }
  
  /* ========== カレンダー ========= */
  const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];
  function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function endOfMonth(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }
  
  function renderCalendar() {
    calendar.innerHTML = '';
    const m = state.viewDate;
    const year = m.getFullYear(), month = m.getMonth() + 1;
    calTitle.textContent = `${year}年 ${String(month).padStart(2, '0')}月`;
  
    WEEKDAYS.forEach(w => { const el = document.createElement('div'); el.className = 'weekday'; el.textContent = w; calendar.appendChild(el); });
  
    const first = startOfMonth(m); const last = endOfMonth(m);
    const startDay = first.getDay(), totalDays = last.getDate();
  
    for (let i = 0; i < startDay; i++) { const filler = document.createElement('div'); filler.className = 'day-cell day-past'; calendar.appendChild(filler); }
  
    for (let date = 1; date <= totalDays; date++) {
      const dateObj = new Date(year, m.getMonth(), date);
      const iso = fmtDate(dateObj);
      const cell = document.createElement('div'); cell.className = 'day-cell';
      if (fmtDate(new Date()) === iso) cell.classList.add('day-today');
  
      const dn = document.createElement('div'); dn.className = 'day-number'; dn.textContent = date; cell.appendChild(dn);
  
      const shifts = read(LS_KEYS.shifts).filter(s => s.date === iso);
      const filtered = state.viewUser ? shifts.filter(s => s.user === state.viewUser) : shifts;
      filtered.forEach(s => {
        const b = document.createElement('div');
        b.className = 'shift-badge small' + (s.approved ? ' approved' : '');
        b.textContent = `${s.slot || '未設定'} — ${getUserName(s.user)}`;
        b.title = `配属: ${s.location || '未指定'}\n作成者: ${s.createdBy || 'system'}`;
        if (!s.approved) b.style.opacity = 0.85;
        if (state.me && state.me.role === 'admin') {
          b.addEventListener('click', (e) => { e.stopPropagation(); approveShift(s.id); });
        }
        cell.appendChild(b);
      });
  
      cell.addEventListener('click', () => onDayClick(iso));
      calendar.appendChild(cell);
    }
  }
  
  /* day click */
  function onDayClick(isoDate) {
    state.selectionDate = isoDate;
    if (state.me && state.me.role === 'admin') {
      assignDateLabel.textContent = `日付: ${isoDate}`;
      assignSlotModal.value = '';
      assignLocationModal.value = '';
      assignUserModal.innerHTML = '';
      read('demo_users').forEach(u => assignUserModal.appendChild(new Option(u.name, u.id)));
      assignModal.classList.add('show');
    } else {
      offDate.value = isoDate;
      showToast('希望休の日付が選択されました');
    }
  }
  
  prevMonth.addEventListener('click', () => { state.viewDate = new Date(state.viewDate.getFullYear(), state.viewDate.getMonth() - 1, 1); renderCalendar(); });
  nextMonth.addEventListener('click', () => { state.viewDate = new Date(state.viewDate.getFullYear(), state.viewDate.getMonth() + 1, 1); renderCalendar(); });
  btnToday.addEventListener('click', () => { state.viewDate = new Date(); renderCalendar(); });
  viewUserSelect.addEventListener('change', (e) => { state.viewUser = e.target.value; renderCalendar(); });
  
  /* assign modal */
  btnSaveAssign.addEventListener('click', () => {
    const user = assignUserModal.value;
    const slot = assignSlotModal.value || '9:00-17:00';
    const loc = assignLocationModal.value || '';
    if (!user) { showToast('ユーザーを選んでください'); return; }
    const date = state.selectionDate || fmtDate(new Date());
    createShift({ user, date, slot, location: loc, createdBy: state.me ? state.me.name : 'admin' });
    assignModal.classList.remove('show'); renderCalendar();
    showToast('シフトを保存しました'); notify('シフト作成', `${date} に ${getUserName(user)} を割当ました`);
  });
  btnCloseAssign.addEventListener('click', () => assignModal.classList.remove('show'));
  assignModal.addEventListener('click', (e) => { if (e.target === assignModal) assignModal.classList.remove('show'); });
  
  /* shift CRUD */
  function createShift(obj) {
    const shifts = read(LS_KEYS.shifts);
    shifts.push(Object.assign({ id: uid(), createdAt: new Date().toISOString(), approved: false }, obj));
    write(LS_KEYS.shifts, shifts);
  }
  function approveShift(id) {
    const shifts = read(LS_KEYS.shifts);
    const i = shifts.findIndex(s => s.id === id);
    if (i === -1) return;
    shifts[i].approved = true;
    write(LS_KEYS.shifts, shifts);
    renderCalendar();
    showToast('シフトを承認しました');
    notify('シフト承認', `${getUserName(shifts[i].user)} の ${shifts[i].date} が承認されました`);
  }
  function getUserName(id) {
    const u = read('demo_users').find(x => x.id === id);
    return u ? u.name : id;
  }
  
  /* ========== 希望休 ========== */
  btnRequestOff.addEventListener('click', () => {
    if (!state.me || !state.me.id) { showToast('ログインしてください'); return; }
    if (!offDate.value) { showToast('日付を選んでください'); return; }
    const reqs = read(LS_KEYS.requests);
    reqs.push({ id: uid(), user: state.me.id, date: offDate.value, reason: offReason.value, status: 'pending', createdAt: new Date().toISOString() });
    write(LS_KEYS.requests, reqs);
    renderPending(); showToast('希望休を提出しました'); notify('希望休提出', `${state.me.name} が ${offDate.value} を申請`);
  });
  btnCancelOff.addEventListener('click', () => {
    if (!state.me || !state.me.id) { showToast('ログインしてください'); return; }
    const reqs = read(LS_KEYS.requests).filter(r => !(r.user === state.me.id && r.date === offDate.value && r.status === 'pending'));
    write(LS_KEYS.requests, reqs); renderPending(); showToast('保留中の申請を取消しました');
  });
  
  function renderPending() {
    const reqs = read(LS_KEYS.requests).filter(r => r.status === 'pending');
    if (!pendingList) return;
    pendingList.innerHTML = reqs.map(r => {
      const name = getUserName(r.user);
      return `<div class="item"><div><strong>${name}</strong> — ${r.date}<div class="muted small">${r.reason || '—'}</div></div>
        ${state.me && state.me.role === 'admin' ? `<div class="row"><button class="btn small" data-act="reject" data-id="${r.id}">却下</button><button class="btn primary small" data-act="accept" data-id="${r.id}">承認</button></div>` : ''}
      </div>`;
    }).join('') || '<div class="muted small">保留中の申請はありません</div>';
  
    pendingList.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', (e) => {
        const id = e.target.dataset.id; const act = e.target.dataset.act;
        const reqsFull = read(LS_KEYS.requests);
        const i = reqsFull.findIndex(x => x.id === id);
        if (i === -1) return;
        reqsFull[i].status = act === 'accept' ? 'approved' : 'rejected';
        reqsFull[i].handledAt = new Date().toISOString();
        write(LS_KEYS.requests, reqsFull); renderPending();
        showToast(act === 'accept' ? '承認しました' : '却下しました');
        notify(act === 'accept' ? '希望休承認' : '希望休却下', `${getUserName(reqsFull[i].user)} の ${reqsFull[i].date} が ${act === 'accept' ? '承認' : '却下'}されました`);
      });
    });
  }
  
  /* ========== 交通費 ========== */
  function renderTxMonth() {
    if (!txMonth) return;
    txMonth.innerHTML = '';
    for (let i = 0; i < 12; i++) {
      const d = new Date(); d.setMonth(i);
      const label = `${d.getFullYear()}-${String(i + 1).padStart(2, '0')}`;
      txMonth.appendChild(new Option(label, label));
    }
    txMonth.value = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  }
  btnAddTx.addEventListener('click', () => {
    if (!state.me || !state.me.id) { showToast('ログインしてください'); return; }
    if (!txDate.value || !txAmount.value) { showToast('日付と金額を入力してください'); return; }
    const txs = read(LS_KEYS.tx);
    txs.push({ id: uid(), user: state.me.id, date: txDate.value, amount: Number(txAmount.value), note: txNote.value || '' });
    write(LS_KEYS.tx, txs); renderTxTotals(); showToast('交通費を追加しました');
  });
  btnClearTx.addEventListener('click', () => { txDate.value = ''; txAmount.value = ''; txNote.value = ''; showToast('入力をクリアしました'); });
  
  function renderTxTotals() {
    if (!txMonth || !txTotals) return;
    const month = txMonth.value;
    const txs = read(LS_KEYS.tx).filter(t => t.date.startsWith(month));
    const agg = {};
    txs.forEach(t => agg[t.user] = (agg[t.user] || 0) + (t.amount || 0));
    txTotals.innerHTML = Object.entries(agg).map(([uid, amt]) => `<div class="row"><div>${getUserName(uid)}</div><div><strong>${amt} 円</strong></div></div>`).join('') || '<div class="muted small">記録がありません</div>';
  }
  txMonth && txMonth.addEventListener('change', renderTxTotals);
  
  /* ========== 打刻（店舗名必須） ========== */
  btnClockIn.addEventListener('click', () => {
    if (!state.me || !state.me.id) { showToast('ログインしてください'); return; }
    const store = clockLocation ? clockLocation.value.trim() : '';
    if (!store) { showToast('店舗名を入力してください'); return; }
    const logs = read(LS_KEYS.logs);
    logs.push({ id: uid(), user: state.me.id, in: new Date().toISOString(), out: null, store });
    write(LS_KEYS.logs, logs); showToast('出勤を記録しました'); notify('出勤', `${state.me.name} が ${store} で出勤しました`);
  });
  btnClockOut.addEventListener('click', () => {
    if (!state.me || !state.me.id) { showToast('ログインしてください'); return; }
    const logs = read(LS_KEYS.logs);
    for (let i = logs.length - 1; i >= 0; i--) {
      if (logs[i].user === state.me.id && !logs[i].out) { logs[i].out = new Date().toISOString(); break; }
    }
    write(LS_KEYS.logs, logs); showToast('退勤を記録しました'); notify('退勤', `${state.me.name} が退勤しました`);
  });
  
  /* ========== CSV 出力 ========== */
  btnExportCSV.addEventListener('click', () => {
    const shifts = read(LS_KEYS.shifts);
    if (!shifts.length) { showToast('エクスポートするシフトがありません'); return; }
    const csv = ['date,user,slot,location,approved,createdBy'].concat(shifts.map(s => `${s.date},${getUserName(s.user)},"${s.slot||''}","${s.location||''}",${s.approved ? 'yes' : 'no'},${s.createdBy||''}`)).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'shifts.csv'; a.click(); URL.revokeObjectURL(url);
    showToast('CSVを出力しました');
  });
  
  /* ========== records modal rendering ========== */
  btnRecords && btnRecords.addEventListener('click', () => {
    const tbody = document.querySelector('#recordsTable tbody');
    const txbody = document.querySelector('#txTable tbody');
    if (!tbody || !txbody) return;
    tbody.innerHTML = ''; txbody.innerHTML = '';
  
    const logs = read(LS_KEYS.logs);
    logs.slice().reverse().forEach(l => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${getUserName(l.user)}</td><td>${l.store||''}</td><td>${l.in ? new Date(l.in).toLocaleString() : ''}</td><td>${l.out ? new Date(l.out).toLocaleString() : ''}</td>`;
      tbody.appendChild(tr);
    });
  
    const txs = read(LS_KEYS.tx);
    txs.slice().reverse().forEach(t => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${getUserName(t.user)}</td><td>${t.date}</td><td>${t.amount} 円</td><td>${t.note||''}</td>`;
      txbody.appendChild(tr);
    });
  
    recordsModal.classList.add('show');
  });
  btnCloseRecords && btnCloseRecords.addEventListener('click', () => recordsModal.classList.remove('show'));
  
  /* ========== Helpers & bootstrap ========== */
  function renderShiftsList() { /* optional */ }
  
  function initDemoData() {
    if (!read(LS_KEYS.shifts).length) {
      const today = fmtDate(new Date());
      createShift({ user: 'u1', date: today, slot: '9:00-17:00', location: '本社', createdBy: 'system' });
      createShift({ user: 'u2', date: fmtDate(new Date(Date.now() + 24 * 3600 * 1000)), slot: '13:00-21:00', location: '支店A', createdBy: 'system' });
    }
    renderCalendar(); renderPending(); renderTxTotals();
  }
  
  /* populate login users */
  (function fillLoginUsers() {
    const us = read('demo_users');
    if (!loginUser) return;
    loginUser.innerHTML = '';
    us.forEach(u => loginUser.appendChild(new Option(u.name, u.id)));
  })();
  
  /* small UX */
  btnOpenProfile.addEventListener('click', () => { loginModal.classList.add('show'); app.setAttribute('aria-hidden', 'true'); });
  
  /* initial */
  loginModal.classList.add('show'); app.setAttribute('aria-hidden', 'true');
  populateUserSelects();
  initDemoData();
  