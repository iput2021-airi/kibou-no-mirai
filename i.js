(function(){
    const sampleUsers = [
      {id:'u1',name:'佐藤 太郎'},
      {id:'u2',name:'鈴木 花子'},
      {id:'u3',name:'高橋 次郎'}
    ];
    const $ = s => document.querySelector(s);
    const LS = {logs:'logs', requests:'req', shifts:'shifts', tx:'tx'};
  
    const roleSwitch = $('#roleSwitch');
    const currentUser = $('#currentUser');
    const btnClockIn = $('#btnClockIn');
    const btnClockOut = $('#btnClockOut');
    const logArea = $('#logArea');
    const btnRequestOff = $('#btnRequestOff');
    const requestDate = $('#requestDate');
    const requestReason = $('#requestReason');
    const pendingRequests = $('#pendingRequests');
    const assignUser = $('#assignUser');
    const assignDate = $('#assignDate');
    const assignSlot = $('#assignSlot');
    const assignLocation = $('#assignLocation');
    const btnAssign = $('#btnAssign');
    const shiftList = $('#shiftList');
    const btnAddTx = $('#btnAddTx');
    const txDate = $('#txDate');
    const txAmount = $('#txAmount');
    const txNote = $('#txNote');
    const txTotals = $('#txTotals');
    const totalMonth = $('#totalMonth');
    const btnExport = $('#btnExport');
    const btnCancelRequest = $('#btnCancelRequest');
  
    const read = k => JSON.parse(localStorage.getItem(k)||'[]');
    const write = (k,v)=>localStorage.setItem(k,JSON.stringify(v));
  
    function init(){
      sampleUsers.forEach(u=>{
        currentUser.appendChild(new Option(u.name,u.id));
        assignUser.appendChild(new Option(u.name,u.id));
      });
      for(let i=0;i<12;i++){
        const y = new Date().getFullYear();
        const m = String(i+1).padStart(2,'0');
        totalMonth.appendChild(new Option(`${y}-${m}`,`${y}-${m}`));
      }
      roleSwitch.addEventListener('change',updateView);
      btnClockIn.onclick=clockIn;
      btnClockOut.onclick=clockOut;
      btnRequestOff.onclick=submitRequest;
      btnCancelRequest.onclick=cancelRequest;
      btnAssign.onclick=assignShift;
      btnAddTx.onclick=addTx;
      totalMonth.onchange=renderTxTotals;
      btnExport.onclick=exportCSV;
  
      renderLogs();
      renderPending();
      renderShifts();
      renderTxTotals();
    }
  
    const showToast = msg=>{
      const wrap=$('#toastWrap');
      const t=document.createElement('div');
      t.className='toast'; t.textContent=msg;
      wrap.appendChild(t);
      setTimeout(()=>{t.style.opacity=0;setTimeout(()=>t.remove(),400)},3000);
    };
    const uid=()=>Math.random().toString(36).slice(2,9);
  
    function clockIn(){
      const logs=read(LS.logs);
      logs.push({user:currentUser.value,in:new Date().toISOString(),out:null});
      write(LS.logs,logs); renderLogs(); showToast('出勤を記録しました');
    }
    function clockOut(){
      const logs=read(LS.logs);
      for(let i=logs.length-1;i>=0;i--){
        if(logs[i].user===currentUser.value&&!logs[i].out){logs[i].out=new Date().toISOString();break;}
      }
      write(LS.logs,logs); renderLogs(); showToast('退勤を記録しました');
    }
    function renderLogs(){
      const logs=read(LS.logs).filter(l=>l.user===currentUser.value).reverse();
      logArea.innerHTML=logs.map(l=>`<div class='chip'>出勤 ${new Date(l.in).toLocaleString()}<br>退勤 ${l.out?new Date(l.out).toLocaleString():'-'}</div>`).join('')||'<div class=\"muted\">打刻なし</div>';
    }
  
    function submitRequest(){
      if(!requestDate.value)return showToast('日付を選択');
      const reqs=read(LS.requests);
      reqs.push({id:uid(),user:currentUser.value,date:requestDate.value,reason:requestReason.value,status:'pending'});
      write(LS.requests,reqs); renderPending(); showToast('希望休を提出しました');
    }
    function cancelRequest(){
      const reqs=read(LS.requests).filter(r=>!(r.user===currentUser.value&&r.date===requestDate.value&&r.status==='pending'));
      write(LS.requests,reqs); renderPending(); showToast('申請を取消しました');
    }
    function renderPending(){
      const reqs=read(LS.requests).filter(r=>r.status==='pending');
      pendingRequests.innerHTML=reqs.map(r=>{
        const u=sampleUsers.find(x=>x.id===r.user)?.name||r.user;
        return `<div class='request'><div>${u} - ${r.date}</div>
          <div class='flex-btns'>
            <button class='btn' data-act='reject' data-id='${r.id}'>却下</button>
            <button class='btn primary' data-act='accept' data-id='${r.id}'>承認</button>
          </div></div>`;
      }).join('')||'<div class=\"muted\">保留中なし</div>';
      pendingRequests.querySelectorAll('button').forEach(b=>{
        b.onclick=e=>{
          const id=e.target.dataset.id,act=e.target.dataset.act;
          const rqs=read(LS.requests);
          const i=rqs.findIndex(x=>x.id===id);
          rqs[i].status=act==='accept'?'approved':'rejected';
          write(LS.requests,rqs); renderPending(); showToast(`申請を${act==='accept'?'承認':'却下'}しました`);
        };
      });
    }
  
    function assignShift(){
      if(!assignUser.value||!assignDate.value||!assignSlot.value)return showToast('入力不足');
      const s=read(LS.shifts);
      s.push({id:uid(),user:assignUser.value,date:assignDate.value,slot:assignSlot.value,loc:assignLocation.value});
      write(LS.shifts,s); renderShifts(); showToast('シフト割当完了');
    }
    function renderShifts(){
      const s=read(LS.shifts);
      shiftList.innerHTML=s.map(v=>{
        const n=sampleUsers.find(u=>u.id===v.user)?.name||v.user;
        return `<div class='chip'>${v.date} ${v.slot} ${n} ${v.loc||''}</div>`;
      }).join('')||'<div class=\"muted\">シフトなし</div>';
    }
  
    function addTx(){
      if(!txDate.value||!txAmount.value)return showToast('日付と金額必須');
      const tx=read(LS.tx);
      tx.push({user:currentUser.value,date:txDate.value,amount:+txAmount.value,note:txNote.value});
      write(LS.tx,tx); renderTxTotals(); showToast('交通費追加');
    }
    function renderTxTotals(){
      const m=totalMonth.value; const [y,mo]=m.split('-');
      const tx=read(LS.tx).filter(t=>t.date.startsWith(`${y}-${mo}`));
      const sum={}; tx.forEach(t=>sum[t.user]=(sum[t.user]||0)+t.amount);
      txTotals.innerHTML=Object.entries(sum).map(([u,a])=>{
        const n=sampleUsers.find(x=>x.id===u)?.name||u;
        return `<div class='flex-btns' style='justify-content:space-between'><span>${n}</span><b>${a}円</b></div>`;
      }).join('')||'<div class=\"muted\">記録なし</div>';
    }
    function exportCSV(){
      const s=read(LS.shifts);
      if(!s.length)return showToast('データなし');
      const csv=['date,user,slot,location'].concat(s.map(v=>`${v.date},${v.user},${v.slot},${v.loc}`)).join('\\n');
      const blob=new Blob([csv],{type:'text/csv'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='shifts.csv';a.click();URL.revokeObjectURL(url);
    }
  
    function updateView(){
      const role=roleSwitch.value;
      document.querySelectorAll('.admin-panel').forEach(el=>el.style.display=role==='admin'?'block':'none');
    }
  
    init(); updateView();
  })();
  