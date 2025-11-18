// -------------------------------
// ログイン・切り替え
// -------------------------------
const loginPage = document.getElementById("loginPage");
const userPage = document.getElementById("userPage");
const userRole = document.getElementById("userRole");

const users = {
  user1: "pass1",
  user2: "pass2",
  user3: "pass3",
};
const admins = {
  admin1: "adminpass1",
  admin2: "adminpass2",
  admin3: "adminpass3",
};

let currentUser = null;
let isAdmin = false;

document.getElementById("loginBtn").onclick = () => {
  const u = username.value.trim();
  const p = password.value.trim();
  if (users[u] === p) {
    isAdmin = false;
    currentUser = u;
    showUserPage();
  } else if (admins[u] === p) {
    isAdmin = true;
    currentUser = u;
    showUserPage();
  } else {
    alert("ユーザー名またはパスワードが違います");
  }
};

function showUserPage() {
  loginPage.classList.add("hidden");
  userPage.classList.remove("hidden");
  userRole.textContent = isAdmin ? "管理者ログイン中" : `ユーザー：${currentUser}`;
  document.querySelectorAll(".adminOnly").forEach(btn => {
    btn.style.display = isAdmin ? "block" : "none";
  });
  renderCalendar();
  renderAdminCalendar();
}

// -------------------------------
// ページ切り替え（下メニュー）
// -------------------------------
document.querySelectorAll(".tabBtn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-page").forEach(p => p.classList.add("hidden"));
    document.getElementById(btn.dataset.tab).classList.remove("hidden");
  });
});

// -------------------------------
// 打刻機能
// -------------------------------
let punches = JSON.parse(localStorage.getItem("punches")) || {};

function savePunch(type) {
  if (!currentUser) return;
  const store = document.getElementById("storeInput").value.trim();
  if (type === "出勤" && !store) return alert("店舗名を入力してください");
  const now = new Date().toLocaleString();
  if (!punches[currentUser]) punches[currentUser] = [];
  punches[currentUser].push({ type, time: now, store });
  localStorage.setItem("punches", JSON.stringify(punches));
  renderPunches();
}

document.getElementById("btnStart").onclick = () => savePunch("出勤");
document.getElementById("btnBreakStart").onclick = () => savePunch("休憩開始");
document.getElementById("btnBreakEnd").onclick = () => savePunch("休憩終了");
document.getElementById("btnEnd").onclick = () => savePunch("退勤");

function renderPunches() {
  const list = document.getElementById("recordList");
  list.innerHTML = "";
  (punches[currentUser] || []).forEach(r => {
    const li = document.createElement("li");
    li.textContent = `${r.time} - ${r.type} (${r.store || "-"})`;
    list.appendChild(li);
  });
}

// -------------------------------
// 希望休カレンダー
// -------------------------------
let requests = JSON.parse(localStorage.getItem("requests")) || {};
let selectedDays = [];

function renderCalendar() {
  const cal = document.getElementById("calendar");
  cal.innerHTML = "";
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const last = new Date(y, m + 1, 0).getDate();
  const start = new Date(y, m, 1).getDay();

  for (let i = 0; i < start; i++) cal.innerHTML += `<div></div>`;

  for (let d = 1; d <= last; d++) {
    const div = document.createElement("div");
    const day = new Date(y, m, d).getDay();
    div.className = `day ${day===0?'sun':day===6?'sat':''}`;
    div.textContent = d;
    div.onclick = () => toggleDay(`${y}/${m+1}/${d}`);
    cal.appendChild(div);
  }
}

function toggleDay(date) {
  const i = selectedDays.indexOf(date);
  if (i >= 0) selectedDays.splice(i, 1);
  else selectedDays.push(date);
  renderCalendar();
  selectedDays.forEach(d => {
    const cell = [...document.querySelectorAll("#calendar .day")].find(e => e.textContent === d.split("/")[2]);
    if (cell) cell.classList.add("selected");
  });
}

document.getElementById("submitRequest").onclick = () => {
  requests[currentUser] = selectedDays;
  localStorage.setItem("requests", JSON.stringify(requests));
  alert("提出しました");
};

document.getElementById("cancelRequest").onclick = () => {
  selectedDays = [];
  requests[currentUser] = [];
  localStorage.setItem("requests", JSON.stringify(requests));
  renderCalendar();
  alert("キャンセルしました");
};

// -------------------------------
// 管理者カレンダー（承認／却下）
// -------------------------------
function renderAdminCalendar() {
  if (!isAdmin) return;
  const area = document.getElementById("userList");
  const cal = document.getElementById("adminCalendar");
  area.innerHTML = "";
  cal.innerHTML = "";
  const allUsers = Object.keys(requests);
  allUsers.forEach(u => {
    const div = document.createElement("div");
    div.textContent = u;
    div.onclick = () => showUserRequests(u);
    area.appendChild(div);
  });
}

function showUserRequests(user) {
  const cal = document.getElementById("adminCalendar");
  cal.innerHTML = `<h4>${user} の希望休</h4>`;
  (requests[user] || []).forEach(d => {
    const row = document.createElement("div");
    row.textContent = `${d}`;
    const ok = document.createElement("button");
    ok.textContent = "承認";
    ok.onclick = () => approve(user, d);
    const no = document.createElement("button");
    no.textContent = "却下";
    no.onclick = () => deny(user, d);
    row.appendChild(ok);
    row.appendChild(no);
    cal.appendChild(row);
  });
}

function approve(user, date) {
  alert(`${user} の ${date} を承認しました`);
}

function deny(user, date) {
  alert(`${user} の ${date} を却下しました`);
}

// -------------------------------
document.getElementById("logoutBtn").onclick = () => location.reload();
