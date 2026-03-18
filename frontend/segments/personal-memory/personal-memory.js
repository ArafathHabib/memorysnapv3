// ═══ personal-memory.js ═══
async function loadCalendar(){
 if(memoryMode==='friends')return;
 topBar.start();
 const lbl=document.getElementById('cal-month-label');
 if(lbl)lbl.textContent=new Date(calYear,calMonth-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
 try{
  const res=await fetch(`${API}/snaps/my-calendar?year=${calYear}&month=${calMonth}`,{headers:Auth.headers()});
  const data=await res.json();renderCal(data.snaps||[]);renderMosaic(data.snaps||[]);
 }catch{renderCal([])}
 topBar.done();
}

function changeMonth(d){
 calMonth+=d;if(calMonth>12){calMonth=1;calYear++}if(calMonth<1){calMonth=12;calYear--}
 if(memoryMode!=='friends')loadCalendar();
}

function renderCal(snaps){
 const grid=document.getElementById('cal-grid');if(!grid)return;
 const map={};snaps.forEach(s=>{map[s.snap_date]=s;storeSnap(s)});
 const first=new Date(calYear,calMonth-1,1).getDay();
 const days=new Date(calYear,calMonth,0).getDate();
 const today=new Date().toISOString().slice(0,10);
 let h='';
 for(let i=0;i<first;i++)h+='<div class="cday empty"></div>';
 for(let d=1;d<=days;d++){
  const ds=`${calYear}-${String(calMonth).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const s=map[ds];const future=ds>today;const isToday=ds===today;
  const cls='cday'+(future?' future':s?' has-snap':' no-snap')+(isToday?' today':'');
  const bg=s?.image_url?`style="background-image:url('${esc(s.image_url)}');background-size:cover;background-position:center"`:s?`style="background:linear-gradient(135deg,var(--acc),var(--acc2))"`:''
  const oc=s?`onclick="openLightboxById(${s.id})"`:''
  h+=`<div class="${cls}" ${bg} ${oc}><span class="cday-n">${d}</span></div>`;
 }
 grid.innerHTML=h;
}

function renderMosaic(snaps){
 const el=document.getElementById('memory-mosaic');if(!el)return;
 if(!snaps.length){el.innerHTML='<div class="empty" style="grid-column:1/-1"><p>No memories this month yet.</p></div>';return}
 el.innerHTML=snaps.slice().reverse().map(s=>{
  storeSnap(s);
  const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" loading="lazy">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%;position:absolute;inset:0"></div>`;
  return`<div class="mosaic-item" onclick="openLightboxById(${s.id})">${img}<div class="mosaic-date">${s.snap_date?.slice(5)||''}</div></div>`;
 }).join('');
}

