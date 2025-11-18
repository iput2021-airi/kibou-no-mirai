document.addEventListener("DOMContentLoaded", () => {
    const pages = document.querySelectorAll(".page");
    const bottomNav = document.getElementById("bottomNav");
    const navBtns = document.querySelectorAll(".nav-btn");
    const loginBtn = document.getElementById("loginBtn");
  
    loginBtn.addEventListener("click", () => {
      const role = document.getElementById("role").value;
      if (role === "admin") {
        alert("管理者ログイン：管理画面は別途作成予定です。");
      } else {
        showPage("punchPage");
        bottomNav.style.display = "flex";
      }
    });
  
    navBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        navBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        showPage(btn.dataset.page);
      });
    });
  
    function showPage(id) {
      pages.forEach(p => p.classList.remove("active"));
      document.getElementById(id).classList.add("active");
    }
  
    const history = document.getElementById("punchHistory");
    function addHistory(msg) {
      const div = document.createElement("div");
      div.textContent = msg;
      history.prepend(div);
    }
  
    document.getElementById("btnStart").onclick = () => {
      const store = document.getElementById("storeName").value.trim();
      if (!store) return alert("店舗名を入力してください。");
      addHistory(`出勤：${store}（${new Date().toLocaleTimeString()}）`);
    };
    document.getElementById("btnEnd").onclick = () => {
      addHistory(`退勤（${new Date().toLocaleTimeString()}）`);
    };
  
    const cal = document.getElementById("calendar");
    const monthLabel = document.getElementById("monthLabel");
    let today = new Date();
    renderCalendar(today);
  
    function renderCalendar(date) {
      cal.innerHTML = "";
      const year = date.getFullYear();
      const month = date.getMonth();
      monthLabel.textContent = `${year}年${month + 1}月`;
  
      const first = new Date(year, month, 1).getDay();
      const last = new Date(year, month + 1, 0).getDate();
  
      for (let i = 0; i < first; i++) cal.append(document.createElement("div"));
      for (let d = 1; d <= last; d++) {
        const div = document.createElement("div");
        div.className = "day";
        div.textContent = d;
        cal.append(div);
      }
    }
  
    document.getElementById("prevMonth").onclick = () => {
      today.setMonth(today.getMonth() - 1);
      renderCalendar(today);
    };
    document.getElementById("nextMonth").onclick = () => {
      today.setMonth(today.getMonth() + 1);
      renderCalendar(today);
    };
  });
  