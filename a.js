// ログを追加
function addLog(type) {
    const memo = document.getElementById("inputMemo").value.trim();
    if (!memo) {
      alert("店舗名やメモを入力してください。");
      return;
    }
  
    const now = new Date();
    const date = now.toLocaleDateString("ja-JP");
    const time = now.toLocaleTimeString("ja-JP", { hour12: false });
    const logs = JSON.parse(localStorage.getItem("logs") || "[]");
  
    logs.push({ date, time, memo, type });
    localStorage.setItem("logs", JSON.stringify(logs));
    renderLogs();
  
    document.getElementById("inputMemo").value = "";
  }
  
  // 表示更新
  function renderLogs() {
    const logs = JSON.parse(localStorage.getItem("logs") || "[]");
    const tbody = document.querySelector("#logTable tbody");
    tbody.innerHTML = "";
    logs.forEach((log, index) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${log.date}</td>
        <td>${log.time}</td>
        <td>${log.memo}</td>
        <td>${log.type}</td>
        <td>
          <button class="edit-btn" onclick="editLog(${index})">編集</button>
          <button class="delete-btn" onclick="deleteLog(${index})">削除</button>
        </td>`;
      tbody.appendChild(tr);
    });
  }
  
  // 編集処理
  function editLog(index) {
    const logs = JSON.parse(localStorage.getItem("logs") || "[]");
    const log = logs[index];
  
    const newMemo = prompt("店舗名・メモを編集してください：", log.memo);
    if (newMemo === null) return; 
    log.memo = newMemo.trim() || log.memo;
  
    const newType = prompt("種類を編集してください（出勤 / 退勤 / 休憩開始 / 休憩終了）：", log.type);
    if (newType === null) return;
    log.type = newType.trim() || log.type;
  
    logs[index] = log;
    localStorage.setItem("logs", JSON.stringify(logs));
    renderLogs();
  }
  
  // 削除処理
  function deleteLog(index) {
    if (!confirm("この打刻を削除しますか？")) return;
    const logs = JSON.parse(localStorage.getItem("logs") || "[]");
    logs.splice(index, 1);
    localStorage.setItem("logs", JSON.stringify(logs));
    renderLogs();
  }
  
  // タブ切り替え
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
  
  // 初期表示
  renderLogs();
  