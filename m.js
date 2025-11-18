/* script.js
  デモ用フロントエンドロジック（localStorage中心）
  機能ハイライト:
  - サインイン（ユーザー/管理者）
  - カレンダー（月表示）でシフト表示
  - 管理者は日をクリックして割当モーダルからシフト作成
  - ユーザーは希望休を提出（管理者が承認/却下）
  - 打刻（出勤/退勤）、交通費の記録、CSVエクスポート
  - トースト通知とブラウザ通知
*/

/* ========== 初期データ ========== */
const sampleUsers = [
    {id:'u1', name:'user1'},
    {id:'u2', name:'user2'},
    {id:'u3', name:'user3'},
    {id:'u4', name:'user4'}
  ];
  
  const LS_KEYS = {
    shifts: 'demo_shifts_v1',
    requests: 'demo_requests_v1',
    tx: 'demo_tx_v1',
    logs: 'demo_logs_v1',
    users_init: 'demo_users_init_v1'
  };
  
  /* ========== DOM ========== */
  const loginModal = document.getElementById('loginModal');
  const loginUser = document.getElementById('loginUser');
  const loginRole = document.getElementById('loginRole');
  const btnLogin = document.getElementById('btnLogin');
  const btnGuest = document.getElementById('btnGuest');
  
  const app = document.getElementById('app');
  const meName = document.getElementById('meName');
  const meRole = document.getElementById('meRole');
  const btnLogout = document.getElementById('btnLogout');
  const btnOpenProfile = document.getElementById('btnOpenProfile');
  
  const calTitle = document.getElementById('calTitle');
  const calendar = document.getElementById('calendar');
  const prevMonth = document.getElementById('prevMonth');
  const nextMonth = document.getElementById('nextMonth');
  const btnToday = document.getElementById('btnToday');
  
  const viewUserSelect = document.getElementById('viewUserSelect');
  const assignUser = document.getElementById('assignUser');
  const assignUserModal = document.getElementById('assignUserModal');
  const btnOpenAssign = document.getElementById('btnOpenAssign');
  const btnQuickAssign = document.getElementById('btnQuickAssign');
  
  const offDate = document.getElementById('offDate');
  const offReason = document.getElementById('offReason');
  const btnRequestOff = document.getElementById('btnRequestOff');
  const btnCancelOff = document.getElementById('btnCancelOff');
  
  const pendingList = document.getElementById('pendingList');
  const txDate = document.getElementById('txDate');
  const txAmount = document.getElementById('txAmount');
  const txNote = document.getElementById('txNote');
  const btnAddTx = document.getElementById('btnAddTx');
  const txMonth = document.getElementById('txMonth');
  const txTotals = document.getElementById('txTotals');
  
  const btnClockIn = document.getElementById('btnClockIn');
  const btnClockOut = document.getElementById('btnClockOut');
  
  const btnExportCSV = document.getElementById('btnExportCSV');
  
  const assignModal = document.getElementById('assignModal');
  const assignDateLabel = document.getElementById('assignDateLabel');
  const assignSlotModal = document.getElementById('assignSlotModal');
  const assignLocationModal = document.getElementById('assignLocationModal');
  const btnSaveAssign = document.getElementById('btnSaveAssign');
  const btnCloseAssign = document.getElementById('btnCloseAssign');
  
  const toastWrap = document.getElementById('toastWrap');
  
  /* ========== アプリ状態 ========== */
  let state = {
    me: null,           // {id, name, role}
    viewDate: new Date(), // 表示している年月
    selectionDate: null,  // 選択した日付（割当モーダル用）
    viewUser: null       // カレンダーを誰の視点で見るか（全員 or individual）
  };
  
  /* ========== storage helper ========== */
  const read = key => JSON.parse(localStorage.getItem(key) || '[]');
  const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));
  
  /* 初回ユーザー投入 */
  if(!localStorage.getItem(LS_KEYS.users_init)){
    write('demo_users', sampleUsers);
    localStorage.setItem(LS_KEYS.users_init, '1');
  }
  
  /* ========== ユーティリティ ========== */
  const uid = () => 'id'+Math.random().toString(36).slice(2,9);
  const fmtDate = d => (new Date(d)).toISOString().slice(0,10);
  
  /* トースト */
  function showToast(text, ms=3000){
    const t = document.createElement('div');
    t.className='toast'; t.textContent = text;
    toastWrap.appendChild(t);
    setTimeout(()=>{ t.style.opacity=0; setTimeout(()=>t.remove(),400); }, ms);
  }
  
  /* ブラウザ通知 */
  function notify(title, body){
    if("Notification" in window && Notification.permission === "granted"){
      new Notification(title, {body});
    }
  }
  
  /* ========== 初期化UI ========== */
  function populateUserSelects(){
    const users = read('demo_users');
    [loginUser, viewUserSelect, assignUser, assignUserModal].forEach(sel=>{
      sel.innerHTML = '';
      const optAll = new Option('--- 全員表示 ---', '');
      if(sel === viewUserSelect) sel.appendChild(optAll);
      users.forEach(u => sel.appendChild(new Option(u.name, u.id)));
    });
  }
  populateUserSelects();
  
  /* login flow */
  btnLogin.addEventListener('click', ()=>{
    const uid = loginUser.value;
    const role = loginRole.value;
    const users = read('demo_users');
    const u = users.find(x=>x.id === uid);
    if(!u){ showToast('ユーザーを選んでください'); return; }
    state.me = { id: u.id, name: u.name, role };
    afterLogin();
  });
  btnGuest.addEventListener('click', ()=>{
    state.me = { id: null, name: 'ゲスト', role: 'user' };
    afterLogin();
  });
  btnLogout.addEventListener('click', ()=>{
    state.me = null;
    document.getElementById('loginModal').classList.add('show');
    app.setAttribute('aria-hidden', 'true');
    showToast('ログアウトしました');
  });
  
  /* after login */
  function afterLogin(){
    loginModal.classList.remove('show');
    app.setAttribute('aria-hidden', 'false');
    meName.textContent = state.me.name;
    meRole.textContent = state.me.role === 'admin' ? '管理者' : 'ユーザー';
    state.viewUser = ''; // 全員
    populateUserSelects();
    renderCalendar();
    renderPending();
    renderTxMonth();
    renderTxTotals();
    updateAdminUI();
    // request Notification permission
    if('Notification' in window){
      if(Notification.permission !== 'granted') Notification.requestPermission();
    }
    showToast(`${state.me.name} としてログインしました`);
  }
  
  /* 管理者専用UIの表示制御 */
  function updateAdminUI(){
    const adminEls = document.querySelectorAll('.admin-only');
    adminEls.forEach(el => el.style.display = state.me && state.me.role === 'admin' ? 'block' : 'none');
  }
  
  /* ========== カレンダー（簡易） ========== */
  const WEEKDAYS = ['日','月','火','水','木','金','土'];
  
  function startOfMonth(d){
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }
  function endOfMonth(d){
    return new Date(d.getFullYear(), d.getMonth()+1, 0);
  }
  
  function renderCalendar(){
    calendar.innerHTML='';
    // header
    const m = state.viewDate;
    const year = m.getFullYear(), month = m.getMonth()+1;
    calTitle.textContent = `${year}年 ${String(month).padStart(2,'0')}月`;
  
    // weekday labels
    WEEKDAYS.forEach(w=> {
      const el = document.createElement('div');
      el.className='weekday';
      el.textContent = w;
      calendar.appendChild(el);
    });
  
    const first = startOfMonth(m);
    const last = endOfMonth(m);
    const startDay = first.getDay(); // 0-6
    const totalDays = last.getDate();
  
    // previous month filler
    for(let i=0;i<startDay;i++){
      const filler = document.createElement('div');
      filler.className='day-cell day-past';
      calendar.appendChild(filler);
    }
  
    // render days
    for(let date=1; date<=totalDays; date++){
      const dateObj = new Date(year, m.getMonth(), date);
      const iso = fmtDate(dateObj);
      const cell = document.createElement('div');
      cell.className='day-cell';
      if(fmtDate(new Date()) === iso) cell.classList.add('day-today');
  
      const dn = document.createElement('div');
      dn.className='day-number'; dn.textContent = date;
      cell.appendChild(dn);
  
      // shifts for the day
      const shifts = read(LS_KEYS.shifts).filter(s => s.date === iso);
      const filteredShifts = state.viewUser ? shifts.filter(s=>s.user === state.viewUser) : shifts;
      filteredShifts.forEach(s => {
        const b = document.createElement('div');
        b.className = 'shift-badge small';
        const userName = getUserName(s.user);
        b.textContent = `${s.slot || '未設定'} — ${userName}`;
        b.title = `配属: ${s.location || '未指定'}\n作成者: ${s.createdBy || 'system'}`;
        cell.appendChild(b);
      });
  
      // click handlers
      cell.addEventListener('click', () => onDayClick(iso, cell));
      calendar.appendChild(cell);
    }
  
    // no. of boxes remainder to keep grid aligned (optional)
  }
  
  /* day click: admin -> open assign modal, user -> open request quick */
  function onDayClick(isoDate, cell){
    state.selectionDate = isoDate;
    if(state.me && state.me.role === 'admin'){
      // open assign modal prefill
      assignDateLabel.textContent = `日付: ${isoDate}`;
      assignSlotModal.value = '';
      assignLocationModal.value = '';
      assignUserModal.innerHTML = '';
      const users = read('demo_users'); users.forEach(u => assignUserModal.appendChild(new Option(u.name, u.id)));
      assignModal.classList.add('show');
    } else {
      // user quick: prefill offDate
      offDate.value = isoDate;
      showToast('希望休の日付を選び、提出ボタンを押してください');
    }
  }
  
  /* month navigation */
  prevMonth.addEventListener('click', ()=>{ state.viewDate = new Date(state.viewDate.getFullYear(), state.viewDate.getMonth() - 1, 1); renderCalendar(); });
  nextMonth.addEventListener('click', ()=>{ state.viewDate = new Date(state.viewDate.getFullYear(), state.viewDate.getMonth() + 1, 1); renderCalendar(); });
  btnToday.addEventListener('click', ()=>{ state.viewDate = new Date(); renderCalendar(); });
  
  /* change view user */
  viewUserSelect.addEventListener('change', (e)=>{ state.viewUser = e.target.value; renderCalendar(); });
  
  /* quick assign: admin */
  btnQuickAssign.addEventListener('click', ()=>{
    if(!state.me || state.me.role !== 'admin'){ showToast('管理者のみの機能です'); return; }
    const tgtUser = assignUser.value;
    if(!tgtUser){ showToast('ユーザーを選んでください'); return; }
    const selection = state.selectionDate || fmtDate(new Date());
    const slot = assignSlot.value || '9:00-17:00';
    createShift({user: tgtUser, date: selection, slot, location: document.getElementById('assignLocation').value});
    renderCalendar(); showToast('選択日にシフトを割当ました'); notify('シフト割当', `日付: ${selection} ユーザー: ${getUserName(tgtUser)}`);
  });
  
  /* open assign modal from side panel */
  btnOpenAssign.addEventListener('click', ()=>{
    if(!state.me || state.me.role !== 'admin'){ showToast('管理者専用'); return; }
    const d = state.selectionDate || fmtDate(new Date());
    assignDateLabel.textContent = `日付: ${d}`;
    assignUserModal.innerHTML = '';
    read('demo_users').forEach(u=> assignUserModal.appendChild(new Option(u.name,u.id)));
    assignSlotModal.value = '';
    assignLocationModal.value = '';
    assignModal.classList.add('show');
  });
  
  /* save assign modal */
  btnSaveAssign.addEventListener('click', ()=>{
    const user = assignUserModal.value;
    const slot = assignSlotModal.value || '9:00-17:00';
    const loc = assignLocationModal.value;
    if(!user){ showToast('ユーザーを選んでください'); return; }
    const date = state.selectionDate || fmtDate(new Date());
    createShift({user, date, slot, location: loc, createdBy: state.me?.name || 'admin'});
    assignModal.classList.remove('show');
    renderCalendar(); renderShiftsList();
    showToast('シフトを保存しました');
    notify('シフト作成', `${date} に ${getUserName(user)} を割当ました`);
  });
  btnCloseAssign.addEventListener('click', ()=> assignModal.classList.remove('show'));
  
  /* ========== シフト CRUD ========== */
  function createShift(obj){
    const shifts = read(LS_KEYS.shifts);
    shifts.push(Object.assign({id: uid(), createdAt: new Date().toISOString()}, obj));
    write(LS_KEYS.shifts, shifts);
  }
  function getUserName(id){
    const u = read('demo_users').find(x=>x.id===id);
    return u ? u.name : '未登録';
  }
  
  /* ========== 希望休 ========== */
  btnRequestOff.addEventListener('click', ()=>{
    if(!state.me || !state.me.id){ showToast('ログインしてください'); return; }
    if(!offDate.value){ showToast('日付を選んでください'); return; }
    const reqs = read(LS_KEYS.requests);
    reqs.push({id: uid(), user: state.me.id, date: offDate.value, reason: offReason.value, status: 'pending', createdAt: new Date().toISOString()});
    write(LS_KEYS.requests, reqs);
    renderPending();
    showToast('希望休を提出しました');
    notify('希望休提出', `${state.me.name} が ${offDate.value} を申請`);
  });
  btnCancelOff.addEventListener('click', ()=>{
    if(!state.me || !state.me.id){ showToast('ログインしてください'); return; }
    const reqs = read(LS_KEYS.requests).filter(r=>!(r.user === state.me.id && r.date === offDate.value && r.status === 'pending'));
    write(LS_KEYS.requests, reqs);
    renderPending();
    showToast('保留中の申請を取消しました');
  });
  
  /* 管理者側で承認/却下 */
  function renderPending(){
    const reqs = read(LS_KEYS.requests).filter(r => r.status === 'pending');
    pendingList.innerHTML = reqs.map(r=>{
      const name = getUserName(r.user);
      return `<div class="item"><div><strong>${name}</strong> — ${r.date}<div class="muted small">${r.reason||'—'}</div></div>
        ${state.me && state.me.role==='admin' ? `<div class="row"><button class="btn small" data-act="reject" data-id="${r.id}">却下</button><button class="btn primary small" data-act="accept" data-id="${r.id}">承認</button></div>` : '' }
      </div>`;
    }).join('') || '<div class="muted small">保留中の申請はありません</div>';
  
    // attach handlers
    pendingList.querySelectorAll('button').forEach(b=>{
      b.addEventListener('click', (e)=>{
        const id = e.target.dataset.id; const act = e.target.dataset.act;
        const reqsFull = read(LS_KEYS.requests);
        const i = reqsFull.findIndex(x=> x.id === id);
        if(i === -1) return;
        reqsFull[i].status = act === 'accept' ? 'approved' : 'rejected';
        reqsFull[i].handledAt = new Date().toISOString();
        write(LS_KEYS.requests, reqsFull);
        renderPending(); showToast(act === 'accept' ? '承認しました' : '却下しました');
        if(act === 'accept') {
          // optionally mark shift or notify
          notify('希望休承認', `${getUserName(reqsFull[i].user)} の ${reqsFull[i].date} が承認されました`);
        } else {
          notify('希望休却下', `${getUserName(reqsFull[i].user)} の ${reqsFull[i].date} が却下されました`);
        }
      });
    });
  }
  
  /* ========== 交通費 ========== */
  function renderTxMonth(){
    txMonth.innerHTML = '';
    for(let i=0;i<12;i++){
      const d = new Date();
      d.setMonth(i);
      const label = `${d.getFullYear()}-${String(i+1).padStart(2,'0')}`;
      txMonth.appendChild(new Option(label,label));
    }
    txMonth.value = `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`;
  }
  btnAddTx.addEventListener('click', ()=>{
    if(!state.me || !state.me.id){ showToast('ログインしてください'); return; }
    if(!txDate.value || !txAmount.value){ showToast('日付と金額を入力してください'); return; }
    const txs = read(LS_KEYS.tx);
    txs.push({id: uid(), user: state.me.id, date: txDate.value, amount: Number(txAmount.value), note: txNote.value});
    write(LS_KEYS.tx, txs);
    renderTxTotals();
    showToast('交通費を追加しました');
  });
  
  /* render totals */
  function renderTxTotals(){
    const month = txMonth.value;
    const txs = read(LS_KEYS.tx).filter(t => t.date.startsWith(month));
    const agg = {};
    txs.forEach(t => agg[t.user] = (agg[t.user] || 0) + (t.amount || 0));
    txTotals.innerHTML = Object.entries(agg).map(([uid,amt]) => `<div class="row"><div>${getUserName(uid)}</div><div><strong>${amt} 円</strong></div></div>`).join('') || '<div class="muted small">記録がありません</div>';
  }
  txMonth.addEventListener('change', renderTxTotals);
  
  /* ========== 打刻 ========== */
  btnClockIn.addEventListener('click', ()=>{
    if(!state.me || !state.me.id){ showToast('ログインしてください'); return; }
    const logs = read(LS_KEYS.logs);
    logs.push({id:uid(), user: state.me.id, in: new Date().toISOString(), out: null});
    write(LS_KEYS.logs, logs);
    showToast('出勤を記録しました');
  });
  btnClockOut.addEventListener('click', ()=>{
    if(!state.me || !state.me.id){ showToast('ログインしてください'); return; }
    const logs = read(LS_KEYS.logs);
    for(let i=logs.length-1;i>=0;i--){
      if(logs[i].user === state.me.id && !logs[i].out){ logs[i].out = new Date().toISOString(); break; }
    }
    write(LS_KEYS.logs, logs);
    showToast('退勤を記録しました');
  });
  
  /* ========== CSV エクスポート ========== */
  btnExportCSV.addEventListener('click', ()=>{
    const shifts = read(LS_KEYS.shifts);
    if(!shifts.length){ showToast('エクスポートするシフトがありません'); return; }
    const csv = ['date,user,slot,location,createdBy'].concat(shifts.map(s=> `${s.date},${getUserName(s.user)},"${s.slot||''}","${s.location||''}","${s.createdBy||''}"`)).join('\n');
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'shifts.csv'; a.click(); URL.revokeObjectURL(url);
    showToast('CSVを出力しました');
  });
  
  /* ========== 補助レンダーやリスト ========== */
  function renderShiftsList(){
    // optional: show in side panel — omitted for brevity
  }
  
  /* ========== Helpers & bootstrap ========== */
  /* 初期登録（デモ） */
  function initDemoData(){
    if(!read(LS_KEYS.shifts).length){
      // create sample shifts for demo
      const today = fmtDate(new Date());
      createShift({user: 'u1', date: today, slot: '9:00-17:00', location: '本社', createdBy: 'system'});
      createShift({user: 'u2', date: fmtDate(new Date(Date.now() + 24*3600*1000)), slot: '13:00-21:00', location: '支店A', createdBy: 'system'});
    }
    if(!read(LS_KEYS.requests).length){
      // empty
    }
    renderCalendar();
    renderPending();
    renderTxTotals();
  }
  
  populateUserSelects();
  initDemoData();
  
  /* 初期ログイン用にユーザリストをセット（login modal内） */
  (function fillLoginUsers(){
    const us = read('demo_users');
    loginUser.innerHTML = '';
    us.forEach(u => loginUser.appendChild(new Option(u.name, u.id)));
  })();
  
  /* open modal toggles */
  assignModal.addEventListener('click', e => { if(e.target === assignModal) assignModal.classList.remove('show'); });
  
  /* small UX: clicking profile opens login modal (for switching) */
  btnOpenProfile.addEventListener('click', ()=> {
    document.getElementById('loginModal').classList.add('show');
    app.setAttribute('aria-hidden', 'true');
  });
  
  /* initial state: show login */
  document.getElementById('loginModal').classList.add('show');
  app.setAttribute('aria-hidden', 'true');
  



  btnClockIn.addEventListener('click', ()=>{
  if(!state.me || !state.me.id){ showToast('ログインしてください'); return; }
  
  const location = document.getElementById('clockInLocation').value || '未入力';
  const logs = read(LS_KEYS.logs);
  logs.push({
    id: uid(),
    user: state.me.id,
    in: new Date().toISOString(),
    out: null,
    location: location
  });
  write(LS_KEYS.logs, logs);
  showToast(`出勤を記録しました（店舗: ${location}）`);
});


btnClockOut.addEventListener('click', ()=>{
  if(!state.me || !state.me.id){ showToast('ログインしてください'); return; }
  const logs = read(LS_KEYS.logs);
  for(let i=logs.length-1;i>=0;i--){
    if(logs[i].user === state.me.id && !logs[i].out){ logs[i].out = new Date().toISOString(); break; }
  }
  write(LS_KEYS.logs, logs);
  showToast('退勤を記録しました');
});



const btnViewTxHistory = document.getElementById('btnViewTxHistory');
const txHistoryModal = document.getElementById('txHistoryModal');
const historyLogs = document.getElementById('historyLogs');
const historyTx = document.getElementById('historyTx');
const btnCloseTxHistory = document.getElementById('btnCloseTxHistory');
const btnDownloadHistory = document.getElementById('btnDownloadHistory');

btnViewTxHistory.addEventListener('click', () => {
  if (!state.me || !state.me.id) { showToast('ログインしてください'); return; }

  // 出勤ログ（店舗名含む）
  const logs = read(LS_KEYS.logs)
    .filter(l => l.user === state.me.id)
    .slice().reverse();

  if (logs.length === 0) {
    historyLogs.innerHTML = '<div class="muted small">出勤記録はありません</div>';
  } else {
    historyLogs.innerHTML = logs.map(l => {
      const inTime = l.in ? new Date(l.in).toLocaleString() : '';
      const outTime = l.out ? new Date(l.out).toLocaleString() : '';
      return `<div class="row">
        <div><strong>店舗:</strong> ${l.location || '未入力'}</div>
        <div><strong>出勤:</strong> ${inTime} → <strong>退勤:</strong> ${outTime}</div>
      </div>`;
    }).join('');
  }

  // 交通費ログ
  const txs = read(LS_KEYS.tx)
    .filter(t => t.user === state.me.id)
    .slice().reverse();

  if (txs.length === 0) {
    historyTx.innerHTML = '<div class="muted small">交通費の記録はありません</div>';
  } else {
    historyTx.innerHTML = txs.map(t => {
      return `<div class="row">
        <div><strong>日付:</strong> ${t.date}</div>
        <div><strong>金額:</strong> ${t.amount} 円 — <strong>備考:</strong> ${t.note || '—'}</div>
      </div>`;
    }).join('');
  }

  txHistoryModal.classList.add('show');
});

// モーダル閉じる
btnCloseTxHistory.addEventListener('click', () => txHistoryModal.classList.remove('show'));
txHistoryModal.addEventListener('click', e => { if (e.target === txHistoryModal) txHistoryModal.classList.remove('show'); });

// CSVダウンロード
btnDownloadHistory.addEventListener('click', () => {
  if (!state.me || !state.me.id) { showToast('ログインしてください'); return; }

  const logs = read(LS_KEYS.logs).filter(l => l.user === state.me.id);
  const txs = read(LS_KEYS.tx).filter(t => t.user === state.me.id);

  let csv = '種別,日付,出勤,退勤,店舗,金額,備考\n';

  logs.forEach(l => {
    const inTime = l.in ? new Date(l.in).toLocaleString() : '';
    const outTime = l.out ? new Date(l.out).toLocaleString() : '';
    csv += `勤務,${fmtDate(l.in)},${inTime},${outTime},${l.location || ''},,\n`;
  });

  txs.forEach(t => {
    csv += `交通費,${t.date},,, ,${t.amount},${t.note || ''}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `履歴_${state.me.name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSVをダウンロードしました');
});





// const dailyWageInput = document.getElementById('dailyWage');
// const salaryTotals = document.getElementById('salaryTotals');

// function renderSalaryTotals(){
//   const month = txMonth.value;
//   const txs = read(LS_KEYS.tx).filter(t => t.date.startsWith(month));
//   const shifts = read(LS_KEYS.shifts).filter(s => s.date.startsWith(month));

//   const dailyWage = Number(dailyWageInput.value) || 0;

//   const agg = {};
//   // シフト日数 × 日給
//   shifts.forEach(s => {
//     if(!agg[s.user]) agg[s.user] = {days:0, wage:0, tx:0};
//     agg[s.user].days += 1;
//     agg[s.user].wage += dailyWage;
//   });

//   // 交通費合計
//   txs.forEach(t => {
//     if(!agg[t.user]) agg[t.user] = {days:0, wage:0, tx:0};
//     agg[t.user].tx += t.amount || 0;
//   });

//   salaryTotals.innerHTML = Object.entries(agg).map(([uid, obj])=>{
//     return `<div class="row">
//       <div>${getUserName(uid)}</div>
//       <div>日給: ${obj.wage} 円 + 交通費: ${obj.tx} 円 = <strong>${obj.wage + obj.tx} 円</strong></div>
//     </div>`;
//   }).join('') || '<div class="muted small">記録がありません</div>';
// }

// // 日給変更時に再計算
// dailyWageInput.addEventListener('input', renderSalaryTotals);
// txMonth.addEventListener('change', ()=>{
//   renderTxTotals();
//   renderSalaryTotals();
// });

// // 初期表示
// renderSalaryTotals();
