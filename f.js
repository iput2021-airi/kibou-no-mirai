// ------------------------------
// ユーザー版 勤怠管理アプリ
// ------------------------------

const pages = document.querySelectorAll(".page");
const navButtons = document.querySelectorAll(".nav-btn");
const bottomNav = document.getElementById("bottomNav");

const punchHistory = document.getElementById("punchHistory");
const requestHistory = document.getElementById("requestHistory");

let currentUser = null;
let requests = JSON.parse(localStorage.getItem("requests")) || {};
let punches = JSON.parse(localStorage.getItem("punches")) || {};
let shifts = JSON.parse(localStorage.getItem("shifts")) || {};

// 仮ユーザーアカウント
const accounts = [
  { username: "user1", password: "1" },
  { username: "user2", password: "2" },
  { username: "user3", password: "3" }
];

// ------------------------------
// ログイン処理
// ------------------------------
document.getElementById("loginBtn").addEventListener("click", () => {
  const u = document.getElementById("username").value.trim();
  const p = document.getElementById("password").value.trim();

  const found = accounts.find(a => a.username === u && a.password === p);
  if (found) {
    currentUser = u;
    showPage("punchPage");
    bottomNav.style.display = "flex";
    renderPunchHistory();
    renderRequestHistory();
    renderCalendar();
    renderShift();
  } else {
    alert("ユーザー名またはパスワードが違います");
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  currentUser = null;
  bottomNav.style.display = "none";
  showPage("loginPage");
});

// ------------------------------
// ページ切り替え
// ------------------------------
navButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const id = btn.dataset.page;
    showPage(id);
    navButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

function showPage(id) {
  pages.forEach(p => p.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

// ------------------------------
// 打刻機能
// ------------------------------
document.getElementById("startBtn").addEventListener("click", () => punch("出勤"));
document.getElementById("breakStartBtn").addEventListener("click", () => punch("休憩開始"));
document.getElementById("breakEndBtn").addEventListener("click", () => punch("休憩終了"));
document.getElementById("endBtn").addEventListener("click", () => punch("退勤"));

function punch(type) {
  const store = document.getElementById("storeInput").value.trim();
  if (type === "出勤" && !store) {
    alert("店舗名を入力してください");
    return;
  }

  const time = new Date().toLocaleString("ja-JP");
  if (!punches[currentUser]) punches[currentUser] = [];
  punches[currentUser].push({ type, store, time });
  localStorage.setItem("punches", JSON.stringify(punches));
  renderPunchHistory();
}

function renderPunchHistory() {
  const data = punches[currentUser] || [];
  punchHistory.innerHTML = data.map(d =>
    `<div>${d.time} - ${d.type} ${d.store ? `(${d.store})` : ""}</div>`
  ).join("");
}

// ------------------------------
// 希望休カレンダー機能
// ------------------------------
let currentDate = new Date();
const cal = document.getElementById("calendar");
const monthLabel = document.getElementById("monthLabel");

document.getElementById("prevMonth").onclick = () => changeMonth(-1);
document.getElementById("nextMonth").onclick = () => changeMonth(1);

function changeMonth(diff) {
  currentDate.setMonth(currentDate.getMonth() + diff);
  renderCalendar();
}

function renderCalendar() {
  cal.innerHTML = "";
  const y = currentDate.getFullYear();
  const m = currentDate.getMonth();
  monthLabel.textContent = `${y}年 ${m + 1}月`;

  const firstDay = new Date(y, m, 1).getDay();
  const lastDate = new Date(y, m + 1, 0).getDate();

  // 空白埋め（日曜始まり）
  for (let i = 0; i < firstDay; i++) {
    cal.innerHTML += `<div class="day empty"></div>`;
  }

  for (let d = 1; d <= lastDate; d++) {
    const date = `${y}/${m + 1}/${d}`;
    const weekday = new Date(y, m, d).getDay();
    const cls = weekday === 0 ? "sun" : weekday === 6 ? "sat" : "";
    const selected = requests[currentUser]?.includes(date) ? "selected" : "";
    cal.innerHTML += `<div class="day ${cls} ${selected}" data-date="${date}">${d}</div>`;
  }

  document.querySelectorAll(".day").forEach(day => {
    day.onclick = () => {
      if (!day.dataset.date) return;
      toggleRequest(day.dataset.date);
    };
  });
}

function toggleRequest(date) {
  if (!requests[currentUser]) requests[currentUser] = [];
  const idx = requests[currentUser].indexOf(date);
  if (idx >= 0) requests[currentUser].splice(idx, 1);
  else requests[currentUser].push(date);
  localStorage.setItem("requests", JSON.stringify(requests));
  renderCalendar();
  renderRequestHistory();
}

renderCalendar();

document.getElementById("submitBtn").onclick = () => {
  alert("希望休を提出しました（仮）");
};

document.getElementById("cancelBtn").onclick = () => {
  alert("提出をキャンセルしました（仮）");
};

function renderRequestHistory() {
  const list = requests[currentUser] || [];
  requestHistory.innerHTML = list.map(d => `<div>${d}</div>`).join("");
}

// ------------------------------
// シフト表示機能（仮）
// ------------------------------
function renderShift() {
  const myShift = document.getElementById("myShift");
  const allShift = document.getElementById("allShift");

  const sample = [
    { store: "渋谷店", date: "11/10", time: "9:00 - 17:00" },
    { store: "新宿店", date: "11/11", time: "12:00 - 20:00" },
  ];

  myShift.innerHTML = sample.map(s => `<div>${s.date} ${s.store} ${s.time}</div>`).join("");
  allShift.innerHTML = `
    11/10 渋谷店: user1, user3<br>
    11/11 新宿店: user2, user3<br>
  `;
}

// ------------------------------
// ▼▼▼ 将来の拡張部分 ▼▼▼
// ------------------------------

/*
==============================================
管理者機能（admin.js など）追加位置
----------------------------------------------
・ユーザー提出データを承認／却下
・交通費申請と自動集計
・全体シフト表の編集・送信
・提出通知の管理者画面表示

// import "./admin.js";
==============================================

==============================================
完全版（Firebase 連携）
----------------------------------------------
・Auth（ログイン／再設定メール送信）
・Firestore（打刻／希望休／交通費／シフト保存）
・Storage（CSV出力／画像など）
・Hostingでスマホ公開

// import { initializeApp } from "firebase/app";
// import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
// import { getFirestore } from "firebase/firestore";
==============================================
*/
