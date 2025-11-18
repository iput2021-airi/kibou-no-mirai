// サンプルアカウント
const accounts=[
    {email:"admin@test.com", password:"1234", role:"admin"},
    {email:"user1@test.com", password:"1234", role:"user"},
    {email:"user2@test.com", password:"1234", role:"user"},
  ];
  
  let currentUser=null;
  let selectedDate=null;
  
  document.getElementById("btnLogin").onclick=()=>{
    const email=document.getElementById("email").value.trim();
    const password=document.getElementById("password").value.trim();
    const account=accounts.find(a=>a.email===email && a.password===password);
    if(!account){ alert("メールまたはパスワードが違います"); return;}
    currentUser=account;
    showPage(account.role);
    renderLogs();
    renderShiftList();
    if(account.role==="user") buildCalendar();
    clearLoginForm();
  }
  
  function showPage(role){
    document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
    if(role==="admin") document.getElementById("adminPage").classList.add("active");
    else document.getElementById("userPage").classList.add("active");
  }
  
  function logout(){
    currentUser=null;
    document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
    document.getElementById("loginPage").classList.add("active");
  }
  
  // 打刻追加
  function addUserLog(type){
    const memo=document.getElementById("memoUser").value.trim();
    if(!memo){ alert("店舗名を入力してください"); return;}
    const logs=JSON.parse(localStorage.getItem("logs")||"[]");
    const now=new Date();
    const date=now.toLocaleDateString("ja-JP");
    const time=now.toLocaleTimeString("ja-JP",{hour12:false});
    logs.push({user:currentUser.email,date,time,memo,type});
    localStorage.setItem("logs",JSON.stringify(logs));
    renderLogs();
    document.getElementById("memoUser").value="";
  }
  
  // 履歴表示
  function renderLogs(){
    const logs=JSON.parse(localStorage.getItem("logs")||"[]");
    if(currentUser.role==="admin"){
      const tbody=document.querySelector("#adminLogTable tbody");
      tbody.innerHTML="";
      logs.forEach(log=>{
        const tr=document.createElement("tr");
        tr.innerHTML=`<td>${log.user}</td><td>${log.date}</td><td>${log.time}</td><td>${log.memo}</td><td>${log.type}</td>`;
        tbody.appendChild(tr);
      });
      renderShiftAdminTable();
    }else{
      const tbody=document.querySelector("#userLogTable tbody");
      tbody.innerHTML="";
      logs.filter(l=>l.user===currentUser.email).forEach(log=>{
        const tr=document.createElement("tr");
        tr.innerHTML=`<td>${log.date}</td><td>${log.time}</td><td>${log.memo}</td><td>${log.type}</td>`;
        tbody.appendChild(tr);
      });
    }
  }
  
  // シフト提出
  function submitShift(){
    if(!selectedDate){ alert("カレンダーの日付を選択してください"); return;}
    const text=document.getElementById("shiftInput").value.trim();
    if(!text){ alert("シフト内容を入力してください"); return;}
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    shifts.push({user:currentUser.email,date:selectedDate,content:text,status:"提出済み"});
    localStorage.setItem("shifts",JSON.stringify(shifts));
    renderShiftList();
    renderShiftAdminTable();
    buildCalendar();
    document.getElementById("shiftInput").value="";
    clearCalendarSelection();
  }
  
  // ユーザーシフト表示
  function renderShiftList(){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    const list=document.getElementById("shiftList");
    list.innerHTML="";
    shifts.filter(s=>s.user===currentUser?.email).forEach(s=>{
      const li=document.createElement("li");
      li.textContent=`${s.date}: ${s.content} (${s.status})`;
      list.appendChild(li);
    });
  }
  
  // 管理者シフトテーブル
  function renderShiftAdminTable(){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    const tbody=document.querySelector("#shiftAdminTable tbody");
    tbody.innerHTML="";
    shifts.forEach((s,i)=>{
      const tr=document.createElement("tr");
      tr.innerHTML=`<td>${s.user}</td><td>${s.date}</td><td>${s.content}</td><td>${s.status}</td>
        <td>${s.status==="提出済み"?`<button onclick="approveShift(${i})">承認</button>`:""}</td>`;
      tbody.appendChild(tr);
    });
  }
  
  // シフト承認
  function approveShift(index){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    shifts[index].status="管理者決定済み";
    localStorage.setItem("shifts",JSON.stringify(shifts));
    renderShiftList();
    renderShiftAdminTable();
    buildCalendar();
  }
  
  // カレンダー作成
  function buildCalendar(){
    const cal=document.getElementById("calendar");
    cal.innerHTML="";
    const today=new Date();
    const year=today.getFullYear();
    const month=today.getMonth();
    const lastDay=new Date(year,month+1,0).getDate();
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]").filter(s=>s.user===currentUser.email);
    for(let i=1;i<=lastDay;i++){
      const dateStr=`${year}/${month+1}/${i}`;
      const div=document.createElement("div");
      div.textContent=i;
      div.className="calendar-day";
      // 色分け
      const shift=shifts.find(s=>s.date===dateStr);
      if(shift){
        if(shift.status==="提出済み") div.classList.add("submitted");
        else if(shift.status==="管理者決定済み") div.classList.add("approved");
      }
      div.onclick=()=>{ selectDate(i,month+1,year,div); };
      cal.appendChild(div);
    }
  }
  
  // 日付選択
  function selectDate(d,m,y,el){
    clearCalendarSelection();
    el.classList.add("selected");
    selectedDate=`${y}/${m}/${d}`;
  }
  
  // カレンダー選択解除
  function clearCalendarSelection(){
    document.querySelectorAll(".calendar-day").forEach(d=>d.classList.remove("selected"));
  }
  
  // ログインフォームクリア
  function clearLoginForm(){
    document.getElementById("email").value="";
    document.getElementById("password").value="";
  }
  