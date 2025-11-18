const accounts=[
    {email:"admin@test.com", password:"1234", role:"admin"},
    {email:"user1@test.com", password:"1234", role:"user"},
    {email:"user2@test.com", password:"1234", role:"user"},
  ];
  
  let currentUser=null;
  let selectedDates=[];
  let lastMemo="";
  let currentYear;
  let currentMonth;
  
  const holidays=["2025/1/1","2025/2/11","2025/4/29","2025/5/3","2025/5/4","2025/5/5","2025/11/3","2025/11/23"];
  
  document.getElementById("btnLogin").onclick=()=>{
    const email=document.getElementById("email").value.trim();
    const password=document.getElementById("password").value.trim();
    const account=accounts.find(a=>a.email===email && a.password===password);
    if(!account){ alert("メールまたはパスワードが違います"); return;}
    currentUser=account;
    showPage(account.role);
    renderLogs();
    renderShiftList();
    if(account.role==="user"){
      const today=new Date();
      currentYear=today.getFullYear();
      currentMonth=today.getMonth();
      buildCalendar();
    }
    clearLoginForm();
  }
  
  function showPage(role){
    document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
    if(role==="admin") document.getElementById("adminPage").classList.add("active");
    else document.getElementById("userPage").classList.add("active");
  }
  
  function logout(){
    currentUser=null;
    selectedDates=[];
    lastMemo="";
    document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
    document.getElementById("loginPage").classList.add("active");
  }
  
  function addUserLog(type){
    if(type==="出勤"){
      lastMemo=document.getElementById("memoUser").value.trim();
      if(!lastMemo){ alert("店舗名を入力してください"); return;}
    }
    const logs=JSON.parse(localStorage.getItem("logs")||"[]");
    const now=new Date();
    const date=now.toLocaleDateString("ja-JP");
    const time=now.toLocaleTimeString("ja-JP",{hour12:false});
    logs.push({user:currentUser.email,date,time,memo:lastMemo,type});
    localStorage.setItem("logs",JSON.stringify(logs));
    renderLogs();
  }
  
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
  
  // カレンダー月変更
  function changeMonth(offset){
    currentMonth+=offset;
    if(currentMonth<0){ currentMonth=11; currentYear--; }
    if(currentMonth>11){ currentMonth=0; currentYear++; }
    buildCalendar();
  }
  
  // 提出ボタン
  function submitShiftMultiple(){
    if(selectedDates.length===0){ alert("カレンダーで日付を選択してください"); return;}
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    selectedDates.forEach(d=>{
      const idx=shifts.findIndex(s=>s.user===currentUser.email && s.date===d);
      if(idx>=0) return;
      shifts.push({user:currentUser.email,date:d,content:"シフト提出",status:"提出済み"});
    });
    localStorage.setItem("shifts",JSON.stringify(shifts));
    selectedDates=[];
    renderShiftList();
    renderShiftAdminTable();
    buildCalendar();
  }
  
  // キャンセルボタン
  function cancelSelectedShifts(){
    if(selectedDates.length===0){ alert("キャンセルする日付を選択してください"); return;}
    let shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    shifts = shifts.filter(s=>!(s.user===currentUser.email && selectedDates.includes(s.date)));
    localStorage.setItem("shifts",JSON.stringify(shifts));
    selectedDates=[];
    renderShiftList();
    renderShiftAdminTable();
    buildCalendar();
  }
  
  // 提出済みシフト表示
  function renderShiftList(){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]").filter(s=>s.user===currentUser.email);
    const list=document.getElementById("shiftList");
    list.innerHTML="";
    shifts.forEach((s)=>{
      const li=document.createElement("li");
      li.textContent=`${s.date}: ${s.content} (${s.status})`;
      list.appendChild(li);
    });
  }
  
  // 管理者用シフトテーブル
  function renderShiftAdminTable(){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    const tbody=document.querySelector("#shiftAdminTable tbody");
    tbody.innerHTML="";
    shifts.forEach((s,i)=>{
      let buttons="";
      if(s.status!=="管理者決定済み"){ buttons+=`<button onclick="approveShift(${i})">承認</button> <button onclick="rejectShift(${i})">拒否</button>`; }
      if(s.status==="管理者決定済み"){ buttons+=`<button onclick="cancelApprove(${i})">承認取消</button>`; }
      const tr=document.createElement("tr");
      tr.innerHTML=`<td>${s.user}</td><td>${s.date}</td><td>${s.content}</td><td>${s.status}</td><td>${buttons}</td>`;
      tbody.appendChild(tr);
    });
  }
  
  // 管理者操作
  function approveShift(i){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    shifts[i].status="管理者決定済み";
    localStorage.setItem("shifts",JSON.stringify(shifts));
    buildCalendar();
    renderShiftList();
    renderShiftAdminTable();
  }
  
  function cancelApprove(i){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    shifts[i].status="提出済み";
    localStorage.setItem("shifts",JSON.stringify(shifts));
    buildCalendar();
    renderShiftList();
    renderShiftAdminTable();
  }
  
  function rejectShift(i){
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]");
    shifts.splice(i,1);
    localStorage.setItem("shifts",JSON.stringify(shifts));
    buildCalendar();
    renderShiftList();
    renderShiftAdminTable();
  }
  
  // カレンダー作成
  function buildCalendar(){
    const cal=document.getElementById("calendar");
    cal.innerHTML="";
  
    // 曜日行
    const weekdays=["日","月","火","水","木","金","土"];
    weekdays.forEach((w,i)=>{
      const div=document.createElement("div");
      div.textContent=w;
      div.className="calendar-weekday";
      if(i===0) div.classList.add("sun");
      if(i===6) div.classList.add("sat");
      cal.appendChild(div);
    });
  
    const year=currentYear;
    const month=currentMonth;
    const firstDay=new Date(year,month,1).getDay();
    const lastDay=new Date(year,month+1,0).getDate();
    const shifts=JSON.parse(localStorage.getItem("shifts")||"[]").filter(s=>s.user===currentUser.email);
  
    // 空セル埋め
    for(let i=0;i<firstDay;i++){
      const empty=document.createElement("div");
      cal.appendChild(empty);
    }
  
    for(let i=1;i<=lastDay;i++){
      const dateStr=`${year+1?year:year}/${month+1}/${i}`;
      const div=document.createElement("div");
      div.textContent=i;
      div.className="calendar-day";
  
      const dayOfWeek=new Date(year, month, i).getDay();
      if(dayOfWeek===0) div.classList.add("sunday");
      if(dayOfWeek===6) div.classList.add("saturday");
      if(holidays.includes(dateStr)) div.classList.add("holiday");
  
      const shift=shifts.find(s=>s.date===dateStr);
      if(shift) div.classList.add("submitted");
  
      if(selectedDates.includes(dateStr)) div.classList.add("selected");
  
      div.onclick=()=>{ toggleDateSelection(dateStr); };
      cal.appendChild(div);
    }
  
    document.getElementById("calendarMonth").textContent=`${year}年 ${month+1}月`;
  }
  
  function toggleDateSelection(date){
    const idx=selectedDates.indexOf(date);
    if(idx>=0){ selectedDates.splice(idx,1); }
    else{ selectedDates.push(date); }
    buildCalendar();
  }
  
  function clearLoginForm(){
    document.getElementById("email").value="";
    document.getElementById("password").value="";
  }
  