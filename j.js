const users = { user1: "pass1", user2: "pass2", user3: "pass3" };
const admins = { admin1: "adminpass1" };
let currentUser = null;
let isAdmin = false;

let punches = JSON.parse(localStorage.getItem("punches")) || {};
let requests = JSON.parse(localStorage.getItem("requests")) || {};
let approvals = JSON.parse(localStorage.getItem("approvals")) || {};
let transports = JSON.parse(localStorage.getItem("transports")) || {};

let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth();

// ---------- ログイン ----------
loginBtn.onclick = () => {
  const u = username.value.trim();
  const p = password.value.trim();
  if (users[u] === p) isAdmin = false;
  else if (admins[u] === p) isAdmin = true;
  else return alert("ユーザー名またはパスワードが違います");
  currentUser = u;
  loginPage.classList.add("hidden");
  mainPage.classList.remove("hidden");
  setupView();
};

// ---------- ログアウト ----------
logoutBtn.onclick = () => location.reload();

// ---------- ナビ ----------
document.querySelectorAll(".tabBtn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-page").forEach(p => p.classList.add("hidden"));
    document.getElementById(btn.dataset.tab).classList.remove("hidden");
    if (btn.dataset.tab === "adminPage") renderAdminPage();
  };
});

// ---------- 初期表示 ----------
function setupView() {
  roleTitle.textContent = isAdmin ? "👨‍💼 管理者ログイン中" : `👤 ${currentUser}`;
  document.querySelectorAll(".userOnly").forEach(b => b.style.display = isAdmin ? "none" : "inline");
  document.querySelectorAll(".adminOnly").forEach(b => b.style.display = isAdmin ? "inline" : "none");
  if (isAdmin) document.getElementById("punchSection").style.display = "none";
  renderCalendar();
}

// ---------- カレンダー ----------
let selected = [];

function renderCalendar() {
  calendar.innerHTML = "";
  const y = currentYear, m = currentMonth;
  monthLabel.textContent = `${y}年 ${m + 1}月`;

  const last = new Date(y, m + 1, 0).getDate();
  const start = new Date(y, m, 1).getDay();

  for (let i = 0; i < start; i++) calendar.appendChild(document.createElement("div"));

  for (let d = 1; d <= last; d++) {
    const div = document.createElement("div");
    const day = new Date(y, m, d).getDay();
    div.className = `day ${day===0?'sun':day===6?'sat':''}`;
    const date = `${y}/${m+1}/${d}`;
    div.textContent = d;

    if (approvals[currentUser]?.approved?.includes(date)) div.classList.add("approved");
    else if (approvals[currentUser]?.denied?.includes(date)) div.classList.add("denied");
    else if ((requests[currentUser] || []).includes(date)) div.classList.add("selected");

    div.onclick = () => {
      if (isAdmin) return;
      const idx = selected.indexOf(date);
      if (idx >= 0) selected.splice(idx, 1);
      else selected.push(date);
      renderCalendar();
      selected.forEach(s => {
        const el = [...calendar.querySelectorAll(".day")].find(e => e.textContent == s.split("/")[2]);
        if (el) el.classList.add("selected");
      });
    };
    calendar.appendChild(div);
  }
}

prevMonth.onclick = () => { if (--currentMonth < 0) { currentMonth = 11; currentYear--; } renderCalendar(); };
nextMonth.onclick = () => { if (++currentMonth > 11) { currentMonth = 0; currentYear++; } renderCalendar(); };

// ---------- 希望休 ----------
submitRequest.onclick = () => {
  requests[currentUser] = selected;
  localStorage.setItem("requests", JSON.stringify(requests));
  alert("希望休を提出しました");
  renderCalendar();
};
cancelRequest.onclick = () => {
  requests[currentUser] = [];
  localStorage.setItem("requests", JSON.stringify(requests));
  selected = [];
  alert("希望休をキャンセルしました");
  renderCalendar();
};

// ---------- 管理者 ----------
function renderAdminPage() {
  if (!isAdmin) return;
  userList.innerHTML = "";
  adminDetail.innerHTML = "";
  transportSummary.innerHTML = "<h4>月別交通費合計</h4>";

  Object.keys(users).forEach(u => {
    const div = document.createElement("div");
    div.textContent = `👤 ${u}`;
    div.onclick = () => showUserDetail(u);
    userList.appendChild(div);

    // 月別交通費集計
    const sum = Object.values(transports[u] || {})
      .reduce((acc, t) => acc + parseInt(t.cost || 0), 0);
    const line = document.createElement("div");
    line.textContent = `${u}：${sum.toLocaleString()} 円`;
    transportSummary.appendChild(line);
  });
}

function showUserDetail(u) {
  adminDetail.innerHTML = `<h4>${u} の希望休</h4>`;
  (requests[u] || []).forEach(d => {
    const row = document.createElement("div");
    row.textContent = `${d} `;
    const status = approvals[u]?.approved?.includes(d)
      ? "承認済"
      : approvals[u]?.denied?.includes(d)
      ? "却下"
      : "申請中";

    const btn = document.createElement("button");
    btn.textContent = status === "申請中" ? "承認" : status === "承認済" ? "取消" : "再申請";
    btn.onclick = () => {
      toggleApproval(u, d, status);
      showUserDetail(u); // ✅再描画のみ（タブ保持）
    };
    row.appendChild(btn);
    adminDetail.appendChild(row);
  });
}

function toggleApproval(u, d, status) {
  if (!approvals[u]) approvals[u] = { approved: [], denied: [] };
  if (status === "申請中") approvals[u].approved.push(d);
  else if (status === "承認済") approvals[u].approved = approvals[u].approved.filter(x => x !== d);
  else if (status === "却下") approvals[u].denied = approvals[u].denied.filter(x => x !== d);

  localStorage.setItem("approvals", JSON.stringify(approvals));
}
