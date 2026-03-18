// ═══ snap-chat.js ═══
async function loadSnapFriends(){
 const el=document.getElementById('snap-friends-list');if(!el)return;
 el.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/users/friends`,{headers:Auth.headers()});
  const data=await res.json();const friends=data.friends||[];
  if(!friends.length){el.innerHTML='<div class="empty"><div class="empty-icon">📸</div><p>No friends yet.</p></div>';return}
  el.innerHTML=friends.map((f,i)=>`
   <div class="snap-convo-item" style="animation-delay:${i*.04}s" onclick="openSnapChatFull(${f.id},'${esc(f.username)}')">
    <div class="snap-convo-av av${avIdx(f.id)}" style="position:relative;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;flex-shrink:0;overflow:hidden">
     ${f.is_online?'<div style="position:absolute;bottom:1px;right:1px;width:10px;height:10px;background:var(--green);border-radius:50%;border:2px solid var(--bg)"></div>':''}
     ${(f.username||'?')[0].toUpperCase()}
    </div>
    <div class="snap-convo-info">
     <div class="snap-convo-name">${esc(f.username)}</div>
     <div class="snap-convo-preview">🔥${f.streak||0} day streak</div>
    </div>
    <button class="friend-cam-btn" onclick="event.stopPropagation();openDirectSnapModal(${f.id},'${esc(f.username)}')" title="Send snap">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    </button>
   </div>`).join('');
 }catch{el.innerHTML='<div class="empty"><p>Could not load.</p></div>'}
}

// ── SNAP & CHAT TAB SWITCHING ──
function switchSnapChatTab(tab){
 document.querySelectorAll('.sc-tab').forEach(b=>b.classList.remove('active'));
 const btn=document.getElementById('sc-tab-'+tab);if(btn)btn.classList.add('active');
 const snapPanel=document.getElementById('snap-panel');
 const chatPanel=document.getElementById('chat-panel');
 if(tab==='snap'){
  if(snapPanel)snapPanel.style.display='block';
  if(chatPanel)chatPanel.style.display='none';
  loadSnapFriends();
 } else {
  if(snapPanel)snapPanel.style.display='none';
  if(chatPanel){chatPanel.style.display='block';const l=document.getElementById('conversations-list');if(l)l.style.display='flex';}
  loadConversationsEnhanced();
 }
}

function openDirectSnapModal(friendId,friendName){
 directSnapTargetId=friendId;directSnapFile=null;
 document.getElementById('dsnap-target-name').textContent=`@${friendName}`;
 document.getElementById('dsnap-caption').value='';
 document.getElementById('dsnap-idle').style.display='flex';document.getElementById('dsnap-preview').style.display='none';
 document.getElementById('dsnap-file').value='';document.getElementById('dsnap-gallery').value='';
 const modal=document.getElementById('direct-snap-modal');modal.classList.add('open');modal.style.zIndex='6000'; // FIX 2
}

function closeDirectSnap(){const m=document.getElementById('direct-snap-modal');if(m){m.classList.remove('open');}directSnapTargetId=null;directSnapFile=null;}

function handleDSnapFile(e){const f=e.target.files[0];if(!f)return;directSnapFile=f;const url=URL.createObjectURL(f);document.getElementById('dsnap-img').src=url;document.getElementById('dsnap-idle').style.display='none';document.getElementById('dsnap-preview').style.display='block';e.target.value='';}

function clearDSnap(){directSnapFile=null;document.getElementById('dsnap-idle').style.display='flex';document.getElementById('dsnap-preview').style.display='none';}

async function sendDirectSnap(){
 if(!directSnapFile){showToast('Add a photo first 📸');return;}if(!directSnapTargetId)return;
 const caption=document.getElementById('dsnap-caption').value.trim();
 const btn=document.getElementById('dsnap-send-btn');btn.disabled=true;btn.textContent='Sending…';topBar.start();
 try{
  const compressed=await compressImage(directSnapFile);const fd=new FormData();fd.append('photo',compressed);fd.append('caption',caption||'📸');fd.append('direct_to',directSnapTargetId);
  const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});const data=await res.json();if(!res.ok)throw new Error(data.error||'Failed');
  showToast('Snap sent! 📸');closeDirectSnap();
 }catch(err){showToast(err.message||'Failed to send')}
 finally{btn.disabled=false;btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Send Snap';topBar.done();}
}

// ── OPEN SNAP CHAT FULL ──
async function openSnapChatFull(friendId,friendName){
 memoryThreadFriendId=friendId;memoryThreadFriendName=friendName;
 document.getElementById('mth-title').textContent=friendName+"'s Snaps";
 const modal=document.getElementById('memory-thread-modal');modal.classList.add('open');document.body.style.overflow='hidden';
 const calGrid=document.getElementById('mth-cal-grid');const calHead=document.querySelector('.mth-cal-header');const mthNav=document.querySelector('.mth-month-nav');
 if(calGrid)calGrid.style.display='none';if(calHead)calHead.style.display='none';if(mthNav)mthNav.style.display='none';
 const dayPanel=document.getElementById('mth-day-snaps');const listEl=document.getElementById('mth-day-snaps-list');
 if(dayPanel){dayPanel.style.display='flex';dayPanel.classList.add('mth-fullscreen');}
 if(listEl)listEl.innerHTML='<div class="loading"></div>';
 const dayLbl=document.getElementById('mth-day-label');if(dayLbl)dayLbl.textContent='Snap History with '+friendName;
 try{
  const res=await fetch(`${API}/snaps/direct-thread/${friendId}`,{headers:Auth.headers()});
  const data=await res.json();mthDirectSnaps=data.snaps||[];mthDirectSnaps.forEach(s=>storeSnap(s));
  const me=Auth.getUser();
  if(!mthDirectSnaps.length){if(listEl)listEl.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>No snaps yet! Use the camera to send one 📸</p></div>';return;}
  let html='';let lastDate='';
  mthDirectSnaps.forEach(s=>{
   if(s.snap_date!==lastDate){const lbl=new Date(s.snap_date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});html+=`<div class="mth-date-sep" style="text-align:center;font-size:11px;color:var(--t3);padding:6px 0;font-weight:600">${lbl}</div>`;lastDate=s.snap_date;}
   const isMe=me&&String(s.user_id)===String(me.id);const side=isMe?'mine':'theirs';const label=isMe?'You':esc(friendName);
   const img=s.image_url?`<img class="mth-snap-img" src="${esc(s.image_url)}" alt="snap" onclick="openLightbox(getSnap(${s.id}),{readOnly:true})" loading="lazy">`:`<div class="mth-snap-ph img-${gradClass(s.id)}" onclick="openLightbox(getSnap(${s.id}),{readOnly:true})"></div>`;
   const av=`<div class="mth-snap-av av${avIdx(s.user_id||0)}">${label[0].toUpperCase()}</div>`;
   html+=`<div class="mth-snap-bubble ${side}">${side==='theirs'?av:''}<div>${img}<div class="mth-snap-time">${timeAgo(s.created_at)}</div></div>${side==='mine'?av:''}</div>`;
  });
  if(listEl){listEl.innerHTML=html;listEl.scrollTop=listEl.scrollHeight;}
 }catch(e){if(listEl)listEl.innerHTML='<div class="empty"><p>Could not load.</p></div>';console.error(e);}
}

async function openTodayThread(friendId,friendName){openSnapChatFull(friendId,friendName);}

// ── SNAP THREAD MODAL ──
async function openSnapThread(friendId,friendName){
 const modal=document.getElementById('snap-thread-modal');
 document.getElementById('st-title').textContent=`📸 ${friendName}`;
 const list=document.getElementById('snap-thread-list');list.innerHTML='<div class="loading"></div>';modal.classList.add('open');
 try{
  const now=new Date();
  const [myRes,theirRes]=await Promise.all([
   fetch(`${API}/snaps/my-calendar?year=${now.getFullYear()}&month=${now.getMonth()+1}`,{headers:Auth.headers()}),
   fetch(`${API}/snaps/user-recent/${friendId}`,{headers:Auth.headers()})
  ]);
  const myData=await myRes.json();const theirData=await theirRes.json();
  const mySnaps=myData.snaps||[];const theirSnaps=theirData.snaps||[];const days={};
  mySnaps.forEach(s=>{storeSnap(s);if(!days[s.snap_date])days[s.snap_date]={mine:[],theirs:[]};days[s.snap_date].mine.push(s);});
  theirSnaps.forEach(s=>{storeSnap(s);if(!days[s.snap_date])days[s.snap_date]={mine:[],theirs:[]};days[s.snap_date].theirs.push(s);});
  const sortedDays=Object.keys(days).sort().reverse();
  if(!sortedDays.length){list.innerHTML='<div class="empty"><p>No snaps shared yet.</p></div>';return;}
  list.innerHTML=sortedDays.slice(0,30).map(date=>{
   const{mine,theirs}=days[date];const allSnaps=[...theirs.map(s=>({...s,who:friendName})),...mine.map(s=>({...s,who:'You'}))];
   const snapHtml=allSnaps.map(s=>{const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">`:`<div class="img-${gradClass(s.id)}" style="width:100%;aspect-ratio:1"></div>`;return`<div class="st-snap-item" onclick="openLightbox(getSnap(${s.id}))">${img}<div class="st-snap-who">${esc(s.who)}</div></div>`;}).join('');
   const label=new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
   return`<div class="st-day"><div class="st-day-header">${label}</div><div class="st-day-snaps">${snapHtml}</div></div>`;
  }).join('');
 }catch(e){list.innerHTML='<div class="empty"><p>Could not load.</p></div>';console.error(e);}
}

function closeSnapThread(){document.getElementById('snap-thread-modal').classList.remove('open');}

// ── MISC ──
function buildFriendRow(f,i,todaySnap){
 const ai=avIdx(f.id);const ringHtml=(f.streak||0)>0?`<div class="${todaySnap?'ring-green':'ring-gold'}"></div>`:'';
 const statusCls=todaySnap?'friend-status snapped':'friend-status waiting';const statusTxt=todaySnap?'Snapped today ✓':'Waiting for snap…';
 const onlineDot=f.is_online?'<div class="friend-online-dot"></div>':'';
 return`<div class="friend-row" style="animation-delay:${i*.04}s" onclick="openSnapChatFull(${f.id},'${esc(f.username)}')">
  <div class="friend-av-wrap"><div class="friend-av av${ai}" style="position:relative">${ringHtml}${(f.username||'?')[0].toUpperCase()}${onlineDot}</div><div class="friend-streak-sub">🔥${f.streak||0}d</div></div>
  <div class="friend-info"><div class="friend-name">${esc(f.username)}</div><div class="${statusCls}">${statusTxt}</div></div>
  <div class="friend-right">${todaySnap?`<div class="friend-right-btns"><button class="friend-open-snap-btn" onclick="event.stopPropagation();openSnapChatFull(${f.id},'${esc(f.username)}')">Open</button><button class="friend-today-btn" onclick="event.stopPropagation();openSnapChatFull(${f.id},'${esc(f.username)}')">Today</button></div>`:`<button class="friend-memory-btn" onclick="event.stopPropagation();openMemoryThread(${f.id},'${esc(f.username)}')">Memory</button>`}</div>
 </div>`;
}

