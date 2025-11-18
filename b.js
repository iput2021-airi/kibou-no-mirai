// 現在時刻更新
function updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString("ja-JP", { hour12: false });
    document.getElementById("currentTime").textContent = timeStr;
  }
  setInterval(updateTime, 1000);
  updateTime();
  
  // ログ管理
  function addLog(type) {
    const now = new Date().toLocaleString("ja-JP");
    const logs = JSON.parse(localStorage.getItem("logs") || "[]");
    logs.push({ time: now, type });
    localStorage.setItem("logs", JSON.stringify(logs));
    renderLogs();
  }
  
  function renderLogs() {
    const logs = JSON.parse(localStorage.getItem("logs") || "[]");
    const tbody = document.querySelector("#logTable tbody");
    tbody.innerHTML = "";
    logs.forEach((log) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${log.time}</td><td>${log.type}</td>`;
      tbody.appendChild(tr);
    });
  }
  
  // タブ切り替え処理
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
  
  // ボタン動作
  document.getElementById("btnStart").onclick = () => addLog("出勤");
  document.getElementById("btnBreakStart").onclick = () => addLog("休憩開始");
  document.getElementById("btnBreakEnd").onclick = () => addLog("休憩終了");
  document.getElementById("btnEnd").onclick = () => addLog("退勤");
  document.getElementById("btnClear").onclick = () => {
    if (confirm("履歴を全削除しますか？")) {
      localStorage.removeItem("logs");
      renderLogs();
    }
  };
  
  renderLogs();
  